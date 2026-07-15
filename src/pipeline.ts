/**
 * Juno self-learning health pipeline — public reference implementation.
 *
 * The implementation is intentionally dependency-free and contains no
 * production endpoints, credentials, prompts, or personal health data.
 */

export type SourceKind = "chat" | "symptom_log" | "health" | "environment";
export type Feedback = "confirmed" | "rejected" | "uncertain";

export interface Provenance {
  source: SourceKind;
  sourceId: string;
  observedAt: string;
  extractedFrom?: { start: number; end: number };
}

export interface Observation {
  id: string;
  userId: string;
  concept: string;
  kind: "symptom" | "factor";
  value: number;
  unit: string;
  interval: { start: string; end: string };
  confidence: number;
  provenance: Provenance;
}

export interface Baseline {
  concept: string;
  median: number;
  medianAbsoluteDeviation: number;
  observedDays: number;
  missingDays: number;
}

export interface CandidatePattern {
  factor: string;
  symptom: string;
  lagHours: number;
  exposedCount: number;
  alignedCount: number;
  unexposedCount: number;
  effect: number;
  stability: number;
  missingRate: number;
  feedbackAdjustment: number;
}

export interface ExplainableInsight {
  status: "hold" | "show";
  reason: string;
  headline?: string;
  evidence?: string;
  caveat?: string;
}

const DAY_MS = 86_400_000;

export function robustBaseline(
  concept: string,
  values: Array<number | null>,
): Baseline {
  const present = values.filter((value): value is number => value !== null);
  const median = percentile(present, 0.5);
  const deviations = present.map((value) => Math.abs(value - median));

  return {
    concept,
    median,
    medianAbsoluteDeviation: percentile(deviations, 0.5),
    observedDays: present.length,
    missingDays: values.length - present.length,
  };
}

/**
 * Rank a bounded lag hypothesis using the user's own observations.
 * `factor` and `symptom` must already be normalized to one daily value.
 */
export function scoreLaggedPattern(input: {
  factorName: string;
  symptomName: string;
  lagDays: number;
  factor: Array<number | null>;
  symptom: Array<number | null>;
  factorThreshold: number;
  priorFeedback?: Feedback[];
}): CandidatePattern {
  if (input.lagDays < 0 || input.lagDays > 7) {
    throw new Error("lagDays must be between 0 and 7");
  }

  const exposed: number[] = [];
  const unexposed: number[] = [];
  let missing = 0;
  let aligned = 0;

  for (let day = 0; day + input.lagDays < input.factor.length; day += 1) {
    const factor = input.factor[day];
    const symptom = input.symptom[day + input.lagDays];
    if (factor === null || symptom === null) {
      missing += 1;
      continue;
    }

    aligned += 1;
    (factor >= input.factorThreshold ? exposed : unexposed).push(symptom);
  }

  const exposedMean = mean(exposed);
  const unexposedMean = mean(unexposed);
  const effect = exposedMean - unexposedMean;
  const feedback = input.priorFeedback ?? [];
  const feedbackAdjustment = feedback.reduce((score, item) => {
    if (item === "confirmed") return score + 0.08;
    if (item === "rejected") return score - 0.12;
    return score;
  }, 0);

  return {
    factor: input.factorName,
    symptom: input.symptomName,
    lagHours: input.lagDays * 24,
    exposedCount: exposed.length,
    alignedCount: aligned,
    unexposedCount: unexposed.length,
    effect,
    stability: bootstrapStability(exposed, unexposed),
    missingRate: missing / Math.max(1, missing + aligned),
    feedbackAdjustment,
  };
}

/**
 * Convert a candidate into language the product may show. These thresholds
 * are illustrative and must be clinically, statistically, and product-eval
 * reviewed before deployment.
 */
export function evidenceGate(pattern: CandidatePattern): ExplainableInsight {
  if (pattern.alignedCount < 14) {
    return { status: "hold", reason: "fewer than 14 aligned observations" };
  }
  if (pattern.exposedCount < 4 || pattern.unexposedCount < 4) {
    return { status: "hold", reason: "comparison groups are too small" };
  }
  if (pattern.missingRate > 0.35) {
    return { status: "hold", reason: "more than 35% of aligned data is missing" };
  }
  if (pattern.stability + pattern.feedbackAdjustment < 0.65) {
    return { status: "hold", reason: "the pattern is not stable enough yet" };
  }

  const lag = pattern.lagHours === 0 ? "the same day" : `${pattern.lagHours} hours later`;
  return {
    status: "show",
    reason: "minimum evidence and stability gates passed",
    headline: `Possible pattern: ${pattern.factor} and ${pattern.symptom}`,
    evidence: `${pattern.exposedCount} exposed observations were compared with ${pattern.unexposedCount} personal-baseline observations; the symptom difference was ${round(pattern.effect)} ${lag}.`,
    caveat: "This is a correlation in your logs, not proof of a cause or a diagnosis.",
  };
}

export function observationDay(observation: Observation): number {
  return Math.floor(new Date(observation.interval.start).getTime() / DAY_MS);
}

function mean(values: number[]): number {
  return values.length === 0
    ? 0
    : values.reduce((sum, value) => sum + value, 0) / values.length;
}

function percentile(values: number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const index = (sorted.length - 1) * p;
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (index - lower);
}

function bootstrapStability(exposed: number[], unexposed: number[]): number {
  if (exposed.length < 2 || unexposed.length < 2) return 0;
  const difference = Math.abs(mean(exposed) - mean(unexposed));
  const pooledSpread = Math.max(
    0.01,
    percentile([...exposed, ...unexposed], 0.75) -
      percentile([...exposed, ...unexposed], 0.25),
  );
  return Math.min(1, difference / pooledSpread);
}

function round(value: number): string {
  return (Math.round(value * 100) / 100).toFixed(2);
}
