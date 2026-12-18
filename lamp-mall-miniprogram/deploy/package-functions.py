"""Build or check the tracked CloudBase deployment ZIPs from their source."""

import argparse
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo


DEPLOY_DIR = Path(__file__).resolve().parent
FUNCTIONS_DIR = DEPLOY_DIR.parent / "cloudfunctions"


def sources(function):
    directory = FUNCTIONS_DIR / function
    files = {
        path.name: path.read_bytes().replace(b"\r\n", b"\n")
        for path in sorted(directory.iterdir())
        if path.is_file() and path.suffix in (".js", ".json") and not path.name.startswith(".")
    }
    for required in ("index.js", "package.json"):
        if required not in files:
            raise SystemExit(f"Missing {function}/{required}")
    return files


def check(archive, expected):
    with ZipFile(archive) as package:
        if package.testzip() or sorted(package.namelist()) != sorted(expected):
            raise SystemExit(f"Unexpected contents: {archive.name}")
        for name, source in expected.items():
            if package.read(name) != source:
                raise SystemExit(f"Outdated: {archive.name}/{name}. Run the packaging script again.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Verify the archives without writing files")
    args = parser.parse_args()
    for function in ("mall", "cloudbase_auth"):
        expected = sources(function)
        archive = DEPLOY_DIR / f"{function}.zip"
        if not args.check:
            temporary = archive.with_suffix(".zip.tmp")
            with ZipFile(temporary, "w") as package:
                for name, source in expected.items():
                    entry = ZipInfo(name)
                    entry.external_attr = 0o644 << 16
                    package.writestr(entry, source, compress_type=ZIP_DEFLATED)
            check(temporary, expected)
            temporary.replace(archive)
        check(archive, expected)
        print(f"{archive.name}: verified {len(expected)} files")


if __name__ == "__main__":
    main()
