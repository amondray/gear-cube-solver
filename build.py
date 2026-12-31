"""Inline src/ into one self-contained index.html."""
from pathlib import Path

root = Path(__file__).resolve().parent
src = root / "src"
page = (src / "app.html").read_text(encoding="utf-8")
for name in ("core.js", "cube3.js", "draw.js", "app3.js"):
    js, mark = (src / name).read_text(encoding="utf-8"), "/*{{" + name + "}}*/\n"
    if "</script" in js.lower():
        raise SystemExit(f"{name} contains </script>, which would end the inlined block early")
    if page.count(mark) != 1:
        raise SystemExit(f"src/app.html needs exactly one {mark.strip()} line")
    page = page.replace(mark, js)
(root / "index.html").write_text(page, encoding="utf-8", newline="\n")
print(f"index.html: {len(page.encode()):,} bytes")
