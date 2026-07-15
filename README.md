# Juno Self-Learning Health Pipeline

A reference architecture for turning a person’s own chat, symptom logs, connected-health records, and environmental context into **possible within-person patterns** that they can confirm, reject, or take to a clinician.

![Juno self-learning health pipeline](assets/juno-self-learning-pipeline.svg)

## What is novel

Most symptom trackers start with a rigid form. Juno starts with ordinary conversation, preserves the user’s own language, and connects it to time-aligned context. The learning loop is deliberately person-specific: it learns that one user’s “wrecked,” “foggy,” or “crashed” may map to different experiences and baselines than another user’s words.

The pipeline combines five ideas:

1. **Conversation-native capture** — extract only explicit symptoms, factors, timing, and severity while retaining the source-message provenance.
2. **Temporal alignment** — normalize relative phrases such as “last night” and compare same-day and lagged windows.
3. **Multi-modal context** — align user-entered factors with consented health data and optional environmental data.
4. **Within-person learning** — compare each user with their own rolling baseline instead of a population average.
5. **Human feedback** — every insight can be confirmed, rejected, or marked uncertain; that feedback updates future ranking.

## Safety contract

This is a health-support architecture, **not a diagnostic or causal-inference system**. It must:

- say “possible pattern” rather than “cause”;
- show the observations, time window, missingness, and confidence behind each insight;
- require enough repeated observations before surfacing a pattern;
- keep raw health content out of telemetry;
- let the user correct, delete, or export their data;
- route red-flag symptoms to an appropriate safety pathway instead of pattern analysis.

## Pipeline stages

| Stage | Input | Output |
|---|---|---|
| Consent and scope | User permissions and purpose | Allowed sources, retention, revocation state |
| Conversation extraction | User message | Explicit symptom/factor candidates with source spans |
| Temporal normalization | Relative and absolute time | Bounded event intervals |
| Personal ontology | User terms and corrections | Stable, user-specific symptom/factor concepts |
| Context alignment | Logs, health records, environment | Daily and lagged feature windows |
| Baseline model | Historical observations | Rolling personal ranges and missingness |
| Association ranking | Aligned features and outcomes | Candidate patterns with uncertainty |
| Safety and evidence gate | Candidate pattern | Suppressed, held, or explainable insight |
| Insight delivery | Approved evidence | Non-diagnostic chat card and clinician summary |
| Feedback loop | Confirm/reject/uncertain | Updated terminology, ranking, and confidence |

## Example insight

> **Possible pattern, not a diagnosis:** On 4 of the 5 days when your sleep was at least 90 minutes below your recent baseline, you logged worse fatigue the following day. This is based on 21 observed days; 3 days were missing sleep data. Does that match your experience?

The wording exposes the comparison, lag, count, denominator, missingness, and invitation to correct the system.

## Reference implementation

[`src/pipeline.ts`](src/pipeline.ts) defines a small, dependency-free TypeScript reference for:

- provenance-preserving event records;
- user-specific baselines;
- lagged factor/symptom windows;
- minimum-evidence and uncertainty gates;
- feedback-driven re-ranking.

The browser visualization is static and contains no health data. Open `index.html` locally to explore the stages.

## Relationship to Juno

Juno’s production text-chat contract already supports real logged symptom trends, user-entered triggers, and health-data pattern hypotheses, while requiring correlations to be described as possible patterns rather than causes. This repository documents the next-step learning architecture without copying private production code or credentials.

## Author

Designed and implemented by **Marshall Gould** ([@MarshallBear1](https://github.com/MarshallBear1)) for Juno.

## License

MIT
