#!/usr/bin/env python3
"""把 .epcb2 里每个 COMPONENT.attrs["Channel ID"] 同步为原理图 JSON 网表的值。

背景：删除并重建原理图页后，PCB 器件的 Channel ID 可能与原理图不一致，
导致 PCB DRC 报 1 条 "Import Changes | Netlist Error"（即使网表逐引脚一致）。
用法：停掉 LCEDA 客户端 → 导出原理图 JSON 网表（sch_Netlist.getNetlist()）到 sch_net.json
      → python3 05c_sync_channel_id.py sch_net.json <pcb.epcb2> → 重开工程跑 DRC。
"""
import json
import sys


def main():
    if len(sys.argv) != 3:
        print(__doc__)
        sys.exit(1)
    sch_net, pcb_path = sys.argv[1], sys.argv[2]
    sch = json.load(open(sch_net, encoding="utf-8"))["components"]
    sch_ch = {v["props"]["Designator"]: v["props"].get("Channel ID") for v in sch.values()}

    lines = open(pcb_path, encoding="utf-8").read().split("\n")
    comps, des = {}, {}
    for line in lines:
        if "||" not in line:
            continue
        a, b = line.split("||", 1)
        try:
            oa, ob = json.loads(a), json.loads(b.rstrip("|"))
        except Exception:
            continue
        if oa.get("type") == "COMPONENT":
            comps[oa["id"]] = ob
        elif oa.get("type") == "ATTR" and ob.get("key") == "Designator":
            des[ob.get("parentId")] = ob.get("value")

    out, changed = [], 0
    for line in lines:
        if "||" not in line:
            out.append(line)
            continue
        a, b = line.split("||", 1)
        try:
            oa, ob = json.loads(a), json.loads(b.rstrip("|"))
        except Exception:
            out.append(line)
            continue
        if oa.get("type") == "COMPONENT":
            ch = sch_ch.get(des.get(oa["id"]))
            if ch and ob.get("attrs", {}).get("Channel ID") != ch:
                ob["attrs"]["Channel ID"] = ch
                changed += 1
            line = json.dumps(oa, ensure_ascii=False, separators=(",", ":")) + "||" + \
                   json.dumps(ob, ensure_ascii=False, separators=(",", ":")) + "|"
        out.append(line)
    open(pcb_path, "w", encoding="utf-8").write("\n".join(out))
    print(f"components={len(comps)} changed={changed}")


if __name__ == "__main__":
    main()
