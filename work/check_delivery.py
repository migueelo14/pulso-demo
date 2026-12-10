import importlib.util
import json
from pathlib import Path
import plistlib
import re
import struct
import tempfile
import wave
import xml.etree.ElementTree as ET
import zipfile

from PIL import Image
import yaml

work = Path(__file__).parent
project = work / "LarpLocal"
app = project / "LarpLocal"
xcode = project / "LarpLocal.xcodeproj"


def decode_pbx(source):
    source = "\n".join(source.splitlines()[1:])
    pattern = r'\s*("(?:\\.|[^"\\])*"|[a-zA-Z0-9_]+|[{}()=;,])\s*'
    tokens = [match[1] for match in re.finditer(pattern, source)]
    assert "".join(re.sub(r"\s+", "", token) for token in tokens) == re.sub(r"\s+", "", source)
    tokens = iter(tokens)

    def read(token):
        if token == "{":
            result = {}
            for key in tokens:
                if key == "}":
                    break
                assert key not in result and next(tokens) == "="
                result[key] = read(next(tokens))
                assert next(tokens) == ";"
            return result
        if token == "(":
            result = []
            for value in tokens:
                if value == ")":
                    break
                result.append(read(value))
                assert next(tokens) == ","
            return result
        return json.loads(token) if token.startswith('"') else token

    result = read(next(tokens))
    assert next(tokens, None) is None
    return result


definition = decode_pbx((xcode / "project.pbxproj").read_text(encoding="utf-8"))
objects = definition["objects"]
root = objects[definition["rootObject"]]
assert root["isa"] == "PBXProject"
targets = [objects[id] for id in root["targets"]]
assert [item["name"] for item in targets] == ["LarpLocal", "LarpLocalTests", "LarpLocalUITests"]
target_paths = dict(zip([x["name"] for x in targets], [app, project / "Tests", project / "UITests"]))
for target in targets:
    directory = target_paths[target["name"]]
    configs = objects[target["buildConfigurationList"]]["buildConfigurations"]
    for config in configs:
        settings = objects[config]["buildSettings"]
        assert settings["SWIFT_VERSION"] == "6.0"
        assert "CODE_SIGN_ENTITLEMENTS" not in settings
    phases = [objects[id] for id in target["buildPhases"]]
    swift = set()
    for phase in phases:
        for build in phase["files"]:
            file = objects[objects[build]["fileRef"]]["path"]
            assert (directory / file).exists(), file
            if phase["isa"] == "PBXSourcesBuildPhase":
                swift.add(file)
    assert swift == {path.relative_to(directory).as_posix() for path in directory.rglob("*.swift")}
    if target["dependencies"]:
        assert objects[target["dependencies"][0]]["target"] == root["targets"][0]

for config in objects[root["buildConfigurationList"]]["buildConfigurations"]:
    settings = objects[config]["buildSettings"]
    assert settings["IPHONEOS_DEPLOYMENT_TARGET"] == "17.0"
    assert settings["TARGETED_DEVICE_FAMILY"] == "1"
scheme = ET.parse(xcode / "xcshareddata/xcschemes/LarpLocal.xcscheme")
tests = scheme.findall(".//TestableReference/BuildableReference")
assert [test.attrib["BlueprintIdentifier"] for test in tests] == root["targets"][1:]
print(f"Xcode project: all {len(list(project.rglob('*.swift')))} source files, 3 targets and shared scheme.")

plist = plistlib.loads((app / "Resources/Info.plist").read_bytes())
privacy = plistlib.loads((app / "Resources/PrivacyInfo.xcprivacy").read_bytes())
assert plist["CFBundleDisplayName"] == "Pulso Demo"
assert "UIBackgroundModes" not in plist and privacy["NSPrivacyTracking"] is False
for catalog in app.glob("Assets.xcassets/**/Contents.json"):
    data = json.loads(catalog.read_text(encoding="utf-8"))
    assert data["info"]["version"] == 1
    for item in data.get("images", []):
        image = catalog.parent / item["filename"]
        with Image.open(image) as resource:
            resource.verify()
            if catalog.parent.name == "AppIcon.appiconset":
                assert resource.size == (1024, 1024) and resource.mode == "RGB"
