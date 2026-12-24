"""Revision notes for the core subject "ai-engineer-interview". Short pages to read the evening before an interview."""

NOTES = [
    ("answer-shape", "How to answer AI questions", r"""
Almost every strong answer has the same four parts. Practise until they come without thinking.

1. **Position.** One sentence. "I'd use hybrid search with a reranker."
2. **Reason.** Why it fits *this* case. "Users search by part number, and embeddings can't see those."
3. **Cost.** What you give up. "It adds around 100 to 200 ms and one more thing to run."
4. **Proof.** How you'd check. "I'd compare recall@5 on 100 labelled questions before and after."

**Sentences that signal experience**

- "Before I change anything, I'd find out which stage failed."
- "How often does this happen? One example isn't a trend."
- "On 100 cases, that difference is inside the noise."
- "The model may suggest it. Code decides."
- "I haven't used that. I'd expect it to work like X, and I'd check by doing Y."

**Sentences that hurt**

- "We tested it and it looked good."
- "I'd use a better model."
- "I'd add guardrails", with nothing after it.
- "The framework handles that."
"""),
    ("numbers", "Numbers worth knowing", r"""
| What | Number |
|---|---|
| 1 token | about 4 characters or ¾ of an English word |
| Output against input price | about 5 to 1 |
| Cached input | a tenth of the normal price or less |
| Batch processing | about half price |
| 1M vectors × 1,024 dimensions, float32 | about 4 GB |
| 1 day | 86,400 seconds, so 100K requests a day is about 1.2 a second |
| Rerank 50 passages | roughly 50 to 300 ms |
| RRF constant | 60 |
| Chunk size to start with | 300 to 600 tokens, 10 to 20% overlap |
| 95% per step, 20 steps | 36% succeed |
| 75% per try, three in a row | 42% |
| 80 of 100 correct | true rate plausibly 71 to 87% |
| Detect 80% against 85% | about 900 cases for each version |
| KV cache, Llama 3 70B | 320 KB per token, 2.5 GiB at 8K |
| LoRA, 4096 × 4096, rank 16 | 131K trained numbers, not 16.8M |
| Contextual retrieval (Anthropic's test) | 49% fewer failed searches, 67% with reranking |

Prices and speeds change. Say "roughly", and offer to check.
"""),
    ("glossary", "Thirty terms in one line each", r"""
**Models:** *Token*: the piece of text a model reads and writes. *Context window*: everything it can see in one call. *Logits*: raw scores before softmax. *Top-p*: keep the smallest set of tokens adding up to p. *Hallucination*: likely-sounding text with no support.

**Retrieval:** *Embedding*: text as a point in space. *HNSW*: a graph for finding near neighbours quickly. *BM25*: keyword ranking that rewards rare words. *RRF*: merging lists by rank. *Cross-encoder*: a model that scores a question and passage together. *Recall@k*: share of right passages in the first k. *MRR*: average of 1 / rank of the first hit.

**Evals:** *Trace*: the full record of one request. *Golden set*: fixed cases with known outcomes. *Faithfulness*: every claim supported by the sources. *TNR*: share of bad answers the judge catches. *Shadow mode*: decide but don't act. *Canary*: a small share of live traffic.

**Agents:** *Tool call*: the model asks, your code runs. *MCP*: a standard way to offer tools and data. *Compaction*: summarising old context. *Idempotency key*: makes a repeat harmless. *Lethal trifecta*: private data, untrusted content and a way out.

**Inference and training:** *Prefill*: reading the prompt. *Decode*: writing tokens. *KV cache*: stored keys and values. *Continuous batching*: requests join and leave at every step. *Quantisation*: fewer bits per weight. *LoRA*: training a small add-on. *DPO*: learning from preferred against rejected answers.
"""),
    ("night-before", "The night before", r"""
**One hour, no new topics**

- 10 min: your two-minute project story, aloud, twice.
- 10 min: your own numbers. Cases, pass rate before and after, cost per request, p95.
- 15 min: your failure table. The top three, and what you did.
- 10 min: the numbers page in this section.
- 10 min: the company. What do they sell, and where would AI fail there?
- 5 min: three questions for them.

**Good questions to ask**

- "How do you decide that a change to the AI is safe to release?"
- "What was the last thing that went wrong in production, and how did you notice?"
- "Who owns the quality of the answers?"
- "What would make you say, in six months, that this hire was right?"

If nobody can answer the first two, you've learned something important about the job.

**During the interview**

- Ask before you design. Two questions are enough.
- If you're stuck, say what you know, what you don't, and how you'd find out.
- Keep a pen ready. Write down every question. They're your best study material for the next one.
"""),
]
