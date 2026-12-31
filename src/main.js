import { Actor, log } from "apify";
import { fetchCpscRecalls, fetchFdaRecalls, fetchNhtsaRecalls } from "./recalls.js";

await Actor.init();

try {
  const input = (await Actor.getInput()) || {};
  const sources = Array.isArray(input.sources) && input.sources.length ? input.sources : ["cpsc", "fda_food", "fda_drug"];
  const keyword = String(input.keyword || "").trim();
  const startDate = String(input.startDate || "2026-09-01").trim();
  const maxResults = Math.max(1, Math.min(500, Number(input.maxResults) || 40));
  const perSource = Math.max(5, Math.ceil(maxResults / sources.length) + 5);

  const tasks = [];
  if (sources.includes("cpsc")) tasks.push(fetchCpscRecalls({ startDate, keyword, limit: perSource }));
  if (sources.includes("fda_food")) tasks.push(fetchFdaRecalls({ endpoint: "food", categoryLabel: "FDA Food", keyword, limit: perSource }));
  if (sources.includes("fda_drug")) tasks.push(fetchFdaRecalls({ endpoint: "drug", categoryLabel: "FDA Drug", keyword, limit: perSource }));
  if (sources.includes("fda_device")) tasks.push(fetchFdaRecalls({ endpoint: "device", categoryLabel: "FDA Medical Device", keyword, limit: perSource }));
  if (sources.includes("nhtsa_vehicle")) {
    tasks.push(fetchNhtsaRecalls({
      make: input.vehicleMake || "Toyota",
      model: input.vehicleModel || "Camry",
      year: input.vehicleYear || 2024,
      keyword,
      limit: perSource,
    }));
  }

  const batches = await Promise.all(tasks);
  const merged = batches.flat().slice(0, maxResults);
  log.info(`Fetched ${merged.length} normalized U.S. recall record(s) across [${sources.join(", ")}].`);

  let pushed = 0;
  for (let i = 0; i < merged.length; i += 1) {
    const rec = { ...merged[i], fetchedAt: new Date().toISOString() };
    try {
      const chargeRes = await Actor.charge({
        eventName: "recall-record",
        count: 1,
        idempotencyKey: `${rec.agency}-${rec.recallNumber}-${i}`,
      });
      await Actor.pushData(rec);
      pushed += 1;
      if (chargeRes?.eventChargeLimitReached) {
        log.info("Max charge limit reached; stopping cleanly.");
        break;
      }
    } catch (err) {
      log.warning(`Stopped at record ${i}: ${err?.message || err}`);
      break;
    }
  }
  log.info(`Pushed ${pushed} recall record(s).`);
} finally {
  await Actor.exit();
}
