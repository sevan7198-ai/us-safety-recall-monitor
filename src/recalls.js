// Official U.S. government recall fetchers & normalizers (CPSC, openFDA, NHTSA).

const UA = "USRecallMonitorApifyActor/1.0 (+https://apify.com)";

function fmtFdaDate(raw) {
  const s = String(raw || "");
  if (/^\d{8}$/.test(s)) return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
  return s.slice(0, 10);
}

export function normalizeCpscRecord(item) {
  const products = Array.isArray(item.Products) ? item.Products : [];
  const hazards = Array.isArray(item.Hazards) ? item.Hazards : [];
  const mfrs = Array.isArray(item.Manufacturers) ? item.Manufacturers : [];
  const remedies = Array.isArray(item.Remedies) ? item.Remedies : [];
  return {
    agency: "CPSC",
    category: "Consumer Product",
    recallNumber: String(item.RecallNumber || item.RecallID || ""),
    recallDate: String(item.RecallDate || "").slice(0, 10),
    brandOrManufacturer: mfrs.map((m) => m.Name).filter(Boolean).join(", ") || "See description",
    productTitle: item.Title || products.map((p) => p.Name).filter(Boolean).join("; ") || "Consumer Product Recall",
    severity: "Consumer Safety Recall",
    hazardSummary: hazards.map((h) => h.Name).filter(Boolean).join("; ") || String(item.Description || "").slice(0, 220),
    remedy: remedies.map((r) => r.Name).filter(Boolean).join("; ") || "",
    sourceUrl: item.URL || "https://www.cpsc.gov/Recalls",
  };
}

export function normalizeFdaRecord(item, categoryLabel) {
  return {
    agency: "FDA",
    category: categoryLabel,
    recallNumber: String(item.recall_number || item.event_id || ""),
    recallDate: fmtFdaDate(item.report_date || item.recall_initiation_date),
    brandOrManufacturer: String(item.recalling_firm || ""),
    productTitle: String(item.product_description || "").slice(0, 220),
    severity: String(item.classification || "FDA Recall"),
    hazardSummary: String(item.reason_for_recall || "").slice(0, 280),
    remedy: String(item.status || ""),
    sourceUrl: "https://www.fda.gov/safety/recalls-market-withdrawals-safety-alerts",
  };
}

export function normalizeNhtsaRecord(item) {
  return {
    agency: "NHTSA",
    category: "Motor Vehicle",
    recallNumber: String(item.NHTSACampaignNumber || ""),
    recallDate: String(item.ReportReceivedDate || ""),
    brandOrManufacturer: String(item.Manufacturer || ""),
    productTitle: `${item.ModelYear || ""} ${item.Make || ""} ${item.Model || ""} — ${item.Component || ""}`.trim(),
    severity: item.parkIt ? "DO NOT DRIVE / PARK OUTSIDE" : "Safety Recall",
    hazardSummary: String(item.Consequence || item.Summary || "").slice(0, 280),
    remedy: String(item.Remedy || "").slice(0, 280),
    sourceUrl: `https://www.nhtsa.gov/recalls?nhtsaId=${encodeURIComponent(item.NHTSACampaignNumber || "")}`,
  };
}

export function matchesKeyword(record, keyword) {
  const q = String(keyword || "").trim().toLowerCase();
  if (!q) return true;
  const hay = `${record.brandOrManufacturer} ${record.productTitle} ${record.hazardSummary} ${record.category}`.toLowerCase();
  return hay.includes(q);
}

export async function fetchCpscRecalls({ startDate, keyword, limit }) {
  const qs = new URLSearchParams({ format: "json" });
  if (startDate) qs.set("RecallDateStart", startDate);
  if (keyword) qs.set("ProductDescription", keyword);
  const res = await fetch(`https://www.saferproducts.gov/RestWebServices/Recall?${qs.toString()}`, {
    headers: { "User-Agent": UA },
  });
  if (!res.ok) return [];
  const data = await res.json();
  if (!Array.isArray(data)) return [];
  return data.map(normalizeCpscRecord).filter((r) => matchesKeyword(r, keyword)).slice(0, limit);
}

export async function fetchFdaRecalls({ endpoint, categoryLabel, keyword, limit }) {
  const capped = Math.max(1, Math.min(100, limit));
  const searchPart = keyword
    ? `&search=${encodeURIComponent(`product_description:"${keyword}"+reason_for_recall:"${keyword}"+recalling_firm:"${keyword}"`)}`
    : "";
  const url = `https://api.fda.gov/${endpoint}/enforcement.json?limit=${capped}&sort=report_date:desc${searchPart}`;
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  if (!res.ok) return [];
  const data = await res.json();
  const rows = Array.isArray(data.results) ? data.results : [];
  return rows.map((r) => normalizeFdaRecord(r, categoryLabel)).filter((r) => matchesKeyword(r, keyword)).slice(0, limit);
}

export async function fetchNhtsaRecalls({ make, model, year, keyword, limit }) {
  if (!make || !model || !year) return [];
  const qs = new URLSearchParams({ make, model, modelYear: String(year) });
  const res = await fetch(`https://api.nhtsa.gov/recalls/recallsByVehicle?${qs.toString()}`, {
    headers: { "User-Agent": UA },
  });
  if (!res.ok) return [];
  const data = await res.json();
  const rows = Array.isArray(data.results) ? data.results : [];
  return rows.map(normalizeNhtsaRecord).filter((r) => matchesKeyword(r, keyword)).slice(0, limit);
}
