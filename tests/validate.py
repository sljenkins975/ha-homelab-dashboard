"""Offline release checks. Run from repository root."""
from pathlib import Path
import json
import os
import re

root = Path("custom_components")
paths = [p for p in root.iterdir() if p.is_dir()]
assert len(paths) == 1
component = paths[0]
manifest = json.loads((component / "manifest.json").read_text())
assert manifest["domain"] == component.name == "homelab_dashboard"
assert json.loads(Path("hacs.json").read_text())["name"] == manifest["name"]
assert all(manifest[k] for k in ("documentation", "issue_tracker", "codeowners", "version"))
assert json.loads((component/"translations/en.json").read_text()) == json.loads((component/"strings.json").read_text())
assert (component/"brand/icon.png").read_bytes().startswith(b"\x89PNG")
version = manifest["version"]
assert re.fullmatch(r"[0-9]+[.][0-9]+[.][0-9]+",version)
assert "v" + version in (component/"panel.js").read_text()
assert "?v=" + version in (component/"__init__.py").read_text()
assert "## " + version in Path("CHANGELOG.md").read_text()
if os.getenv("GITHUB_REF_TYPE") == "tag":
    assert os.environ["GITHUB_REF_NAME"] == "v" + version
for p in component.rglob("*"):
    if not p.is_file() or p.suffix not in {".py",".js",".json"}:
        continue
    text = p.read_text()
    if p.suffix == ".py":
        compile(text,str(p),"exec")
    assert not re.search(r"(?<![0-9])(?:[0-9]{1,3}[.]){3}[0-9]{1,3}(?![0-9])|-----BEGIN .*PRIVATE KEY|gh[pousr]_[a-zA-Z0-9]{30,}", text), p
print("Passed release checks for", version)
