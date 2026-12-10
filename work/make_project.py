from hashlib import sha256
import json
from pathlib import Path
import xml.etree.ElementTree as ET

root = Path(__file__).parent / "LarpLocal"
objects = {}


def key(name):
    return sha256(name.encode()).hexdigest()[:24].upper()


def register(object_name, isa, **attrs):
    reference = key(object_name)
    if reference in objects:
        raise ValueError(f"Duplicate project object {object_name}")
    objects[reference] = dict(isa=isa, **attrs)
    return reference


def serialize(value, depth=0):
    tab = "\t" * depth
    if isinstance(value, dict):
        body = "".join(f"{tab}\t{k} = {serialize(v, depth + 1)};\n" for k, v in value.items())
        return "{\n" + body + tab + "}"
    if isinstance(value, list):
        if not value:
            return "()"
        return "(\n" + "".join(f"{tab}\t{serialize(v, depth + 1)},\n" for v in value) + tab + ")"
    if isinstance(value, int):
        return str(value)
    return json.dumps(value, ensure_ascii=False)


def config_list(name, settings):
    configs = [register(f"{name}.{mode}", "XCBuildConfiguration",
                        buildSettings=values, name=mode)
               for mode, values in settings.items()]
    return register(f"{name}.configs", "XCConfigurationList", buildConfigurations=configs,
                    defaultConfigurationIsVisible=0, defaultConfigurationName="Release")


def file(path, file_type):
    return register(path, "PBXFileReference", lastKnownFileType=file_type,
                    path=path, sourceTree="<group>")


def phases(target, sources, resources=()):
    values = []
    for label, files in [("Sources", sources), ("Frameworks", ()), ("Resources", resources)]:
        build = [register(f"{target}.{label}.{ref}", "PBXBuildFile", fileRef=ref) for ref in files]
        values.append(register(f"{target}.{label}", f"PBX{label}BuildPhase", buildActionMask=2147483647,
                               files=build, runOnlyForDeploymentPostprocessing=0))
    return values


project_id = key("Project")
names = ("LarpLocal", "LarpLocalTests", "LarpLocalUITests")
products, groups, targets = [], [], []

for index, name in enumerate(names):
    directory = (root / "LarpLocal") if index == 0 else (root / ("Tests" if index == 1 else "UITests"))
    sources = [file(path.relative_to(directory).as_posix(), "sourcecode.swift")
               for path in sorted(directory.rglob("*.swift"))]
    resources = []
    misc = []
    if index == 0:
        for path, kind in [
            ("Assets.xcassets", "folder.assetcatalog"),
            ("Resources/PrivacyInfo.xcprivacy", "text.xml"),
            ("Resources/Pedido.png", "image.png"),
            ("Resources/Pago.png", "image.png"),
            ("Sounds/pedido.wav", "audio.wav"),
            ("Sounds/pago.wav", "audio.wav"),
        ]:
            assert (directory / path).exists(), path
            resources.append(file(path, kind))
        misc.append(file("Resources/Info.plist", "text.plist.xml"))
    groups.append(register(directory.name, "PBXGroup", children=sources + resources + misc,
                           path=directory.name, sourceTree="<group>"))
    suffix = "app" if index == 0 else "xctest"
    product = register(f"{name}.{suffix}", "PBXFileReference",
                       explicitFileType="wrapper.application" if index == 0 else "wrapper.cfbundle",
                       includeInIndex=0, path=f"{name}.{suffix}", sourceTree="BUILT_PRODUCTS_DIR")
    products.append(product)

    common = dict(
        PRODUCT_NAME="$(TARGET_NAME)",
        PRODUCT_BUNDLE_IDENTIFIER="com.pulsodemo.local" + ("", ".tests", ".uitests")[index],
        SWIFT_VERSION="6.0",
        CODE_SIGN_STYLE="Automatic",
        CURRENT_PROJECT_VERSION=1,
        MARKETING_VERSION="1.0.0",
    )
    if index == 0:
        common |= dict(
            ASSETCATALOG_COMPILER_APPICON_NAME="AppIcon",
            GENERATE_INFOPLIST_FILE="NO",
            INFOPLIST_FILE="LarpLocal/Resources/Info.plist",
            LD_RUNPATH_SEARCH_PATHS="$(inherited) @executable_path/Frameworks",
        )
    else:
        common |= dict(GENERATE_INFOPLIST_FILE="YES", SKIP_INSTALL="YES")
        if index == 1:
            common |= dict(TEST_HOST="$(BUILT_PRODUCTS_DIR)/LarpLocal.app/LarpLocal",
                           BUNDLE_LOADER="$(TEST_HOST)",
                           LD_RUNPATH_SEARCH_PATHS="$(inherited) @executable_path/Frameworks @loader_path/Frameworks")
        else:
            common["TEST_TARGET_NAME"] = "LarpLocal"

    dependency = []
    if index > 0:
        proxy = register(f"{name}.proxy", "PBXContainerItemProxy", containerPortal=project_id,
                         proxyType=1, remoteGlobalIDString=key("LarpLocal.target"), remoteInfo="LarpLocal")
        dependency = [register(f"{name}.dependency", "PBXTargetDependency",
                               target=key("LarpLocal.target"), targetProxy=proxy)]
    targets.append(register(f"{name}.target", "PBXNativeTarget",
                            buildConfigurationList=config_list(name, {"Debug": common, "Release": common}),
                            buildPhases=phases(name, sources, resources), buildRules=[],
                            dependencies=dependency, name=name, productName=name, productReference=product,
                            productType="com.apple.product-type." + (
                                "application", "bundle.unit-test", "bundle.ui-testing")[index]))

