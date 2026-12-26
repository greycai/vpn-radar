"""Merge cited research and audit catalog fields; never infer missing performance."""
import argparse
import json
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / "dist/catalog.json"
FIELDS = {
    "运营起始年份": ("year",), "套餐报价": ("price", "plan", "annual"),
    "线路": ("line",), "地区": ("regions",), "协议": ("protocol",),
    "客户端": ("clients",), "付款方式": ("payment",), "流量": ("traffic",),
    "设备限制": ("devices",), "计费周期": ("billing",),
}
def valid_url(value):
    return isinstance(value, str) and urlsplit(value).scheme in ("http", "https") and bool(urlsplit(value).netloc)

def audit(item, date):
    records = item["records"]
    fields = {"来源数量": str(len({r.get("source") for r in records if r.get("source")}))}
    missing = []
    for label, keys in FIELDS.items():
        values = list(dict.fromkeys(str(r[k]).strip() for r in records for k in keys
                    if r.get(k) and str(r[k]).strip() not in ("—", "-", "未知", "不详", "未公开", "待核实")))
        if values:
            fields[label] = "；".join(values[:3]) + ("；另有其他来源记录" if len(values)>3 else "")
        else:
            missing.append(label)
    e = item.get("profile", {}).get("evaluation")
    if not e:
        missing.append("独立测速与长期稳定性证据")
    missing.append("本站实际节点测试")
    return {"date": date, "fields": fields, "missing": missing}

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--date", required=True)
    parser.add_argument("research", nargs="*", type=Path)
    args = parser.parse_args()
    catalog = json.loads(CATALOG.read_text())
    items = {x["id"]: x for x in catalog["items"]}
    protected = {"wgetcloud", "ouonetwork", "魔戒"}
    updated = set()
    for path in args.research:
        for entry in json.loads(path.read_text()):
            key = entry.get("id")
            if key not in items or key in protected:
                continue
            item = items[key]
            records = [r for r in entry.get("records", []) if r.get("source") and valid_url(r.get("url"))]
            if not records:
                continue
            for r in records:
                if r not in item["records"]:
                    item["records"].append(r)
            p = entry.get("profile")
            if p and p.get("summary") and p.get("links"):
                p["links"] = [l for l in p["links"] if valid_url(l.get("url")) and l.get("name")]
                p["plans"] = [a for a in p.get("plans", []) if a.get("cycle") in ("month","quarter","halfyear","year","prepaid")
                    and isinstance(a.get("price"), (int,float)) and a["price"]>0 and (a.get("gb") is None or (isinstance(a.get("gb"), (int,float)) and a["gb"]>0)) and a.get("currency","CNY") in ("CNY","USD") and a.get("name") and a.get("source")]
                if entry.get("evaluation") and not p.get("evaluation"):
                    p["evaluation"] = entry["evaluation"]
                e = p.get("evaluation")
                if e and (any(type(e.get(k)) is not int or not 0<=e[k]<=5 for k in ("stability","network")) or not e.get("basis")):
                    p.pop("evaluation", None)
                if p["links"]:
                    item["profile"] = p
            updated.add(key)
    for item in items.values():
        item["audit"] = audit(item,args.date)
    catalog["research"] = {"asOf": args.date, "catalogAudited": len(items), "newResearch": len(updated),
                           "profiles": sum(bool(x.get("profile")) for x in items.values())}
    CATALOG.write_text(json.dumps(catalog, ensure_ascii=False, indent=2)+"\n")
    print(catalog["research"])
if __name__ == "__main__":
    main()
