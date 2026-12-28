# SI-50 Sovereign AI Index — LOCK-006

ASI SI Open Data, by ASI SI — Superintelligence Index.

- Canonical index: https://aki1k.com/si-50
- Canonical open-data page: https://aki1k.com/github
- GitHub mirror (non-authoritative): https://github.com/superintelligence-index/si-50-data
- Lock ID: `LOCK-006`
- Lock SHA-256 (manifest live_lock_sha256): `5e846c82aa111fdfd9c8d92758e0831d247746bc63a7fc7d6f680afaf4864d14`
- Sealed UTC: see canonical index
- Paid rank weight: 0%
- Licence: CC-BY-4.0

50 sovereign nations ranked weekly across Compute & Energy (35%), Talent (25%), Deployment (20%), and Governance (20%).

## Files
- `si-50-LOCK-006.json` (53176 bytes) — source: https://aki1k.com/api/v2/si-50/locks/latest
- `si-50-LOCK-006.csv` (5230 bytes) — source: https://aki1k.com/api/v2/si-50/export/latest.csv
- `si-50-LOCK-006.md` (5915 bytes) — source: https://aki1k.com/si-50.md
- `si-50-LOCK-006.recompute.mjs` (6186 bytes) — source: https://aki1k.com/api/v2/si-50/recompute.mjs
- `manifest.json` (8899 bytes) — source: https://aki1k.com/api/v2/github/manifest.json

## Verification
1. Check file hashes against `SHA256SUMS.txt` in this release (`sha256sum -c SHA256SUMS.txt`).
2. Compare the lock ID and lock SHA-256 above with the live manifest at https://aki1k.com/api/v2/github/manifest.json and the canonical index page.
3. Where a recompute script is included, read it first, then run it locally against the JSON export to reproduce the ranking. Never pipe remote code into an interpreter.
4. Parity is green only when the release tag exactly matches the lock ID and the lock SHA-256 matches the manifest.

The canonical source of truth is aki1k.com. This GitHub release is a public, read-only verification mirror; it does not determine rankings. Corrections are published as new locks, never by editing a sealed lock.
