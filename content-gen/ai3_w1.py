"""Sprint week 1 lessons. Each lesson teaches one idea, the usual mistake, and what to say in an interview."""
from ai3_common import L, Q, R

LESSONS = []

LESSONS.append(L(
    "s1-llm", "How a model writes", 25,
    idea="A language model does one thing: given some text, it scores every possible next token. Everything else is built on top of that loop.",
    content=r"""
Text is cut into **tokens**, chunks of roughly four English characters. The model reads all of them, outputs a probability for every token in its vocabulary, one is picked, it is appended, and the loop runs again. An answer of 500 tokens is 500 trips round that loop.

Three consequences explain most behaviour you will meet at work:

- **It has no memory between calls.** A chat works because your code resends the whole history every time. The context window is the model's entire world.
- **It predicts plausible text, not true text.** When the context lacks the fact, the most plausible continuation is a confident invention. That is what a hallucination is.
- **Tokens are the unit of everything.** Cost, speed and limits are all counted in tokens. Hindi, code and long ID numbers use more tokens per character than plain English.

How the next token gets picked is called **sampling**. Temperature flattens or sharpens the scores. Top-p keeps only the smallest set of tokens whose probabilities add up to p. Try both below.

One current detail that impresses interviewers: many of the newest frontier models reject these settings altogether. You steer them with instructions, schemas and an effort level. You will still tune temperature on open-weight models.
""",
    exercise="Open the tokenizer playground. Paste one English paragraph, the same paragraph in Hindi, and a 20-digit order number. Write down characters per token for each. Then ask any chat model a question about your company's internal policy and note how confident the invented answer sounds.",
    trap=("Assuming temperature 0 means the same answer every time.",
          "Batching and floating-point order on the server still cause small differences. Design for variation: validate outputs and test each case several times."),
    say="The model only ever sees the context window, so when an answer is wrong my first question is whether the right information was in the context at all.",
    widget="sampling",
    deeper="m07-llm-apis-prompting/m07-tokens-context-cost",
    resources=[
        R("Karpathy: Intro to Large Language Models", "https://www.youtube.com/watch?v=zjkBMFhNj_g", "video",
          "59 min. The best single hour to start with."),
        R("Karpathy: Deep Dive into LLMs like ChatGPT", "https://www.youtube.com/watch?v=7xTGNNLPyMI", "video",
          "3 h 31 min. Spread it over week 1 at 1.5x."),
        R("Tokenizer playground", "https://platform.openai.com/tokenizer", "article",
          "5 min. Paste Hindi, code and a long ID, then compare counts."),
    ],
    quiz=[
        Q("A chatbot forgets the user's name after 40 messages. What most likely happened?",
          ["The model's weights were updated","Your code trimmed the early messages before sending the request","Temperature was too high","The model has a 40-message limit"], 1,
          "The model keeps nothing between calls. If the name is gone, your code stopped sending it, usually through truncation or summarising."),
        Q("Which change is most likely to reduce invented facts in answers about your company's leave policy?",
          ["Lower the temperature","Use a larger max token limit","Put the relevant policy text in the context and allow \"not found\" as an answer","Ask the model to be accurate"], 2,
          "Invention comes from missing information. Supplying the source and a permitted way out attacks the cause. Temperature only changes how a guess is picked."),
    ],
))

