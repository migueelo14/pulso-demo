from pathlib import Path
from shutil import copyfile
from zipfile import ZIP_DEFLATED, ZipFile

work = Path(__file__).parent
project = work / "LarpLocal"
outputs = work.parent / "outputs"
outputs.mkdir(exist_ok=True)
zip_path = outputs / "PulsoDemo-iPhone-proyecto.zip"

files = [
    file for file in sorted(project.rglob("*"))
    if file.is_file() and not {"__pycache__", "xcuserdata", ".git", "DerivedData"}.intersection(file.parts)
]
with ZipFile(zip_path, "w", compression=ZIP_DEFLATED, compresslevel=8) as archive:
    for file in files:
        archive.write(file, (Path("PulsoDemo") / file.relative_to(project)).as_posix())

with ZipFile(zip_path) as archive:
    assert archive.testzip() is None
    names = archive.namelist()
    assert len(names) == len(files)
    for expected in [".github/workflows/build-ios.yml", "LarpLocal.xcodeproj/project.pbxproj",
                     "README.md", "TECNICA.md", "INSTALAR.md"]:
        assert f"PulsoDemo/{expected}" in names, expected
    for file in files:
        assert archive.read((Path("PulsoDemo") / file.relative_to(project)).as_posix()) == file.read_bytes()

copyfile(project / "INSTALAR.md", outputs / "INSTALAR.md")
assert (outputs / "INSTALAR.md").read_bytes() == (project / "INSTALAR.md").read_bytes()
print(f"{zip_path.name}: {len(files)} verified project files, {zip_path.stat().st_size:,} bytes")
