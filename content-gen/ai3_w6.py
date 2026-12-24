"""Sprint week 6 lessons: enough model depth to answer the fundamentals round."""
from ai3_common import L, Q, R

LESSONS = []

LESSONS.append(L(
    "s6-transformer", "The transformer, explained once", 35,
    idea="Attention lets each word look at the other words and take what it needs. Stack that a few dozen times and you have a language model.",
    content=r"""
Follow one token through the model.

1. **Embedding.** The token becomes a vector. Position information is mixed in, because attention alone has no sense of order. Most current models use rotary embeddings (RoPE).
2. **Attention.** Each token makes three vectors. The **query** says "what am I looking for?", the **key** says "what do I offer?", and the **value** says "what I will hand over". Compare my query with every key, turn the scores into weights that sum to 1, and take the weighted mix of values.
3. **Feed-forward layer.** Each token is then processed on its own. Much of the model's stored knowledge seems to sit here.
4. **Residuals and normalisation.** Each block *adds* its result to its input, so signals and gradients survive through 80 layers.
5. **Output.** The last vector is compared with every token in the vocabulary, giving the scores you sample from.

The formula to know by heart:

`Attention(Q, K, V) = softmax(Q·Kᵀ / √d) · V`

**Three follow-ups you will get:**

- **Why divide by √d?** With long vectors the dot products grow large, softmax becomes almost one-hot, and gradients vanish. Scaling keeps the spread steady.
- **Why a causal mask?** While training, a token must not see the future, or predicting the next word would be cheating. Set those scores to minus infinity *before* softmax.
- **Why many heads?** Each head can follow a different relationship: grammar, names, position. They run in parallel on smaller vectors, so the cost stays about the same.

The price: every token compares with every other, so work grows with the *square* of the length. That single fact explains long-context cost, and most of the next lesson.
""",
    exercise="Draw the five steps on paper from memory, then explain them aloud in two minutes to someone who doesn't code. After that, write attention with a causal mask in the lab without looking at the formula.",
    lab="attention",
    trap=("Reciting 'query, key, value' without being able to say what is compared with what.",
          "Practise with a real sentence. In 'the cat sat because it was tired', the query from 'it' matches the key of 'cat', so 'it' receives the value of 'cat'."),
    say="Attention is a soft lookup: my query is matched against everyone's keys, and I get back a weighted mix of their values.",
    deeper="m06-nlp-transformers/m06-l3-attention",
    resources=[
        R("3Blue1Brown: Attention in transformers, visually explained", "https://www.youtube.com/watch?v=eMlx5fFNoYc", "video",
          "26 min. Watch this first."),
        R("Karpathy: Let's build GPT", "https://www.youtube.com/watch?v=kCc8FmEb1nY", "video", "1 h 56 min. Type along. The best two hours of this week."),
        R("The Illustrated Transformer", "https://jalammar.github.io/illustrated-transformer/", "article", "30 min. Keep it open while you code."),
    ],
    quiz=[
        Q("Where is the causal mask applied?",
          ["After softmax, by setting weights to zero", "Before softmax, by setting future scores to minus infinity", "On the values", "On the embeddings"], 1,
          "Zeroing weights after softmax leaves them no longer adding up to 1. Minus infinity before softmax gives exact zeros and a proper distribution."),
        Q("You double the prompt length. How does the attention computation over the prompt change?",
          ["Stays the same", "Doubles", "Roughly four times as much", "Halves"], 2,
          "Every token attends to every earlier one, so the number of pairs grows with the square of the length."),
    ],
))

