import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(resolve(root, path), "utf8");
const readme = read("README.md");
const pipeline = read("src/pipeline.ts");
const svg = read("assets/juno-self-learning-pipeline.svg");

const requiredStages = [
  "Consent and scope",
  "Conversation extraction",
  "Temporal normalization",
  "Personal ontology",
  "Context alignment",
  "Baseline model",
  "Association ranking",
  "Safety and evidence gate",
  "Insight delivery",
  "Feedback loop",
];

for (const stage of requiredStages) {
  if (!readme.includes(stage) || !svg.includes(stage)) {
    throw new Error(`Missing pipeline stage: ${stage}`);
  }
}

for (const contract of ["possible pattern", "not a diagnosis", "provenance", "missingness"]) {
  if (!readme.toLowerCase().includes(contract)) {
    throw new Error(`Missing safety contract: ${contract}`);
  }
}

for (const symbol of ["robustBaseline", "scoreLaggedPattern", "evidenceGate"]) {
  if (!pipeline.includes(`function ${symbol}`)) {
    throw new Error(`Missing reference function: ${symbol}`);
  }
}

console.log("Validated 10 stages, safety language, and reference pipeline functions.");