common = dict(
    SDKROOT="iphoneos", SUPPORTED_PLATFORMS="iphoneos iphonesimulator",
    IPHONEOS_DEPLOYMENT_TARGET="17.0", TARGETED_DEVICE_FAMILY=1,
    SWIFT_VERSION="6.0", CLANG_ENABLE_MODULES="YES",
    SUPPORTS_MACCATALYST="NO", SWIFT_EMIT_LOC_STRINGS="NO",
)
project_configs = config_list("Project", {
    "Debug": common | dict(ENABLE_TESTABILITY="YES", SWIFT_OPTIMIZATION_LEVEL="-Onone",
                           DEBUG_INFORMATION_FORMAT="dwarf", ONLY_ACTIVE_ARCH="YES"),
    "Release": common | dict(SWIFT_COMPILATION_MODE="wholemodule", SWIFT_OPTIMIZATION_LEVEL="-O",
                             DEBUG_INFORMATION_FORMAT="dwarf-with-dsym"),
})
group_products = register("Products", "PBXGroup", children=products, name="Products", sourceTree="<group>")
main_group = register("MainGroup", "PBXGroup", children=groups + [group_products], sourceTree="<group>")
register("Project", "PBXProject",
         attributes=dict(LastSwiftUpdateCheck=1640, LastUpgradeCheck=1640,
                         TargetAttributes={target: (dict(CreatedOnToolsVersion="16.4", TestTargetID=targets[0])
                                                     if index else dict(CreatedOnToolsVersion="16.4"))
                                           for index, target in enumerate(targets)}),
         buildConfigurationList=project_configs, compatibilityVersion="Xcode 14.0",
         developmentRegion="es", hasScannedForEncodings=0, knownRegions=["es", "en", "Base"],
         mainGroup=main_group, productRefGroup=group_products, projectDirPath="", projectRoot="", targets=targets)

project = root / "LarpLocal.xcodeproj"
project.mkdir(exist_ok=True)
(project / "project.pbxproj").write_text(
    "// !$*UTF8*$!\n" + serialize(dict(archiveVersion=1, classes={}, objectVersion=56,
                                        objects=objects, rootObject=project_id)) + "\n", encoding="utf-8"
)

scheme = ET.Element("Scheme", LastUpgradeVersion="1640", version="1.7")
build = ET.SubElement(scheme, "BuildAction", parallelizeBuildables="YES", buildImplicitDependencies="YES")
entries = ET.SubElement(build, "BuildActionEntries")


def link(parent, index):
    ET.SubElement(parent, "BuildableReference", BuildableIdentifier="primary", BlueprintIdentifier=targets[index],
                  BuildableName=names[index] + (".app" if index == 0 else ".xctest"),
                  BlueprintName=names[index], ReferencedContainer="container:LarpLocal.xcodeproj")


link(ET.SubElement(entries, "BuildActionEntry", buildForTesting="YES", buildForRunning="YES",
                   buildForProfiling="YES", buildForArchiving="YES", buildForAnalyzing="YES"), 0)
test = ET.SubElement(scheme, "TestAction", buildConfiguration="Debug",
                     selectedDebuggerIdentifier="Xcode.DebuggerFoundation.Debugger.LLDB",
                     selectedLauncherIdentifier="Xcode.DebuggerFoundation.Launcher.LLDB",
                     shouldUseLaunchSchemeArgsEnv="YES")
testables = ET.SubElement(test, "Testables")
for index in (1, 2):
    link(ET.SubElement(testables, "TestableReference", skipped="NO", parallelizable="NO"), index)
launch = ET.SubElement(scheme, "LaunchAction", buildConfiguration="Debug",
                       selectedDebuggerIdentifier="Xcode.DebuggerFoundation.Debugger.LLDB",
                       selectedLauncherIdentifier="Xcode.DebuggerFoundation.Launcher.LLDB", launchStyle="0",
                       useCustomWorkingDirectory="NO", ignoresPersistentStateOnLaunch="NO",
                       debugDocumentVersioning="YES", allowLocationSimulation="NO")
link(ET.SubElement(launch, "BuildableProductRunnable", runnableDebuggingMode="0"), 0)
profile = ET.SubElement(scheme, "ProfileAction", buildConfiguration="Release",
                        shouldUseLaunchSchemeArgsEnv="YES", useCustomWorkingDirectory="NO")
link(ET.SubElement(profile, "BuildableProductRunnable", runnableDebuggingMode="0"), 0)
ET.SubElement(scheme, "AnalyzeAction", buildConfiguration="Debug")
ET.SubElement(scheme, "ArchiveAction", buildConfiguration="Release", revealArchiveInOrganizer="YES")
schemes = project / "xcshareddata/xcschemes"
schemes.mkdir(parents=True, exist_ok=True)
ET.indent(scheme)
ET.ElementTree(scheme).write(schemes / "LarpLocal.xcscheme", encoding="utf-8", xml_declaration=True)
