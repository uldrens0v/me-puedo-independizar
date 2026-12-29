"""Build both user packages after npm run offline, e2e and demo generation."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root=Path(__file__).resolve().parents[1]
output=root.parent
portable=["MePuedoIndependizar.html","Ejemplo-Zaragoza.json","localhost.py","GUIA.md"]
def package(filename, files):
    with ZipFile(output/filename, 'w', compression=ZIP_DEFLATED, compresslevel=9) as archive:
        for name in sorted(files):
            path=root/name
            assert path.is_file() and not path.is_symlink()
            archive.write(path,name)
    with ZipFile(output/filename) as check:
        assert check.testzip() is None
        print(filename, len(check.namelist()),'files')

if __name__=="__main__":
    package("MePuedoIndependizar-local-1.9.zip",portable)
    project=set(portable+['.gitignore','.gitattributes','package.json','package-lock.json','index.html','tsconfig.json','vite.config.ts','.node-version',
        'Salarios.csv','Mudanza.mp4','MePuedoIndependizar.mp4','preview.png','Ofertas.png'])
    project.update(p.name for p in root.glob('*.md'))
    for folder in ('src','scripts','public','docs','dist','.github/workflows'):
        project.update(str(p.relative_to(root)) for p in (root/folder).rglob('*')
            if p.is_file() and '__pycache__' not in p.parts and not p.name.startswith('.'))
    package("MePuedoIndependizar-1.9.zip",project)