LESSONS.append(L(
    "s6-inference", "Inference: speed, memory and the KV cache", 30,
    idea="Reading the prompt is fast and parallel. Writing the answer is slow and one token at a time. Almost every serving trick follows from that.",
    content=r"""
**Prefill** reads the whole prompt at once and is limited by compute. **Decode** writes one token per step and is limited by how fast weights can be read from memory. So you track two numbers: **time to first token** (mostly prefill and queueing) and **time per output token** (decode).

**The KV cache.** To write token 501 the model needs the keys and values of the first 500. Recomputing them each step would be hopeless, so they are stored. The cache makes generation practical, and it eats GPU memory:

`bytes per token = 2 × layers × KV heads × head size × bytes per number`

For Llama 3 70B that is 2 × 80 × 8 × 128 × 2 = **320 KB for every token**. An 8,000-token chat needs about 2.5 GB, *per user*. That is why long contexts limit how many people one GPU can serve. Change the numbers below.

**The levers:**

- **Continuous batching.** New requests join the running batch at every step and don't wait for the slowest one. The largest single gain in throughput.
- **Paged memory (vLLM).** Hands out the cache in small blocks, so little is wasted.
- **Grouped-query attention.** Several query heads share one set of keys and values. In the example above it cuts the cache eight times.
- **Quantisation.** Weights in 8 or 4 bits in place of 16. Less memory and faster decode, with a small quality loss you must measure.
- **Prefix caching.** Shared system prompts are read once. You already use this through provider APIs.
- **Speculative decoding.** A small model guesses several tokens and the big one checks them in one go. Same output, faster.

**Hosted API or your own GPUs?** Start hosted. Move when you have steady high volume, data that may not leave, or a small tuned model. An idle GPU costs the same as a busy one, so utilisation decides it.
""",
    exercise="Work out by hand the KV cache for a model with 32 layers, 8 KV heads, head size 128 and 16-bit numbers at 32,000 tokens. (Answer: 4 GiB, give or take rounding.) Then say how many such users fit in 40 GB of free memory.",
    lab="kv-cache",
    widget="kv",
    trap=("Saying 'use a bigger GPU' when serving runs out of memory.",
          "Work out whether weights or cache fill it. If it is the cache, limit context length or parallel requests, or quantise it. If it is the weights, quantise or split the model."),
    say="First I separate time to first token from time per token. Slow start points to prefill or queueing; slow streaming points to memory bandwidth.",
    deeper="m11-fine-tuning/m11-local-serving",
    resources=[
        R("Fast LLM Serving with vLLM and PagedAttention", "https://www.youtube.com/watch?v=5ZlavKF_98U", "video", "32 min, by its authors."),
        R("The KV Cache: Memory Usage in Transformers", "https://www.youtube.com/watch?v=80bIUggRJf4", "video", "8 min."),
        R("Transformer Inference Arithmetic", "https://kipp.ly/transformer-inference-arithmetic/", "article", "40 min. For AI labs and infrastructure roles."),
    ],
    quiz=[
        Q("The first token takes 6 seconds, then text streams quickly. Where is the problem?",
          ["Decode speed", "Prefill or queueing: a very long prompt or no free slot", "The network", "The tokenizer"], 1,
          "Fast streaming clears decode. Shorten or cache the prompt, or look at how long requests wait in the queue."),
        Q("What does continuous batching improve most?",
          ["Answer quality", "Total throughput, because finished requests free their slot at once", "Prompt length", "Model size"], 1,
          "Static batches wait for the longest answer. Letting requests join and leave at each step keeps the GPU full."),
    ],
))

LESSONS.append(L(
    "s6-finetune", "Fine-tuning: when, how, and proving it", 25,
    idea="Fine-tuning teaches behaviour. Retrieval supplies facts. Mixing those up is the most expensive mistake on this page.",
    content=r"""
Climb this ladder, and stop as soon as the eval passes:

1. A better prompt with examples.
2. Better context: retrieval, tools, cleaner data.
3. A stronger model.
4. Fine-tuning.

**Good reasons to fine-tune:** a strict format or tone that prompts can't hold, a narrow task at high volume where a small tuned model replaces a large one, or a language or domain the model handles badly. **Bad reason:** "so it knows our documents". Facts change weekly, tuning can't cite sources, and it can't respect who may see what.

**LoRA** makes it affordable. Freeze the big weight matrix and learn a small correction made from two thin matrices, `W + A·B`. For a 4096 × 4096 layer with rank 16 you train 131,072 numbers instead of 16.8 million, under 1%. **QLoRA** also keeps the frozen model in 4 bits, so a 7 to 8 billion parameter model can be tuned on one ordinary GPU.

**Data beats settings.** A few hundred to a few thousand clean, varied examples in exactly the format you will use later. Read them yourself. Remove duplicates that also appear in your test set.

**The words to know:** *SFT* learns from good examples. *DPO* learns from pairs, one preferred over the other. *Distillation* has a large model write examples for a small one; check the provider's terms first.

**Prove it was worth it.** Compare three systems on the same held-out cases: the base model with your *best* prompt, a larger model with the same prompt, and the tuned model. Report quality, cost and latency. Also check it didn't get worse at things you didn't train. Most teams skip the first comparison, and interviewers know it.
""",
    exercise="Pick the narrowest task in your project. Write down the three-way comparison you would run and the result that would justify tuning. If you have a free GPU on Colab, run QLoRA on a 1 to 4 billion parameter model with 300 examples.",
    trap=("Comparing the tuned model with a lazy prompt.",
          "Any tuning beats a bad prompt. Compare with your best prompt plus examples, on cases neither has seen."),
    say="I would fine-tune for form, not facts, and only after a strong prompt has failed on a held-out set.",
    deeper="m11-fine-tuning/m11-when-to-fine-tune",
    resources=[
        R("LoRA & QLoRA fine-tuning explained", "https://www.youtube.com/watch?v=t1caDsMzWBk", "video", "14 min."),
        R("Unsloth documentation", "https://unsloth.ai/docs", "docs", "Free notebooks that run on Colab."),
        R("LoRA (paper)", "https://arxiv.org/abs/2106.09685", "docs", "Read sections 1 and 4."),
    ],
    quiz=[
        Q("The company wants the bot to know this week's price list. What do you use?",
          ["Fine-tuning every week", "Retrieval or a tool that reads the price list", "A longer system prompt with last year's prices", "DPO"], 1,
          "Facts that change belong in a data store. Tuning would be stale by Monday and could not show its source."),
        Q("Why does LoRA need so little memory to train?",
          ["It trains on less data", "Only two small matrices per layer get gradients; the original weights stay frozen", "It removes layers", "It uses the CPU"], 1,
          "Gradients and optimiser state are needed only for the small matrices, which are under 1% of the weights."),
    ],
))

