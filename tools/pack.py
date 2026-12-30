"""Bundle the public Build Lab files for offline use. Run with Python 3."""
import base64
import json
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

site = Path(__file__).resolve().parents[1] / "docs"


def text(name):
    return (site / name).read_text(encoding="utf-8")


def png(name):
    data = base64.b64encode((site / name).read_bytes()).decode("ascii")
    return json.dumps("data:image/png;base64," + data)


def replace_once(html, source, target):
    if html.count(source) != 1:
        raise ValueError(f"Expected one occurrence of {source}")
    return html.replace(source, target, 1)


def package():
    html = replace_once(text("index.html"), '<link rel="stylesheet" href="style.css">',
                        "<style>\n" + text("style.css") + "\n</style>")
    data = json.dumps(json.loads(text("data.json")), ensure_ascii=False, separators=(",", ":"))
    setup = ("window.BUILD_DATA=" + data.replace("<", r"\u003c") +
             ";window.BUILD_SHEET=" + png("sprites.png") +
             ";window.BUILD_MOBS=" + png("mobs.png") + ";")
    for name in ["engine.js", "app.js"]:
        js = text(name)
        if "</script" in js.lower():
            raise ValueError(f"Unexpected script end tag in {name}")
        html = replace_once(html, f'<script src="{name}"></script>',
                            "<script>\n" + setup + "\n" + js + "\n</script>")
        setup = ""

    target = site / "downloads" / "RotMG-build-lab.zip"
    target.parent.mkdir(exist_ok=True)
    with ZipFile(target, "w") as archive:
        entry = ZipInfo("RotMG build lab.html")
        entry.external_attr = 0o100644 << 16
        archive.writestr(entry, html.encode("utf-8"), compress_type=ZIP_DEFLATED, compresslevel=9)
    print(f"{target.name}  {target.stat().st_size:,} bytes")


if __name__ == "__main__":
    package()
