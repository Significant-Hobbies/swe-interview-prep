# 12-Week Inference & Serving

> Build a production mental model for inference engines, memory, kernels, routing, hardware, and serving economics. Three four-week milestones move from mechanisms to production trade-offs and a measured synthesis artifact.

Canonical: https://learn.significanthobbies.com/curriculum/roadmaps/inference-serving-12w

Build a production mental model for inference engines, memory, kernels, routing, hardware, and serving economics. Three four-week milestones move from mechanisms to production trade-offs and a measured synthesis artifact.

- Horizon: 90d
- Outcome: Build a production mental model for inference engines, memory, kernels, routing, hardware, and serving economics.
- Tracks: Inference & Serving

Work each milestone as a claim that needs evidence. Predict the mechanism and
failure mode first, study the linked concepts, complete the drills without
copying an answer, and preserve the resulting code, measurements, or design.

## Milestone 1: Weeks 1-4 — Foundations and mechanisms

Build the domain vocabulary and explain the core mechanisms from first principles.

### Concepts

- [Structured Outputs](https://learn.significanthobbies.com/curriculum/concepts/structured-outputs) — Forcing LLM output into a validated JSON schema.
- [ML Math Foundations](https://learn.significanthobbies.com/curriculum/concepts/ml-math) — Vectors, matrices, dot products, matmul, shapes.
- [Gradient Descent](https://learn.significanthobbies.com/curriculum/concepts/ml-gradient-descent) — Loss surfaces, learning rate, SGD steps.
- [Backpropagation](https://learn.significanthobbies.com/curriculum/concepts/ml-backprop) — Chain rule, autograd, forward/backward passes.
- [Softmax & Cross-Entropy](https://learn.significanthobbies.com/curriculum/concepts/ml-softmax-xent) — Logits to probabilities, negative log-likelihood loss.
- [AdamW Optimizer](https://learn.significanthobbies.com/curriculum/concepts/ml-adamw) — Moments, weight decay, gradient clipping.
- [Tokenization (LLM)](https://learn.significanthobbies.com/curriculum/concepts/ml-tokenization) — Byte-level, char-level, BPE, vocab design.
- [Language Modeling](https://learn.significanthobbies.com/curriculum/concepts/ml-language-modeling) — Next-token prediction, context windows, perplexity.
- [Embeddings (Transformer)](https://learn.significanthobbies.com/curriculum/concepts/ml-embeddings) — Token & position embeddings, tied weights.
- [Self-Attention](https://learn.significanthobbies.com/curriculum/concepts/ml-self-attention) — Q/K/V, scaled dot-product, causal masking.
- [Multi-Head Attention](https://learn.significanthobbies.com/curriculum/concepts/ml-multi-head) — Parallel heads, head_dim split, output projection.
- [Transformer Block](https://learn.significanthobbies.com/curriculum/concepts/ml-transformer-block) — Pre-LayerNorm, residuals, MLP, GELU.
- [Training & Debugging](https://learn.significanthobbies.com/curriculum/concepts/ml-training) — Init, NaNs, overfit tests, gradient checks.
- [Checkpointing](https://learn.significanthobbies.com/curriculum/concepts/ml-checkpointing) — Weights + optimizer state, resume, dataset manifests.
- [Probability Fundamentals](https://learn.significanthobbies.com/curriculum/concepts/probability-fundamentals) — Sample spaces, conditional probability, independence, and Bayes' rule for updating beliefs.
- [Descriptive Statistics](https://learn.significanthobbies.com/curriculum/concepts/descriptive-statistics) — Summarizing data: mean, median, variance, correlation, and when each summary lies.
- [Sampling & Decoding](https://learn.significanthobbies.com/curriculum/concepts/ml-sampling) — Temperature, top-k, greedy decoding.
- [Training Data Engineering](https://learn.significanthobbies.com/curriculum/concepts/ml-data-engineering) — Cleaning, dedup, JSONL tasks, memorization tests.
- [LoRA & PEFT](https://learn.significanthobbies.com/curriculum/concepts/ml-lora) — Frozen base, low-rank adapters, rank/alpha.
- [Model Quantization](https://learn.significanthobbies.com/curriculum/concepts/model-quantization) — Post-training and quantization-aware methods, integer and low-bit formats, calibration, kernels, and quality trade-offs.
- [vLLM & Inference Engines](https://learn.significanthobbies.com/curriculum/concepts/inference-engines) — Request scheduling, model execution, memory management, distributed serving, APIs, and engine architecture.
- [KV Caching & PagedAttention](https://learn.significanthobbies.com/curriculum/concepts/kv-cache-paged-attention) — Attention-state reuse, KV memory sizing, paging, fragmentation, prefix caching, eviction, and multi-tenant pressure.
- [Continuous Batching](https://learn.significanthobbies.com/curriculum/concepts/continuous-batching) — Iteration-level scheduling, dynamic admission, prefill/decode interleaving, chunked prefill, and fairness.
- [Model Routing](https://learn.significanthobbies.com/curriculum/concepts/model-routing) — Sending each request to the cheapest model that can handle it.

### Practice drills

- [Schema-constrained extraction](https://learn.significanthobbies.com/curriculum/drills/structured-extraction)
- [Dot product and matmul shapes](https://learn.significanthobbies.com/curriculum/drills/ml-dot-matmul-shapes)
- [One SGD step on a quadratic](https://learn.significanthobbies.com/curriculum/drills/ml-sgd-step-quadratic)
- [Chain rule on a tiny graph](https://learn.significanthobbies.com/curriculum/drills/ml-chain-rule-gate)
- [Softmax and cross-entropy loss](https://learn.significanthobbies.com/curriculum/drills/ml-softmax-cross-entropy)
- [AdamW vs L2-on-gradient](https://learn.significanthobbies.com/curriculum/drills/ml-adamw-weight-decay)
- [One BPE merge step](https://learn.significanthobbies.com/curriculum/drills/ml-bpe-merge-step)
- [Perplexity from average NLL](https://learn.significanthobbies.com/curriculum/drills/ml-perplexity-from-nll)
- [Sinusoidal position encoding](https://learn.significanthobbies.com/curriculum/drills/ml-sinusoidal-position)
- [Scaled dot-product attention weights](https://learn.significanthobbies.com/curriculum/drills/ml-scaled-dot-attention)
- [Split embedding across heads](https://learn.significanthobbies.com/curriculum/drills/ml-multi-head-split)
- [Pre-LayerNorm residual block](https://learn.significanthobbies.com/curriculum/drills/ml-pre-norm-residual)
- [Overfit a single batch sanity check](https://learn.significanthobbies.com/curriculum/drills/ml-overfit-sanity-check)
- [Checkpoint must include optimizer state](https://learn.significanthobbies.com/curriculum/drills/ml-checkpoint-resume)
- [Apply Bayes' rule](https://learn.significanthobbies.com/curriculum/drills/conditional-probability-bayes)
- [Summarize a small dataset](https://learn.significanthobbies.com/curriculum/drills/summarize-dataset-stats)
- [Temperature scaling logits](https://learn.significanthobbies.com/curriculum/drills/ml-temperature-sampling)
- [Estimate training token budget](https://learn.significanthobbies.com/curriculum/drills/ml-token-budget-estimate)
- [LoRA parameter count](https://learn.significanthobbies.com/curriculum/drills/ml-lora-param-count)
- [Design exercise: Model Quantization](https://learn.significanthobbies.com/curriculum/drills/practice-model-quantization)
- [Design exercise: vLLM & Inference Engines](https://learn.significanthobbies.com/curriculum/drills/practice-inference-engines)
- [Design exercise: KV Caching & PagedAttention](https://learn.significanthobbies.com/curriculum/drills/practice-kv-cache-paged-attention)
- [Design exercise: Continuous Batching](https://learn.significanthobbies.com/curriculum/drills/practice-continuous-batching)
- [Route by cost and difficulty](https://learn.significanthobbies.com/curriculum/drills/route-by-query-cost)



## Milestone 2: Weeks 5-8 — Production systems and trade-offs

Design the production path, including resource, scale, safety, and operability trade-offs.

### Concepts

- [FlashAttention & Attention Kernels](https://learn.significanthobbies.com/curriculum/concepts/flashattention-kernels) — IO-aware tiling, fused kernels, SRAM/HBM movement, numerical stability, and hardware-aware attention.
- [Speculative Decoding](https://learn.significanthobbies.com/curriculum/concepts/speculative-decoding) — Draft models, token verification, acceptance rates, tree speculation, latency, and quality preservation.
- [GPU Utilization](https://learn.significanthobbies.com/curriculum/concepts/gpu-utilization) — Compute occupancy, memory bandwidth, kernel launch overhead, tensor parallelism, profiling, and saturation.
- [Inference Hardware](https://learn.significanthobbies.com/curriculum/concepts/inference-hardware) — GPUs, TPUs, NPUs, CPUs, memory bandwidth, interconnects, topology, precision support, and deployment fit.

### Practice drills

- [Design exercise: FlashAttention & Attention Kernels](https://learn.significanthobbies.com/curriculum/drills/practice-flashattention-kernels)
- [Design exercise: Speculative Decoding](https://learn.significanthobbies.com/curriculum/drills/practice-speculative-decoding)
- [Design exercise: GPU Utilization](https://learn.significanthobbies.com/curriculum/drills/practice-gpu-utilization)
- [Design exercise: Inference Hardware](https://learn.significanthobbies.com/curriculum/drills/practice-inference-hardware)



## Milestone 3: Weeks 9-12 — Reliability, verification, and synthesis

Test failure modes, measure outcomes, and ship the synthesis artifact.

### Concepts

- [Inference Cost & Latency Optimization](https://learn.significanthobbies.com/curriculum/concepts/inference-cost-latency) — Time to first token, inter-token latency, throughput, tail latency, utilization, quality, and cost per request.
- [Local & On-device Inference](https://learn.significanthobbies.com/curriculum/concepts/local-on-device-inference) — llama.cpp, WebGPU, mobile accelerators, model formats, privacy, offline operation, and constrained memory.
- [Browser ML Runtime](https://learn.significanthobbies.com/curriculum/concepts/ml-browser-runtime) — Web Workers, WASM, OPFS, TypedArrays.
- [WebGPU Compute](https://learn.significanthobbies.com/curriculum/concepts/ml-webgpu) — WGSL, compute kernels, matmul, CPU parity.

### Practice drills

- [Design exercise: Inference Cost & Latency Optimization](https://learn.significanthobbies.com/curriculum/drills/practice-inference-cost-latency)
- [Design exercise: Local & On-device Inference](https://learn.significanthobbies.com/curriculum/drills/practice-local-on-device-inference)
- [WASM linear memory growth](https://learn.significanthobbies.com/curriculum/drills/ml-wasm-linear-memory)
- [WebGPU buffer upload size](https://learn.significanthobbies.com/curriculum/drills/ml-webgpu-buffer-alignment)

### Build evidence

- **Synthesize: Inference & Serving** — Build a production mental model for inference engines, memory, kernels, routing, hardware, and serving economics. Produce one working system, benchmark, or evidence-backed design that integrates the path.
