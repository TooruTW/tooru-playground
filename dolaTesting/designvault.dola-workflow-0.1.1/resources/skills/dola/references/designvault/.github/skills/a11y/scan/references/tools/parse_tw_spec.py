# 把數位發展部《網站無障礙規範》PDF（或其抽出文字）轉成 tw-accessibility-115.05.json
# 用法：python -I parse_tw_spec.py <網站無障礙規範.pdf|txt> <out.json>
import json, re, sys

if len(sys.argv) != 3:
    sys.exit("用法：python -I parse_tw_spec.py <網站無障礙規範.pdf|txt> <out.json>")
src, out = sys.argv[1], sys.argv[2]

def load_text(path):
    if not path.lower().endswith(".pdf"):
        return open(path, encoding="utf-8").read()
    try:
        from pypdf import PdfReader
    except ImportError:
        sys.exit("讀取 PDF 需要 pypdf：python -m pip install pypdf")
    parts = []
    for n, page in enumerate(PdfReader(path).pages, 1):
        parts += [f"=== p{n}", page.extract_text()]
    return "\n".join(parts)

lines = load_text(src).splitlines()

CJK = r"[　-鿿＀-￯]"

def clean(s):
    s = re.sub(r"[-]", "•", s)
    s = re.sub(r"\s+", " ", s).strip()
    s = re.sub(rf"(\d) (?={CJK})", r"\1", s)
    # PDF 抽字在中文間插入的空白
    for _ in range(3):
        s = re.sub(rf"({CJK}) (?={CJK})", r"\1", s)
        s = re.sub(rf"({CJK}) (?=[(（<＜])", r"\1", s)
        s = re.sub(rf"([)）>＞]) (?={CJK})", r"\1", s)
    return s

def is_noise(l):
    t = l.strip()
    return (not t or t.startswith("=== p") or t in ("檢測碼 訊息 對應成功準則", "稽核評量碼 訊息 對應成功準則")
            or re.match(r"^\d\. 檢測等級A+\(\d+個", t))

def find(pattern, start=0):
    for i in range(start, len(lines)):
        if re.search(pattern, lines[i]):
            return i
    raise SystemExit(f"not found: {pattern}")

# ---------- 成功準則 ----------
g_start = find(r"^柒、十三指引")
g_end = find(r"^修正附圖一")
guidelines, criteria = [], []
cur_g = cur_sc = None
buf = []

def flush():
    if cur_sc is not None:
        text = clean(" ".join(buf))
        cur_sc["text"] = text
        if "因過時而刪除" in text:
            cur_sc["removed"] = True
    elif cur_g is not None and buf:
        pass

i = g_start + 1
while i < g_end:
    raw = lines[i]
    t = raw.strip()
    if t.startswith("=== p") or not t:
        i += 1; continue
    m_g = re.match(r"^指引(\d\.\d)：(.+)$", t)
    if re.match(r"^成功準則\d\.\d\.\d+：", t) and not re.search(r"等級A{1,3}\)", t):
        t = t + lines[i + 1].strip(); i += 1
    m_sc = re.match(r"^成功準則(\d\.\d\.\d+)：(.+)\s*\((?:檢測)?等級(A{1,3})\)", t)
    if m_g:
        flush(); cur_sc = None; buf = []
        cur_g = {"id": m_g.group(1), "title": clean(m_g.group(2)), "description": ""}
        # 下一個非空行是指引描述，直到「說明：」
        j = i + 1; desc = []
        while j < g_end and not lines[j].strip().startswith("說明"):
            if not is_noise(lines[j]): desc.append(lines[j])
            j += 1
        cur_g["description"] = clean(" ".join(desc))
        guidelines.append(cur_g)
        # 跳過說明段，直到第一個成功準則
        i = j + 1
        while i < g_end and not re.match(r"^\s*成功準則\d", lines[i]) and not re.match(r"^\s*指引\d", lines[i]):
            i += 1
        continue
    if m_sc:
        flush(); buf = []
        cur_sc = {"id": m_sc.group(1), "title": clean(m_sc.group(2)), "level": m_sc.group(3),
                  "guideline": cur_g["id"], "text": ""}
        criteria.append(cur_sc)
        i += 1; continue
    if cur_sc is not None:
        buf.append(t)
    i += 1
flush()

# ---------- 檢測碼 / 稽核評量碼 ----------
CODE = r"([A-Z]{2})([123])(\d)(\d)(\d\d)(\d\d)([CE])"
LEVEL = {"1": "A", "2": "AA", "3": "AAA"}
TECH = {"AR": "ARIA", "SC": "Client-side Scripting", "CS": "CSS", "FA": "Common Failure", "FL": "Flash",
        "GN": "General", "HM": "HTML", "ME": "Media", "PD": "PDF", "SV": "Server-side Scripting",
        "SL": "Silverlight", "SM": "SMIL", "TX": "Plain text"}