LESSONS.append(L(
    "s1-api", "Calling a model reliably", 25,
    idea="A model API is a slow, rate-limited network service that sometimes fails. Treat it like one.",
    content=r"""
The demo version of an LLM call is three lines. The production version answers five questions: what if it is slow, what if it is refused, what if it is cut off, what if it fails twice, and what if you are charged for it twice?

- **Timeouts.** Set one on every call. Long answers should stream, so the user sees the first words quickly.
- **Retries.** Retry only what can heal: 429 (rate limited), 5xx, and connection errors. Never retry a 400; it will fail forever.
- **Backoff with jitter.** Wait longer after each failure, and randomise the wait. Without jitter, a thousand clients retry in the same instant and knock the service over again.
- **Stop reason.** Read it before using the text. "Hit the token limit" and "refused" both return HTTP 200 with content you must not treat as finished.
- **Idempotency.** If the call triggers an action such as sending an email, give it a key so a retry cannot do it twice.

Official SDKs already retry for you. Know how it works anyway, because writing it by hand is one of the most common coding-round tasks.

```python
import anthropic

client = anthropic.Anthropic(timeout=30.0, max_retries=3)

def ask(question: str) -> str:
    try:
        r = client.messages.create(
            model="claude-opus-5-6",
            max_tokens=16000,
            system="Answer in under 120 words. Say 'I don't know' when unsure.",
            messages=[{"role": "user", "content": question}],
        )
    except anthropic.RateLimitError:
        return queue_for_later(question)        # retries already used up
    except anthropic.APIStatusError as e:
        log.error("model call failed", status=e.status_code)
        raise

    if r.stop_reason != "end_turn":             # cut off, or refused
        raise RuntimeError(f"unusable answer: {r.stop_reason}")
    log.info("tokens", inp=r.usage.input_tokens, out=r.usage.output_tokens)
    return "".join(b.text for b in r.content if b.type == "text")
```
""",
    exercise='Write `ask()` for a provider you have a key for, with a timeout. Break it three ways: a wrong model name (400), a 1 ms timeout, and a tiny `max_tokens`. For each, write one line on what your code should do. Then finish the lab, where you build the retry logic yourself.',
    lab="retry-backoff",
    trap=("Wrapping everything in a bare try/except that retries every error.",
          "Bad requests get retried forever and hide your bug. Split errors into \"can heal\" and \"cannot heal\", and cap the total time, not only the number of attempts."),
    say="I retry on 429 and 5xx with exponential backoff and full jitter, cap total time, and check the stop reason before I trust the text.",
    deeper="m07-llm-apis-prompting/m07-calling-llm-apis",
    resources=[
        R("AWS Builders' Library: Timeouts, retries and backoff with jitter", "https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/", "article",
          "15 min. The source most interviewers learned this from."),
        R("FastAPI tutorial", "https://fastapi.tiangolo.com/tutorial/", "docs",
          "Do First Steps through Request Body, about 90 min."),
        R("Google AI Studio", "https://aistudio.google.com/", "article",
          "One place to try a model in the browser and get an API key. Check its current free limits."),
    ],
    quiz=[
        Q("Your service gets an HTTP 400 from the model API. What should the retry logic do?",
          ["Retry with backoff","Retry once immediately","Fail fast and log the request","Switch to another region"], 2,
          "A 400 means the request itself is invalid. The same bytes will fail every time, so retrying only adds delay and hides the bug."),
        Q("Why add random jitter to exponential backoff?",
          ["It makes retries faster on average","It stops many clients from retrying at the same moment","It is required by HTTP","It avoids being billed twice"], 1,
          "After an outage every client is on the same schedule. Jitter spreads them out so the recovering service is not hit by one big wave."),
    ],
))