for path in app.glob("Resources/*.png"):
    with Image.open(path) as resource:
        resource.verify()
        assert resource.size == (512, 512)
for path in app.glob("Sounds/*.wav"):
    with wave.open(str(path)) as resource:
        assert resource.getnchannels() == 1 and resource.getsampwidth() == 2
        assert 0 < resource.getnframes() / resource.getframerate() < 30
print("Apple plists, icon, asset catalogs, two images and two PCM notification sounds: valid.")

workflow = yaml.load((project / ".github/workflows/build-ios.yml").read_text(encoding="utf-8"), Loader=yaml.BaseLoader)
assert "workflow_dispatch" in workflow["on"]
steps = workflow["jobs"]["iphone"]["steps"]
command = next(step["run"] for step in steps if "Release -sdk iphoneos" in step.get("run", ""))
assert all(option in command for option in ("ARCHS=arm64", "CODE_SIGNING_ALLOWED=NO",
                                            "CODE_SIGNING_REQUIRED=NO", "generic/platform=iOS"))
for index, step in enumerate(steps):
    if "run" in step:
        (work / f"workflow-check-{index}.sh").write_text(step["run"], encoding="utf-8", newline="\n")
print("GitHub Actions YAML: dispatch, ARM64 Release, payload verification, test step and artifact upload.")

spec = importlib.util.spec_from_file_location("verify_ipa", project / "Scripts/verify_ipa.py")
verifier = importlib.util.module_from_spec(spec)
spec.loader.exec_module(verifier)


def test_ipa(path, platform=2, cpu=0x0100000C, package=True, minimum=17 << 16):
    plist = {
        "CFBundlePackageType": "APPL", "CFBundleIdentifier": "com.pulsodemo.local",
        "CFBundleSupportedPlatforms": ["iPhoneOS"], "UIDeviceFamily": [1],
        "MinimumOSVersion": "17.0", "CFBundleExecutable": "LarpLocal",
    }
    binary = struct.pack("<8I", 0xFEEDFACF, cpu, 0, 2, 1, 24, 0, 0)
    binary += struct.pack("<6I", 0x32, 24, platform, minimum, 18 << 16, 0)
    with zipfile.ZipFile(path, "w") as archive:
        root = "Payload/LarpLocal.app/" if package else "LarpLocal.app/"
        archive.writestr(root + "Info.plist", plistlib.dumps(plist))
        archive.writestr(root + "LarpLocal", binary)
        for resource in ["Assets.car", "Pedido.png", "Pago.png", "pedido.wav", "pago.wav"]:
            archive.writestr(root + resource, b"test fixture")


with tempfile.TemporaryDirectory(dir=work) as folder:
    fixture = Path(folder) / "fixture.zip"
    test_ipa(fixture)
    verifier.verify(fixture)
    for description, changes in [
        ("simulator", {"platform": 7}),
        ("x86-64", {"cpu": 0x01000007}),
        ("wrong deployment version", {"minimum": 18 << 16}),
        ("missing Payload", {"package": False}),
    ]:
        test_ipa(fixture, **changes)
        try:
            verifier.verify(fixture)
        except ValueError:
            print(f"Fixture rejected: {description}.")
        else:
            raise AssertionError(f"IPA verifier accepted invalid fixture: {description}")

board = Image.new("RGB", (670, 230), "#171520")
for index, source in enumerate([
    app / "Assets.xcassets/AppIcon.appiconset/PulsoIcon.png",
    app / "Resources/Pedido.png",
    app / "Resources/Pago.png",
]):
    with Image.open(source) as picture:
        board.paste(picture.resize((200, 200), Image.Resampling.LANCZOS), (15 + index * 220, 15))
board.save(work / "assets-review.png")
