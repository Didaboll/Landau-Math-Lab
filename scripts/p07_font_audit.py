"""Read the actual emitted font metadata; no license guessing and no font file publication."""
import hashlib, json
from pathlib import Path
from fontTools.ttLib import TTFont
root=Path("apps/web/dist")
rows=[]
for p in sorted(root.rglob("*")):
    if p.suffix.lower() not in {".woff",".woff2",".ttf",".otf"}: continue
    with TTFont(p) as f:
        names={}
        for rec in f["name"].names:
            if rec.nameID in (0,1,7,8,9,13,14):
                try: t=rec.toUnicode()
                except UnicodeError: continue
                names.setdefault(str(rec.nameID),set()).add(t)
        rows.append({"path":str(p.relative_to(root)),"sha256":hashlib.sha256(p.read_bytes()).hexdigest(),"names":{k:sorted(v) for k,v in names.items()}})
print("P07_FONT_EVIDENCE "+json.dumps(rows,ensure_ascii=False))
(root/"font-license-evidence.json").write_text(json.dumps(rows,ensure_ascii=False,indent=2)+"\n")