LESSONS.append(L(
    "s1-structured", "Structured output", 20,
    idea="If code will read the answer, make the model fill in a schema. Never parse prose.",
    content=r"""
Asking for "JSON only" in a prompt works until it doesn't: a code fence appears, a field goes missing, a date arrives as "next Tuesday". There are three levels of protection, and you want all three.

1. **Constrain.** Use the provider's structured-output feature, which limits generation to tokens that fit your JSON schema.
2. **Validate.** Parse into a typed object, for example Pydantic. A schema guarantees the *shape*, never the *truth*: an invoice total can be a perfectly valid number and still be wrong.
3. **Repair once.** If a rule of yours fails, send the error text back for one more attempt. Then give up loudly and route the item to a person.

Schema design is prompt design. Field names and descriptions are instructions the model reads. Use enums in place of free text, add an explicit `"unknown"` value, and put a short reasoning field *before* the decision field so the thinking comes first.

```python
from typing import Literal
from pydantic import BaseModel, Field

class Ticket(BaseModel):
    evidence: str = Field(description="Exact words that justify the category")
    category: Literal["billing", "outage", "how_to", "unknown"]
    urgent: bool = Field(description="True only if work is blocked right now")

r = client.messages.parse(
    model="claude-opus-5-6",
    max_tokens=16000,
    messages=[{"role": "user", "content": f"Classify this ticket:\n{text}"}],
    output_format=Ticket,
)
ticket = r.parsed_output          # a validated Ticket

if ticket.evidence not in text:   # the shape is right; now check the truth
    send_to_human(text)
```
""",
    exercise='Take five real messy inputs, such as emails, invoices or tickets. Define a Pydantic model with at least one enum, an `unknown` value and an evidence field. Run all five and check by hand that every quoted evidence string really appears in the source.',
    lab="validate-json",
    trap=("Believing valid JSON means a correct answer.",
          "Add checks the schema cannot express: does the quoted evidence appear in the source, do line items add up to the total, is the date in the past?"),
    say="Schemas fix the shape, so I spend my validation effort on meaning: quotes must exist in the source and totals must add up.",
    deeper="m07-llm-apis-prompting/m07-structured-output",
    resources=[
        R("Jason Liu: Pydantic is all you need", "https://www.youtube.com/watch?v=yj-wSRJwrrc", "video",
          "17 min. The talk that made this pattern standard."),
        R("Structured outputs guide", "https://platform.claude.com/docs/en/build-with-claude/structured-outputs", "docs",
          "15 min. Read the limits section too."),
        R("Pydantic docs", "https://docs.pydantic.dev/latest/", "docs",
          "Models, Field and validators are enough."),
    ],
    quiz=[
        Q("A schema-constrained extractor returns valid JSON with the wrong invoice total. Best next step?",
          ["Tighten the JSON schema","Add a check that line items sum to the total, and route failures for review","Lower max tokens","Ask for JSON more firmly"], 1,
          "The schema has done its job; the shape is fine. Only a rule about meaning can catch a wrong but well-formed number."),
        Q("Why put a reasoning field before the decision field in a schema?",
          ["JSON requires strings first","The decision is generated after the reasoning, so it can use it","It reduces tokens","It makes parsing faster"], 1,
          "Tokens are written left to right. A decision written first cannot benefit from reasoning written afterwards; that reasoning becomes an excuse."),
    ],
))

LESSONS.append(L(
    "s1-context", "Prompt and context engineering", 25,
    idea="Your job is to choose the smallest set of tokens that makes the right answer the obvious one.",
    content=r"""
Prompting is writing clear instructions. Context engineering is the larger job: deciding what goes into the window on each call. That includes instructions, examples, retrieved documents, tool definitions, history and notes.

A dependable prompt has five parts: the role and goal, the rules with reasons, the material, two or three varied examples, and the output format. Give reasons with the rules. "Keep it under 50 words because it is read on a phone" generalises better than a bare limit.

- **More context can make answers worse.** Models use the start and end of long inputs best, and facts buried in the middle get missed. Researchers call this "lost in the middle".
- **Put long documents first and the question last.**
- **Separate instructions from data.** Wrap untrusted text in tags such as `<document>` and say that it is material to read, not orders to follow.
- **Examples teach the format and the edge cases.** Include one hard case and one "cannot answer" case, or the model will never decline.

Treat prompts as code: keep them in version control, review changes, and run your eval set before you merge.
""",
    exercise='Take a prompt that gives you mixed results. Rewrite it in five parts: role and goal, rules with reasons, material, examples, output format. Run old and new on the same ten inputs and count wins. Keep the ten inputs; they are the start of your eval set.',
    trap=("Fixing each bad answer by adding another line in capital letters.",
          "Soon you have 80 rules that contradict each other. Collect failures, group them, rewrite the prompt once per group, and measure on the whole set."),
    say="I think of context as a budget. Before adding tokens I ask which failure they fix, and I check that with the eval set.",
    deeper="m07-llm-apis-prompting/m07-prompt-techniques",
    resources=[
        R("Effective context engineering for AI agents", "https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents", "article",
          "20 min. The clearest write-up of the idea."),
        R("Prompt engineering overview", "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview", "docs",
          "45 min with the linked pages."),
        R("Lost in the Middle (paper)", "https://arxiv.org/abs/2307.03172", "docs",
          "Read the abstract and Figure 1."),
    ],
    quiz=[
        Q("You stuff 60 documents into a million-token window and the model ignores a fact in document 31. Best first fix?",
          ["Use a model with a bigger window","Retrieve and rerank so only the few relevant documents are sent","Repeat the question 60 times","Raise the temperature"], 1,
          "The fact fit in the window but was buried. Sending fewer, better documents fixes attention, cost and latency together."),
        Q("Which few-shot set is most useful for a classifier?",
          ["Ten easy examples of the commonest class","Three varied examples, including a hard one and an 'unknown'","One perfect example","Examples copied from your test set"], 1,
          "Variety shows where the boundaries are. Copying from the test set leaks the answers and makes your eval meaningless."),
    ],
))