LESSONS.append(L(
    "s6-ml", "The machine learning basics they still ask", 30,
    idea="Six ideas cover most of the fundamentals round for an AI engineer. Learn them well enough to give an example of each.",
    content=r"""
**1. Overfitting.** The model memorises the training data and fails on new data. The sign is low training error with high validation error. Fix it with more data, a simpler model, regularisation or early stopping.

**2. Train, validation, test.** Learn on the first, make choices on the second, and touch the third once. The same rule applies to prompts: tuning a prompt on your test set is overfitting.

**3. Leakage.** Information from the future or from the test set slips into training. Classic case: predicting churn with a column that is only filled in after a customer leaves. Results look wonderful and collapse in production. When a number looks too good, suspect this first.

**4. Precision and recall.** Of what I flagged, how much was right? Of what I should have flagged, how much did I find? Lowering the threshold raises recall and usually lowers precision. F1 is their harmonic mean. Say which matters and why: a fraud check wants recall, an automatic account ban wants precision.

**5. Imbalance.** When 1% of cases are fraud, "never fraud" is 99% accurate. Use precision and recall, not accuracy. This is exactly why you check an LLM judge with true positive and true negative rates.

**6. Gradient descent.** Measure the error, work out which way each weight should move to reduce it, take a small step, repeat. Learning rate too high and it jumps around; too low and it crawls. Backpropagation is the chain rule applied backwards through the layers.

**Two more that come up:** cross-entropy loss (how surprised the model was by the right answer; perplexity is its exponential), and bias against variance (too simple against too sensitive).

You don't need proofs. You do need a real example for each, ideally from your own evals.
""",
    exercise="Write one sentence and one example from your own projects for each of the six. Record yourself explaining precision and recall in 60 seconds, then listen for the moment it gets vague.",
    trap=("Skipping this because the job is 'only APIs'.",
          "Many loops include a short fundamentals round, and it is the easiest one to pass with a weekend of revision."),
    say="Tuning a prompt against my test set is just overfitting with words, so I keep a held-out set that I score once.",
    deeper="m04-ml-basics/m04-l3-metrics",
    resources=[
        R("Google Machine Learning Crash Course", "https://developers.google.com/machine-learning/crash-course", "course",
          "Do classification, overfitting and embeddings. About 4 h."),
        R("StatQuest: Bias and Variance", "https://www.youtube.com/watch?v=EuBBz3bI-aA", "video", "6 min. His other short videos are as good."),
        R("Karpathy: building micrograd", "https://www.youtube.com/watch?v=VMj-3S1tku0", "video", "2 h 25 min. If you want backpropagation to click for good."),
    ],
    quiz=[
        Q("A fraud model is 99.2% accurate. Fraud is 0.8% of transactions. What do you ask?",
          ["How big is the model?", "What are its precision and recall on fraud?", "What was the learning rate?", "Is it a transformer?"], 1,
          "Predicting 'not fraud' every time also scores 99.2%. Accuracy says nothing here."),
        Q("Validation score is 0.97 and production is 0.61. What is the first suspect?",
          ["Leakage, or validation data that doesn't look like production", "Too few layers", "The learning rate", "Quantisation"], 0,
          "A gap that large usually means validation contained information, or a mix of cases, that production doesn't have."),
    ],
))
