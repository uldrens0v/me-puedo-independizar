"""Package tested builds. Only include listed source folders and public outputs."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import json

root = Path(__file__).resolve().parents[1]
output = root.parent
version = ".".join(json.loads((root / "package.json").read_text())["version"].split(".")[:2])
portable = ["MePuedoIndependizar.html", "localhost.py"]


def files_in(folder):
    for path in (root / folder).rglob("*"):
        rel = path.relative_to(root / folder)
        if path.is_file() and all(
            not name.startswith(".") and name not in ("node_modules", "__pycache__")
            for name in rel.parts
        ):
            yield path


def package(label, entries):
    filename = output / f"MePuedoIndependizar{label}-{version}.zip"
    with ZipFile(filename, "w", compression=ZIP_DEFLATED, compresslevel=9) as archive:
        for name, path in sorted(entries.items()):
            assert path.is_file() and not path.is_symlink() and path.resolve().is_relative_to(root)
            assert not any(part.startswith(".env") for part in path.parts)
            archive.write(path, name)
    with ZipFile(filename) as check:
        assert check.testzip() is None
        print(filename.name, len(check.namelist()), "files")


if __name__ == "__main__":
    package("-local", {name: root / name for name in portable})
    extension = {str(f.relative_to(root / "dist-extension")): f for f in files_in("dist-extension")}
    assert {"index.html", "manifest.json", "icon.png"} <= extension.keys()
    package("-extension", extension)
    web = {str(f.relative_to(root / "dist")): f for f in files_in("dist")}
    assert {"index.html", "sw.js", "map.json", "alquiler/index.html"} <= web.keys()
    package("-web", web)
    project = {root / name for name in [
        ".gitignore", ".gitattributes", "package.json", "package-lock.json", "index.html",
        "tsconfig.json", "vite.config.ts", ".node-version", "README.md", "localhost.py",
        "public/compartir.png", "public/NOTICE.txt", "scripts/oferta-2025.csv",
    ]}
    sources = {".tsx", ".ts", ".css", ".py", ".js", ".mjs", ".html",
               ".json", ".webmanifest", ".yml", ".yaml"}
    for folder in ("src", "scripts", "public", "extension", ".github/workflows"):
        project.update(f for f in files_in(folder) if f.suffix in sources)
    package("", {str(p.relative_to(root)): p for p in project})
