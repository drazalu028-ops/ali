#!/usr/bin/env python3
"""Anyms-THANA v21 Bundle, Chain, Timestamp & Replayable Witness Verifier."""

from __future__ import annotations

import argparse
import hashlib
import json
import sys
from datetime import datetime
from pathlib import Path
from typing import Any

GENESIS_HASH = "0" * 64


def canonical_sha256(obj: Any) -> str:
    payload = json.dumps(obj, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    return hashlib.sha256(payload).hexdigest()


def file_sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def compute_bundle_root(artifacts: list[dict[str, Any]]) -> str:
    normalized = sorted(
        (str(item["path"]), str(item["sha256"]).lower())
        for item in artifacts
    )
    manifest = [{"path": p, "sha256": s} for p, s in normalized]
    return canonical_sha256(manifest)


def parse_utc_iso(ts: str) -> datetime | None:
    try:
        return datetime.fromisoformat(ts.replace("Z", "+00:00"))
    except Exception:
        return None


def verify_witness(witness_path: Path, expected_sha256: str | None = None) -> list[str]:
    errors: list[str] = []
    if not witness_path.exists():
        return [f"Missing witness file: {witness_path}"]

    actual_sha = file_sha256(witness_path)
    if expected_sha256 and actual_sha != expected_sha256.lower():
        errors.append(f"Witness SHA-256 mismatch: expected {expected_sha256}, got {actual_sha}")

    try:
        witness = json.loads(witness_path.read_text(encoding="utf-8"))
    except Exception as exc:
        return errors + [f"Invalid witness JSON: {exc}"]

    if witness.get("schema_version") != "anyms-thana.witness.v21":
        errors.append(f"Unexpected witness schema_version: {witness.get('schema_version')}")

    cycle = witness.get("detection_cycle")
    if not isinstance(cycle, int) or cycle < 0:
        errors.append(f"Invalid detection_cycle: {cycle}")

    stimulus = witness.get("stimulus_vector")
    if not isinstance(stimulus, list) or len(stimulus) == 0:
        errors.append("stimulus_vector must be a non-empty list")

    state_diff = witness.get("state_diff")
    if not isinstance(state_diff, dict) or "observed_out_data" not in state_diff:
        errors.append("Missing state_diff.observed_out_data in witness")

    return errors


def verify_chain(chain_path: Path, expected_tip_hash: str | None = None) -> list[str]:
    errors: list[str] = []
    if not chain_path.exists():
        return [f"Missing audit chain file: {chain_path}"]

    prev_hash = GENESIS_HASH
    prev_ts: datetime | None = None
    line_no = 0

    for raw_line in chain_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line:
            continue
        line_no += 1
        try:
            entry = json.loads(line)
        except Exception as exc:
            errors.append(f"Chain line {line_no} invalid JSON: {exc}")
            continue

        entry_prev = str(entry.get("prev_report_sha256", "")).lower()
        if entry_prev != prev_hash:
            errors.append(
                f"Chain break at line {line_no}: expected prev {prev_hash[:12]}..., got {entry_prev[:12]}..."
            )

        report_obj = entry.get("report")
        declared_sha = str(entry.get("report_sha256", "")).lower()
        if isinstance(report_obj, dict):
            computed_sha = canonical_sha256(report_obj)
            if declared_sha and computed_sha != declared_sha:
                errors.append(f"Chain line {line_no} canonical hash mismatch")
            prev_hash = computed_sha

            ts_str = report_obj.get("created_at_utc")
            if isinstance(ts_str, str):
                curr_ts = parse_utc_iso(ts_str)
                if curr_ts is None:
                    errors.append(f"Chain line {line_no} invalid timestamp format: {ts_str}")
                elif prev_ts is not None and curr_ts < prev_ts:
                    errors.append(f"Chain line {line_no} timestamp regression: {ts_str} < previous")
                else:
                    prev_ts = curr_ts
        elif declared_sha:
            prev_hash = declared_sha
        else:
            errors.append(f"Chain line {line_no} missing report hash")

    if line_no == 0:
        errors.append("Audit chain is empty")
    elif expected_tip_hash and prev_hash != expected_tip_hash.lower():
        errors.append(f"Chain tip mismatch: expected {expected_tip_hash[:12]}..., got {prev_hash[:12]}...")

    return errors


def verify_bundle(bundle_path: Path, chain_path: Path | None = None) -> tuple[bool, list[str]]:
    errors: list[str] = []
    if not bundle_path.exists():
        return False, [f"Bundle file not found: {bundle_path}"]

    try:
        bundle = json.loads(bundle_path.read_text(encoding="utf-8"))
    except Exception as exc:
        return False, [f"Invalid bundle JSON: {exc}"]

    if bundle.get("schema_version") != "anyms-thana.bundle.v21":
        errors.append("Invalid schema_version: expected 'anyms-thana.bundle.v21'")

    base_dir = bundle_path.parent
    chain_meta = bundle.get("chain") or {}
    trust = bundle.get("trust_boundaries") or {}
    timing = trust.get("timing_and_silicon") or {}

    if timing.get("measured_on_silicon") is False and timing.get("label") == "SILICON_MEASURED":
        errors.append("Policy violation: measured_on_silicon=false cannot claim SILICON_MEASURED")
    if timing.get("evidence_tier") == "estimated_stub" and timing.get("measured_on_silicon") is True:
        errors.append("Policy violation: estimated_stub cannot set measured_on_silicon=true")

    artifacts = bundle.get("artifacts")
    if not isinstance(artifacts, list) or not artifacts:
        errors.append("Bundle artifacts must be a non-empty list")
    else:
        for item in artifacts:
            rel_path = item.get("path")
            expected_sha = str(item.get("sha256", "")).lower()
            if not rel_path or not expected_sha:
                errors.append("Malformed artifact entry (missing path or sha256)")
                continue
            target = (base_dir / rel_path).resolve()
            if not target.exists():
                errors.append(f"Missing artifact file: {rel_path}")
                continue
            actual_sha = file_sha256(target)
            if actual_sha != expected_sha:
                errors.append(f"Artifact hash mismatch for {rel_path}")
            if item.get("kind") == "witness":
                errors.extend(verify_witness(target, expected_sha))

        expected_root = str(chain_meta.get("bundle_root_sha256", "")).lower()
        computed_root = compute_bundle_root(artifacts)
        if expected_root != computed_root:
            errors.append(f"Bundle root mismatch: expected {expected_root}, got {computed_root}")

    if chain_path is not None:
        report_sha = str(chain_meta.get("report_sha256", "")).lower() or None
        errors.extend(verify_chain(chain_path, expected_tip_hash=report_sha))

    return len(errors) == 0, errors


def main() -> int:
    parser = argparse.ArgumentParser(description="Verify Anyms-THANA v21 audit bundle.")
    parser.add_argument("--bundle", type=Path, required=True, help="Path to bundle_v21.json")
    parser.add_argument("--chain", type=Path, default=None, help="Optional path to audit_chain.jsonl")
    args = parser.parse_args()

    ok, errors = verify_bundle(args.bundle, args.chain)
    if ok:
        print(f"VERIFIED_V21: Bundle, witness, and timestamp chain passed ({args.bundle})")
        return 0
    print("REJECTED_V21:", file=sys.stderr)
    for err in errors:
        print(f"  - {err}", file=sys.stderr)
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
