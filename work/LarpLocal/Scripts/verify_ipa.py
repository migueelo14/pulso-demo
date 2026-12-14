"""Verify the ZIP layout and the actual Mach-O platform before sideloading."""

from pathlib import PurePosixPath
import argparse
import plistlib
import struct
import zipfile


def require(condition, message):
    if not condition:
        raise ValueError(message)


def verify_binary(binary, minimum):
    require(len(binary) >= 32, "Mach-O header is incomplete.")
    magic, cpu, _, kind, count, size, _, _ = struct.unpack_from("<8I", binary)
    require(magic == 0xFEEDFACF and cpu == 0x0100000C and kind == 2,
            "Expected a thin ARM64 Mach-O executable.")
    end = 32 + size
    require(end <= len(binary), "Mach-O load commands extend outside the file.")
    expected = [int(piece) for piece in minimum.split(".")]
    expected += [0] * (3 - len(expected))
    expected_version = (expected[0] << 16) | (expected[1] << 8) | expected[2]
    offset = 32
    platforms = []
    for _ in range(count):
        require(offset + 8 <= end, "Truncated Mach-O load command.")
        command, length = struct.unpack_from("<II", binary, offset)
        require(8 <= length <= end - offset, "Invalid Mach-O load command size.")
        if command == 0x32:
            require(length >= 24, "Truncated LC_BUILD_VERSION.")
            platform, minos = struct.unpack_from("<II", binary, offset + 8)
            platforms.append((platform, minos))
        if command == 0x2C:
            require(length >= 24, "Truncated LC_ENCRYPTION_INFO_64.")
            (crypt_id,) = struct.unpack_from("<I", binary, offset + 16)
            require(crypt_id == 0, "The executable is encrypted.")
            require(command != 0x1D, "The executable carries a code signature; expected an unsigned payload.")
        if command in (0x0C, 0x80000018, 0x8000001F, 0x80000023):
            require(length >= 12, "Truncated dylib load command.")
            (name_offset,) = struct.unpack_from("<I", binary, offset + 8)
            require(12 <= name_offset < length, "Invalid dylib name offset.")
            name_end = binary.find(b"\0", offset + name_offset, offset + length)
            require(name_end != -1, "Invalid dylib name.")
            dependency = binary[offset + name_offset:name_end].decode("utf-8", "replace")
            require(dependency.startswith(("/System/Library/", "/usr/lib/")),
                    f"Non-system dependency: {dependency}")
        offset += length
    require(offset == end and platforms == [(2, expected_version)],
            "Expected the iPhoneOS device platform and matching deployment target.")


def verify(path):
    with zipfile.ZipFile(path) as archive:
        require(archive.testzip() is None, "A ZIP entry failed its CRC check.")
        names = archive.namelist()
        require(len(names) == len(set(names)), "Duplicate ZIP entries.")
        for name in names:
            parts = PurePosixPath(name).parts
            require(parts and parts[0] == "Payload" and ".." not in parts and "\\" not in name,
                    f"Unexpected IPA member: {name}")
        infos = [name for name in names if len(PurePosixPath(name).parts) == 3
                 and name.endswith(".app/Info.plist")]
        require(len(infos) == 1, "Expected exactly one app at Payload/*.app.")
        root = str(PurePosixPath(infos[0]).parent) + "/"
        require(all(name in ("Payload", "Payload/") or name.startswith(root) for name in names),
                "Unexpected payload alongside the iPhone app.")
        info = plistlib.loads(archive.read(infos[0]))
        require(info.get("CFBundlePackageType") == "APPL", "Expected an application bundle.")
        require(info.get("CFBundleIdentifier") == "com.pulsodemo.local", "Unexpected bundle identifier.")
        require(info.get("CFBundleSupportedPlatforms") == ["iPhoneOS"], "Expected the iPhoneOS SDK.")
        require(info.get("UIDeviceFamily") == [1], "Expected the iPhone device family.")
        require(info.get("MinimumOSVersion") == "17.0", "Unexpected minimum iOS version.")
        require(info.get("CFBundleExecutable") == "LarpLocal", "Unexpected executable name.")
        require("UIBackgroundModes" not in info, "Background entitlements are not needed.")
        require(not any("/PlugIns/" in name or "/Frameworks/" in name or "/_CodeSignature/" in name
                        or name.endswith("/embedded.mobileprovision") for name in names),
                "Found app extensions, embedded frameworks or a provisioning/signing profile.")
        required = ["Assets.car", "Pedido.png", "Pago.png", "pedido.wav", "pago.wav",
                    "shopify.wav", "stripe.wav", "revolut.wav", "santander.wav"]
        require(all(root + filename in names for filename in required), "Missing bundled artwork or audio.")
        verify_binary(archive.read(root + info["CFBundleExecutable"]), info["MinimumOSVersion"])
        print(f"Verified {info['CFBundleIdentifier']}: iPhoneOS, ARM64, iOS 17.0, unsigned payload.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("ipa")
    args = parser.parse_args()
    try:
        verify(args.ipa)
    except (OSError, ValueError, KeyError, zipfile.BadZipFile) as error:
        parser.exit(1, f"IPA validation failed: {error}\n")