def parse_codes(start, end, kind):
    entries, cur = [], None
    tail = []  # 準則號之後、下一碼之前的跨頁殘字
    for l in lines[start:end]:
        if is_noise(l):
            continue
        t = l.strip()
        m = re.match(rf"^{CODE}\b\s*(.*)$", t)
        if m and m.group(7) == kind:
            if cur and tail:
                cur["message"] = clean(cur["message"] + " ".join(tail))
            tail = []
            cur = {"code": m.group(0)[:10], "tech": m.group(1), "level": LEVEL[m.group(2)],
                   "sc_from_code": f"{m.group(3)}.{m.group(4)}.{int(m.group(5))}",
                   "message": "", "sc": None, "_rest": m.group(8)}
            entries.append(cur)
            rest = cur.pop("_rest")
            ms = re.match(r"^(.*\S)\s+(\d\.\d\.\d+)$", rest)
            if ms:
                cur["message"], cur["sc"] = clean(ms.group(1)), ms.group(2)
            else:
                cur["message"] = rest
            continue
        if cur is None:
            continue
        if cur["sc"] is None:
            ms = re.match(r"^()(\d\.\d\.\d+)$", t) or re.match(r"^(.*\S)\s+(\d\.\d\.\d+)$", t)
            if ms:
                cur["message"] = clean(cur["message"] + " " + ms.group(1)); cur["sc"] = ms.group(2)
            else:
                cur["message"] += " " + t
        else:
            tail.append(t)
    if cur and tail:
        cur["message"] = clean(cur["message"] + " ".join(tail))
    for e in entries:
        e["message"] = clean(e["message"])
    return entries

c_start = find(r"^1\. 檢測等級A\(21個檢測碼\)")
c_end = find(r"^\(三\)稽核評量碼格式")
e_start = find(r"^1\. 檢測等級A\(103個稽核評量碼\)")
e_end = find(r"^修正附件二")
checks = parse_codes(c_start, c_end, "C")
audits = parse_codes(e_start, e_end, "E")

# ---------- 驗證 ----------
errs = []
def count(es, lv): return sum(1 for e in es if e["level"] == lv)
for name, es, exp in (("C", checks, {"A": 21, "AA": 2, "AAA": 5}), ("E", audits, {"A": 103, "AA": 58, "AAA": 55})):
    for lv, n in exp.items():
        if count(es, lv) != n: errs.append(f"{name} {lv}: {count(es, lv)} != {n}")
    codes = [e["code"] for e in es]
    if len(codes) != len(set(codes)): errs.append(f"{name} duplicate codes")
    for e in es:
        if e["sc"] != e["sc_from_code"]: errs.append(f"{e['code']} sc {e['sc']} vs code {e['sc_from_code']}")
        if not e["message"]: errs.append(f"{e['code']} empty message")
        if "===" in e["message"] or "對應成功準則" in e["message"]: errs.append(f"{e['code']} noise")
if len(guidelines) != 13: errs.append(f"guidelines {len(guidelines)}")
if len(criteria) != 87: errs.append(f"criteria {len(criteria)}")
sc_ids = {c["id"] for c in criteria}
for e in checks + audits:
    if e["sc"] not in sc_ids: errs.append(f"{e['code']} unknown sc {e['sc']}")
sc_level = {c["id"]: c["level"] for c in criteria}
for e in checks + audits:
    if e["level"] != sc_level[e["sc"]]:
        e["note"] = f"原文列於{e['level']}級，但對應成功準則{e['sc']}為{sc_level[e['sc']]}級；依原文保留"

for c in criteria:
    c["checkCodes"] = [e["code"] for e in checks if e["sc"] == c["id"]]
    c["auditCodes"] = [e["code"] for e in audits if e["sc"] == c["id"]]
for e in checks + audits:
    e.pop("sc_from_code")

doc = {
    "standard": "網站無障礙規範",
    "version": "115.05",
    "publisher": "數位發展部",
    "published": "中華民國115年5月",
    "basedOn": {"name": "WCAG 2.2", "url": "https://www.w3.org/TR/WCAG22/", "date": "2024-12-12"},
    "levels": {"A": "必須滿足", "AA": "應滿足", "AAA": "可納入"},
    "codeFormat": {
        "pattern": "^[A-Z]{2}[123]\\d{6}[CE]$",
        "parts": ["技術簡稱(2碼)", "檢測等級(1=A,2=AA,3=AAA)", "原則", "指引", "成功準則(2碼)", "流水號(2碼)", "C=軟體檢測碼／E=人工稽核評量碼"],
        "tech": TECH,
    },
    "summary": {
        "guidelines": len(guidelines),
        "successCriteria": len(criteria),
        "activeSuccessCriteria": sum(1 for c in criteria if not c.get("removed")),
        "checkCodes": {lv: count(checks, lv) for lv in ("A", "AA", "AAA")} | {"total": len(checks)},
        "auditCodes": {lv: count(audits, lv) for lv in ("A", "AA", "AAA")} | {"total": len(audits)},
    },
    "guidelines": guidelines,
    "successCriteria": criteria,
    "checkCodes": checks,
    "auditCodes": audits,
}
print(json.dumps(doc["summary"], ensure_ascii=False))
if errs:
    print("ERRORS:", *errs[:40], sep="\n", file=sys.stderr)
    sys.exit(1)
with open(out, "w", encoding="utf-8", newline="\n") as f:
    json.dump(doc, f, ensure_ascii=False, indent=2)
    f.write("\n")
print("OK")
