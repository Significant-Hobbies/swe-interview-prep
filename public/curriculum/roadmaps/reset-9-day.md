# 9-Day Reset

> A short sprint to break inertia. End the nine days with one real artifact — a working BM25 search — and the loop muscle memory restored.

Canonical: https://learn.significanthobbies.com/curriculum/roadmaps/reset-9-day

A short sprint to break inertia. End the nine days with one real artifact — a working BM25 search — and the loop muscle memory restored.

- Horizon: 9d
- Outcome: Rebuild learning momentum by taking one concept all the way to a shipped artifact.
- Tracks: Search & IR

Work each milestone as a claim that needs evidence. Predict the mechanism and
failure mode first, study the linked concepts, complete the drills without
copying an answer, and preserve the resulting code, measurements, or design.

## Milestone 1: Prerequisites — unlock the rest of this path

Concepts the later milestones depend on. Without these the planner cannot serve the rest of this roadmap.

### Concepts

- [Descriptive Statistics](https://learn.significanthobbies.com/curriculum/concepts/descriptive-statistics) — Summarizing data: mean, median, variance, correlation, and when each summary lies.
- [Probability Fundamentals](https://learn.significanthobbies.com/curriculum/concepts/probability-fundamentals) — Sample spaces, conditional probability, independence, and Bayes' rule for updating beliefs.
- [Random Variables & Distributions](https://learn.significanthobbies.com/curriculum/concepts/random-variables) — Discrete and continuous distributions, expectation, variance, and the law of large numbers.
- [Ranking Metrics](https://learn.significanthobbies.com/curriculum/concepts/ranking-metrics) — Precision, recall, MRR, and nDCG for measuring retrieval quality.
- [Estimation & Confidence Intervals](https://learn.significanthobbies.com/curriculum/concepts/estimation-confidence) — Point estimates, standard error, confidence intervals, and what '95% confident' actually means.
- [Hypothesis Testing](https://learn.significanthobbies.com/curriculum/concepts/hypothesis-testing) — Null and alternative hypotheses, p-values, significance, power, and Type I/II errors.





## Milestone 2: Days 1-3 — Retrieval foundations

Understand how lexical search ranks documents.

### Concepts

- [Tokenization](https://learn.significanthobbies.com/curriculum/concepts/tokenization) — Splitting text into terms: lowercasing, stemming, stop words, n-grams.
- [Inverted Index](https://learn.significanthobbies.com/curriculum/concepts/inverted-index) — Term → posting list mapping that powers fast keyword lookup.
- [TF-IDF](https://learn.significanthobbies.com/curriculum/concepts/tf-idf) — Term frequency × inverse document frequency weighting for relevance.
- [BM25](https://learn.significanthobbies.com/curriculum/concepts/bm25) — The standard lexical ranking function: TF saturation + IDF + length normalization.

### Practice drills

- [Build a search tokenizer](https://learn.significanthobbies.com/curriculum/drills/build-tokenizer)
- [Calculate a BM25 score by hand](https://learn.significanthobbies.com/curriculum/drills/calculate-bm25-score)



## Milestone 3: Days 4-6 — Build

Implement a working BM25 ranker on a real index.

### Concepts

- [BM25](https://learn.significanthobbies.com/curriculum/concepts/bm25) — The standard lexical ranking function: TF saturation + IDF + length normalization.
- [Inverted Index](https://learn.significanthobbies.com/curriculum/concepts/inverted-index) — Term → posting list mapping that powers fast keyword lookup.

### Practice drills

- [Build an inverted index](https://learn.significanthobbies.com/curriculum/drills/build-inverted-index)
- [Implement a BM25 ranker](https://learn.significanthobbies.com/curriculum/drills/implement-bm25-ranker)

### Build evidence

- **Implement BM25 search in HighSignal** — Index a corpus of articles and serve ranked keyword search using BM25.

## Milestone 4: Days 7-9 — Ship and review

Finish the artifact, write it up, and schedule reviews.

### Concepts

- [Search Evals](https://learn.significanthobbies.com/curriculum/concepts/search-evals) — Building a labelled query set and harness to compare retrieval approaches.

### Practice drills

- [Build a search eval harness](https://learn.significanthobbies.com/curriculum/drills/build-search-eval-harness)

### Build evidence

- **Search eval harness** — A reusable harness that scores any retriever against a labelled query set.
