import hashlib
import json
import pathlib
import sys

def canonical_sha256(obj: dict) -> str:
    norm = {k: obj[k] for k in sorted(obj.keys()) if k != "report_sha256"}
    raw = json.dumps(norm, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    return hashlib.sha256(raw).hexdigest()

def main() -> int:
    reports_dir = pathlib.Path("reports")
    latest = json.loads((reports_dir / "latest.json").read_text(encoding="utf-8"))
    assert canonical_sha256(latest) == latest["report_sha256"], "latest.json hash mismatch!"

    chain_file = reports_dir / "audit_chain.jsonl"
    lines = [ln.strip() for ln in chain_file.read_text(encoding="utf-8").splitlines() if ln.strip()]
    assert lines, "audit_chain.jsonl is empty!"

    expected_prev = "0" * 64
    for idx, ln in enumerate(lines, start=1):
        row = json.loads(ln)
        assert row["prev_report_sha256"] == expected_prev, f"Chain broken at entry {idx}!"
        calc_entry = canonical_sha256({
            "module": row["module"],
            "verdict": row["verdict"],
            "rtl_sha256": row["rtl_sha256"],
            "report_sha256": row["report_sha256"],
            "prev_report_sha256": row["prev_report_sha256"]
        })
        assert calc_entry == row["chain_entry_sha256"], f"Entry hash tampered at {idx}!"
        expected_prev = row["chain_entry_sha256"]

    print(f"OK: Verified latest.json + {len(lines)} linked audit chain entries.")
    return 0

if __name__ == "__main__":
    sys.exit(main())
