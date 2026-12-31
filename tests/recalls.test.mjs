import assert from "node:assert/strict";
import test from "node:test";
import { matchesKeyword, normalizeCpscRecord, normalizeFdaRecord, normalizeNhtsaRecord } from "../src/recalls.js";

test("normalizers produce unified schema across CPSC, FDA, and NHTSA", () => {
  const cpsc = normalizeCpscRecord({
    RecallNumber: "27137",
    RecallDate: "2026-12-17T00:00:00",
    Title: "Swing Set Recall",
    Manufacturers: [{ Name: "Vuly Play" }],
    Hazards: [{ Name: "Fall hazard" }],
    Remedies: [{ Name: "Free repair kit" }],
    URL: "https://www.cpsc.gov/Recalls/2026/example",
  });
  assert.equal(cpsc.agency, "CPSC");
  assert.equal(cpsc.recallDate, "2026-12-17");
  assert.equal(matchesKeyword(cpsc, "vuly"), true);

  const fda = normalizeFdaRecord({
    recall_number: "F-0123-2026",
    report_date: "20261220",
    recalling_firm: "Acme Foods LLC",
    product_description: "Organic Spinach 16oz",
    classification: "Class I",
    reason_for_recall: "Potential Listeria contamination",
  }, "FDA Food");
  assert.equal(fda.recallDate, "2026-12-20");
  assert.equal(fda.severity, "Class I");

  const nhtsa = normalizeNhtsaRecord({
    NHTSACampaignNumber: "24V128000",
    Manufacturer: "Toyota",
    ModelYear: 2024,
    Make: "TOYOTA",
    Model: "CAMRY",
    Component: "AIR BAGS",
    parkIt: false,
    Consequence: "Air bag may not deploy.",
  });
  assert.equal(nhtsa.agency, "NHTSA");
  assert.match(nhtsa.sourceUrl, /24V128000/);
});