LESSONS.append(L(
    "s1-cost", "Cost, latency and caching", 25,
    idea="Output tokens are slow and expensive, repeated input is nearly free if you cache it, and most money is saved by not using the biggest model for easy work.",
    content=r"""
You will be asked "what would this cost at scale?" in almost every design round. The sum is simple: **requests × (input tokens × input price + output tokens × output price)**. Output usually costs about five times as much as input.

Latency has two parts. **Time to first token** depends mostly on how much input must be read. **Time per token** after that depends on the model. A long answer is slow because of its length.

Work through these levers in this order:

1. **Send less.** Trim history, retrieve fewer chunks, shorten answers.
2. **Cache the prefix.** If requests start with the same tokens, providers can reuse that work at a fraction of the price. It is an exact prefix match, so fixed content goes first and anything that changes (a date, a user name) goes last.
3. **Route by difficulty.** Small model for easy cases, large model for the rest.
4. **Batch what can wait.** Overnight batch APIs are typically half price.

Judge by **cost per successful task**, never cost per call. A cheap model that needs three tries and a human is the expensive one.
""",
    exercise='Price your project idea at 1,000 and 100,000 requests a day with the calculator. Write one sentence: which lever saves the most, and what it costs in quality.',
    lab="cost-calculator",
    trap=("Putting today's date at the top of the system prompt.",
          "One changed byte at the start breaks the cache for everything after it. Move changing values to the end, and watch the cached-token count in the usage data."),
    say="At 100,000 requests a day, I would first cache the shared prefix, then route easy traffic to a small model, and I would report cost per resolved task.",
    widget="cost",
    deeper="m12-evals-llmops/m12-cost-latency-caching",
    resources=[
        R("Prompt caching guide", "https://platform.claude.com/docs/en/build-with-claude/prompt-caching", "docs",
          "20 min. Read the section on what breaks a cache."),
        R("Eugene Yan: Patterns for LLM systems", "https://eugeneyan.com/writing/llm-patterns/", "article",
          "50 min. Caching, guardrails and more, with trade-offs."),
    ],
    quiz=[
        Q("Which request usually costs more, at a 1:5 input to output price ratio?",
          ["1,000 tokens in, 1,000 out","2,000 tokens in, 100 out","They cost the same","It depends on temperature"], 0,
          "First: 1,000 + 5,000 = 6,000 units. Second: 2,000 + 500 = 2,500 units. Output length dominates."),
        Q("The cache hit rate falls to zero after a release that added the user's name to the first line of the system prompt. Why?",
          ["Names are private data","The prefix now differs for every user","The prompt became too long","Caching only works for documents"], 1,
          "Caching matches an exact prefix. A change in line one means nothing after it can be reused."),
    ],
))
