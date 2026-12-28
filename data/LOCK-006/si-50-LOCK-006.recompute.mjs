#!/usr/bin/env node
// ASI SI — Superintelligence Index (SI-50) — Zero-Dependency Public Recompute Verifier
// Usage: curl -sL https://aki1k.com/api/v2/si-50/recompute.mjs | node -

import crypto from "node:crypto";

const args = process.argv.slice(2);
const baseIdx = args.indexOf("--base");
const BASE = (baseIdx >= 0 && args[baseIdx + 1] ? args[baseIdx + 1] : "https://aki1k.com").replace(/\/+$/, "");

function normalizeVersion(v) {
  const s = String(v || "").trim().toLowerCase();
  if (s === "v2.0") return "v2.0";
  if (s === "v2.1") return "v2.1";
  return "v2.2";
}

function computeWeightedMean(c) {
  return Number((
    0.35 * Number(c.pillar_compute_energy) +
    0.25 * Number(c.pillar_talent_research) +
    0.20 * Number(c.pillar_deployment) +
    0.20 * Number(c.pillar_governance)
  ).toFixed(4));
}

function computeWeakestLinkPenalty(wm, c, version) {
  const minP = Math.min(
    Number(c.pillar_compute_energy),
    Number(c.pillar_talent_research),
    Number(c.pillar_deployment),
    Number(c.pillar_governance)
  );
  const offset = normalizeVersion(version) === "v2.0" ? 100 : 0;
  return Math.min(5, Math.max(0, Math.floor((wm - minP - offset) / 25)));
}

function parseCsvLine(line) {
  const out = [];
  let cur = "";
  let inQ = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQ) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') inQ = false;
      else cur += ch;
    } else {
      if (ch === '"') inQ = true;
      else if (ch === ",") { out.push(cur); cur = ""; }
      else cur += ch;
    }
  }
  out.push(cur);
  return out;
}

(async () => {
  const [lockRes, statusRes] = await Promise.all([
    fetch(BASE + "/api/v2/si-50/locks/latest"),
    fetch(BASE + "/api/v2/si-50/locks/status"),
  ]);
  if (!lockRes.ok || !statusRes.ok) {
    console.error("Upstream fetch failed:", lockRes.status, statusRes.status);
    process.exit(1);
  }
  const lock = await lockRes.json();
  const statusObj = await statusRes.json();
  const csvRes = await fetch(BASE + "/api/v2/si-50/export/latest.csv?lock=" + encodeURIComponent(lock.lock_id));
  if (!csvRes.ok) {
    console.error("CSV fetch failed:", csvRes.status);
    process.exit(1);
  }
  const csvText = await csvRes.text();

  const csvByte1Clean = csvText.startsWith("rank,rank_band,country_code,country_name,tier,");
  const lines = csvText.trim().split(/\r?\n/);
  const headers = parseCsvLine(lines[0]);
  const csvRows = lines.slice(1).map((l) => {
    const cols = parseCsvLine(l);
    const obj = {};
    headers.forEach((h, idx) => { obj[h] = cols[idx]; });
    return obj;
  });

  const version = normalizeVersion(lock.formula_version);
  const failures = [];
  let maxScoreDiff = 0;

  const countries = lock.countries || [];
  if (countries.length !== 50) failures.push("Expected 50 countries, got " + countries.length);
  if (csvRows.length !== 50) failures.push("Expected 50 CSV rows, got " + csvRows.length);

  for (const c of countries) {
    const wm = computeWeightedMean(c);
    const wlp = computeWeakestLinkPenalty(wm, c, version);
    if (wlp !== Number(c.weakest_link_penalty)) {
      failures.push(c.country_code + ": weakest_link_penalty stored=" + c.weakest_link_penalty + " recomputed=" + wlp);
    }
    const raw = Number((Number(c.quarterly_stock) + Number(c.weekly_flow) - wlp - Number(c.quiet_decay_cumulative)).toFixed(2));
    const expectedFinal = Math.min(999, Math.max(600, Number(raw.toFixed(1))));
    const diff = Math.abs(expectedFinal - Number(c.final_score));
    if (diff > maxScoreDiff) maxScoreDiff = diff;
    if (diff > 0.001) {
      failures.push(c.country_code + ": final_score stored=" + c.final_score + " recomputed=" + expectedFinal);
    }
    const csvRow = csvRows.find((r) => r.country_code === c.country_code);
    if (!csvRow) {
      failures.push(c.country_code + ": missing from CSV");
    } else if (Math.abs(Number(csvRow.final_score) - Number(c.final_score)) > 0.001) {
      failures.push(c.country_code + ": CSV final_score mismatch");
    }
  }

  const canonicalPayload = JSON.stringify({
    lock_id: lock.lock_id,
    formula_version: lock.formula_version,
    verified_at_utc: lock.verified_at_utc,
    countries: lock.countries,
    movers: lock.movers,
  });
  const recomputedSha = crypto.createHash("sha256").update(canonicalPayload).digest("hex");
  const cryptoHashMatch = Boolean(lock.sha256_hash) && recomputedSha === lock.sha256_hash;

  const hdrLockId = lockRes.headers.get("x-si50-lock-id") || lockRes.headers.get("x-aki-si50-lock");
  const hdrSha = lockRes.headers.get("x-si50-hash") || lockRes.headers.get("x-aki-sha256");
  const lockIdMatch = hdrLockId === lock.lock_id && statusObj.active_lock_id === lock.lock_id;
  const shaMatch = Boolean(lock.sha256_hash) && hdrSha === lock.sha256_hash && statusObj.active_sha256 === lock.sha256_hash;
  if (!cryptoHashMatch) failures.push("Cryptographic SHA-256 recompute mismatch: recomputed=" + recomputedSha + " published=" + lock.sha256_hash);
  if (!lockIdMatch) failures.push("Lock ID header/status mismatch: hdr=" + hdrLockId + " body=" + lock.lock_id);
  if (!shaMatch) failures.push("SHA header/status mismatch: hdr=" + hdrSha + " body=" + lock.sha256_hash);
  if (!csvByte1Clean) failures.push("CSV does not start with RFC 4180 header on byte 1");

  const result = {
    brand: "ASI SI — Superintelligence Index",
    verdict: failures.length === 0 ? "PASS_100_PERCENT_REPRODUCIBLE" : "FAIL",
    lock_id: lock.lock_id,
    lock_id_header_match: lockIdMatch,
    lock_state: statusObj.lock_state,
    formula_version: version,
    published_sha256: lock.sha256_hash,
    recomputed_sha256: recomputedSha,
    cryptographic_hash_match: cryptoHashMatch,
    sha256_hash: lock.sha256_hash,
    sha256_header_match: shaMatch,
    csv_byte1_clean: csvByte1Clean,
    countries_verified: countries.length,
    csv_rows_verified: csvRows.length,
    max_score_diff: Number(maxScoreDiff.toFixed(6)),
    failures_count: failures.length,
    failures: failures.slice(0, 10),
  };
  console.log(JSON.stringify(result, null, 2));
  process.exit(failures.length === 0 ? 0 : 1);
})();
