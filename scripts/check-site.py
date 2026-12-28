"""Verify a published release against the local dist folder, without credentials."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from urllib.request import Request, urlopen


def check_site(base):
    url = urlsplit(base)
    if not url.hostname or url.username or url.query or url.fragment or not base.endswith("/"):
        raise ValueError("Se requiere la URL pública con barra final")
    if url.scheme != "https" and url.hostname not in ("localhost", "127.0.0.1"):
        raise ValueError("Utiliza HTTPS")
    root = Path(__file__).resolve().parents[1] / "dist"
    paths = [file for file in root.rglob("*") if file.is_file()]
    if not {"map.json", "index.html", "compartir.png"}.issubset({file.name for file in paths}):
        raise SystemExit("Compila la web con npm run build antes de verificarla")

    def verify(path):
        name = path.relative_to(root).as_posix()
        target = urljoin(base, name) if name != "index.html" else base
        request = Request(target, headers={"User-Agent": "MePuedoIndependizar/1.7 (release verification)"})
        with urlopen(request, timeout=30) as response:
            if response.geturl() != target or response.status != 200 or response.read() != path.read_bytes():
                raise RuntimeError(f"El sitio no sirve la versión esperada de {name}")
            return f"OK {target}"

    with ThreadPoolExecutor(max_workers=4) as pool:
        for report in pool.map(verify, sorted(paths)):
            print(report)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("url")
    check_site(parser.parse_args().url)
