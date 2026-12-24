"""AI engineering traps: questions with a tempting wrong answer. Written to traps-3.json by ai3_build.py."""
from traps1_common import T as _T

TRAPS = []


def T(id, title, level, frequency, prompt, options, answer, wrong, why, correct, fix, tip, asked=()):
    TRAPS.append(_T("trap-ai-engineering-" + id, "ai-engineering", title, level, frequency, prompt, options, answer, wrong, why, correct,
                    fix, tip, asked))


T("temperature-zero", "Temperature 0 and the test that fails on Tuesday", "Basic", "Very common",
  "Your team sets `temperature=0` and writes a unit test that compares the model's answer with a stored string. It passes for a week, then fails with no code change. What is the best explanation?",
  ["Someone changed the prompt", "Temperature 0 makes output repeatable most of the time, but batching, hardware and model updates still change it",
   "The provider ignores temperature", "The test ran out of tokens"], 1,
  "Temperature 0 is deterministic, so someone must have changed something.",
  "The parameter looks like a switch for randomness. In a textbook, always picking the top token is deterministic. In a real service, requests are batched with others, floating-point sums run in a different order, and the model behind an alias can be updated. Any of these can flip a close choice, and every token after that differs.",
  "Greedy decoding removes the *sampling* step and nothing else. When two tokens score almost the same, a tiny numeric difference decides, and the rest of the answer follows from it. So never compare model text with an exact string. Check properties: does it parse, does it contain the order number, does a validated judge pass it? Pin the exact model version, run important cases several times, and track the pass rate. Several of the newest models don't accept a temperature at all, which makes this habit even more useful.",
  "Replace `assert answer == expected` with checks on structure and meaning, and gate on a pass rate over several runs.",
  "Say: \"It lowers variation, it doesn't guarantee repeatability, so I test properties.\" Then name batching as a cause.")

T("valid-json-wrong-answer", "The schema passed, so the data must be right", "Intermediate", "Very common",
  "An extractor uses schema-constrained output. Every reply is valid JSON of the right type, yet 3% of invoice totals are wrong. A teammate suggests a stricter schema. What do you do?",
  ["Make the schema stricter", "Add checks on meaning: line items add up to the total, and the quoted text exists in the document",
   "Lower the temperature", "Ask for the JSON twice and compare the strings"], 1,
  "Tighten the schema until the errors stop.",
  "Schema errors are loud and easy to fix, so teams feel safe once they disappear. But a schema only describes shape. `total: 1240.00` is a perfect number whether or not the invoice says 1,420.00. The mistake has moved from the format, where code notices it, to the meaning, where nobody is looking.",
  "Constrained output limits *which tokens may be written*, so the shape is guaranteed. It knows nothing about the invoice. To catch wrong values, add rules that the schema can't express. Line items plus tax must equal the total. Dates must not be in the future. The model must also return the exact words it read, and your code must find those words in the document. Items that fail go back once with the error message, and then to a person. The 3% becomes a queue you can see, not silent errors in the books.",
  "Add an `evidence` field, check it is a substring of the source, and check the sums in code.",
  "One line does it: \"Schemas fix shape, so I spend my effort on checking meaning.\"")

T("accuracy-of-judge", "The judge that agrees 90% of the time", "Advanced", "Very common",
  "You compare an LLM judge with human labels on 200 answers. They agree on 90%. In the same set, 180 of the 200 answers are good. How good is the judge?",
  ["Very good, 90% is close to human level", "Impossible to say; a judge that always answers 'pass' would also score 90%",
   "Good enough if you add more examples", "Bad, because it should be 100%"], 1,
  "90% agreement is excellent, so use it as the release gate.",
  "Agreement sounds like quality, and 90% sounds like an A. The base rate is hidden in the second sentence. With mostly good answers, agreeing is easy: say 'pass' every time. The one job you need from a judge is to catch the 20 bad answers, and overall agreement hardly measures that.",
  "Split the number in two. The **true positive rate** is the share of good answers it passes, and the **true negative rate** is the share of bad answers it fails. The lazy judge scores 100% and 0%. A release gate needs a high true negative rate, because a missed failure reaches users. Collect more failed examples so that the second number rests on more than 20 cases. Also check how often two people agree with each other, which is the realistic ceiling. Then tune on half of the labels and report on the other half.",
  None,
  "Ask for the base rate before you react to any accuracy figure. Interviewers notice that at once.")

T("bigger-context", "Just use the million-token window", "Intermediate", "Very common",
  "Your RAG bot misses facts. A new model accepts a million tokens, so a colleague proposes sending all 400 documents with each question and deleting the retrieval code. What is the strongest objection?",
  ["The documents won't fit", "Accuracy on buried facts can fall, each call costs and waits far more, and per-user permissions disappear",
   "Long context isn't supported by the SDK", "The model will refuse"], 1,
  "It fits, so it's simpler and better. Retrieval is obsolete.",
  "The offer is attractive: less code and no missed passages. Demos with one hidden fact also look perfect. Real questions need several facts among many similar ones, and there attention is uneven. People also forget that the whole context is paid for and read again on every question, and that not every user may see all 400 documents.",
  "Three separate problems. **Quality:** models use the start and end of long inputs better than the middle, and similar passages distract them. **Cost and latency:** at 500,000 tokens a question, time to first token and price rise by a factor of a hundred compared with 5,000, although caching softens the price. **Access:** if everything is in the prompt, permissions can't be enforced for each user. Long context is still the right tool for one long document that must be read as a whole, or for a small fixed set that is cached. So compare both on your evals and choose by task.",
  None,
  "Don't say 'long context is bad'. Say when each one wins, then mention permissions, which most people forget.")

T("change-model-first", "The answer is wrong, so upgrade the model", "Intermediate", "Very common",
  "A RAG assistant answers 58% of test questions correctly. The team wants the most expensive model. You measure retrieval: the right passage is in the prompt for 61% of the questions. What should you do first?",
  ["Upgrade the model", "Improve retrieval, because it caps what any model can achieve", "Rewrite the system prompt", "Fine-tune on the failed questions"], 1,
  "Use a better model. The answers are bad and the model writes the answers.",
  "People fix the part they can see. The model produces the wrong sentence, so the model gets blamed. Retrieval fails silently: it always returns *something*, and the passages look related. Without measuring the stages separately, there's no sign that 39% of the questions never had a chance.",
  "The model answered 58% correctly when only 61% of the questions contained the needed passage, so it's already using nearly everything it's given. A better model could gain about three points. Improving retrieval could gain up to thirty. Look at the misses by type: exact codes suggest adding keyword search, vague follow-ups suggest query rewriting, passages at rank 20 suggest a reranker, and passages that are missing altogether suggest parsing. Measure recall again after each change. Then come back to the model question, because it may no longer be needed.",
  None,
  "Give the arithmetic aloud: 58 out of a possible 61. It shows you think in stages.")

T("filter-after-generation", "Hiding forbidden documents from the answer", "Advanced", "Common",
  "Your assistant searches all documents, generates an answer, then removes citations to documents the user may not see. Security review rejects it. Why?",
  ["Removing citations is slow", "The forbidden text already shaped the answer, and may be paraphrased in it", "Citations must never be edited", "The search index is not encrypted"], 1,
  "It's fine, because the user never sees the forbidden documents.",
  "In a normal web app, filtering just before display works, because rows are independent. A model mixes its inputs. Once a restricted salary table is in the context, the answer may say 'senior staff earn around 40 lakh' without a citation. Removing the link removes the evidence of the leak and not the leak itself.",
  "Access control must run **before** retrieval returns anything. Put the tenant and group filter into the search query, taken from the user's session on the server. That way, restricted text never reaches the reranker, the prompt, the cache or the logs. Add a second lock in the database with row-level security. Cache keys must include the user's access, or an answer built for a manager will be served to an intern. Finally, write tests that ask as user A for something only B may see, and require them to pass every time.",
  None,
  "Say 'filter in the query, never after generation', then bring up cache keys without being asked.")

T("agent-by-default", "Design an agent to process invoices", "Intermediate", "Very common",
  "The interviewer says: \"Design an AI agent that reads supplier invoices, matches them to purchase orders and schedules payment.\" What is the best opening?",
  ["Propose a planner agent with three sub-agents", "Point out that the steps are fixed, and propose a workflow with a model only where text must be understood",
   "Ask which agent framework they use", "Propose fine-tuning on old invoices"], 1,
  "Start drawing agents, because the question asked for an agent.",
  "The prompt contains the word 'agent', and refusing the framing feels risky. Candidates also want to show that they know the modern tools. But interviewers use this wording on purpose, to see whether you choose by need or by fashion. An agent that decides its own steps adds cost and unpredictability to a process that never varies.",
  "The steps are always the same: read, extract, match, check, schedule. Code should own that order. Use a model for the one thing code does badly, turning a messy PDF into typed fields. Then rules check the total, the supplier and the purchase order, and payment needs an idempotency key and approval above a limit. This is cheaper, testable step by step, and easy to audit, which finance will require. Say where an agent *would* earn its place: investigating the 5% of invoices that don't match, where the path depends on what it finds.",
  None,
  "Disagree politely with the wording, then offer the one place where an agent does fit. That earns more than either extreme.")

T("fine-tune-for-facts", "Fine-tune it on our documents", "Basic", "Very common",
  "A manager says: \"Fine-tune the model on our 3,000 policy documents so that it knows them.\" What is the main problem?",
  ["3,000 documents is too few", "Fine-tuning teaches style and behaviour well, and facts unreliably; it can't cite, update or respect permissions",
   "It would take months", "Models can't be fine-tuned on text"], 1,
  "Good idea, it's how you add company knowledge.",
  "It matches how people learn: study the documents, then know them. The word 'training' reinforces the picture. And a tuned model does start to *sound* like the policies, so a quick demo looks convincing. The confident tone hides that the details are often wrong.",
  "Fine-tuning changes how likely each next token is. That is well suited to format, tone and narrow tasks. Specific facts are stored unreliably and mixed with what the model already believed. There are practical problems too: a policy changes on Monday and the model stays wrong until you retrain, there's no source to show, and everyone gets the same knowledge whatever they're allowed to see. Retrieval solves all four. Combine them when it helps: retrieval for the facts, and a small tuned model for a strict output format at high volume.",
  None,
  "Use the short version: \"Fine-tune for form, retrieve for facts.\" Then give one good reason to fine-tune, so you don't sound dogmatic.")

T("average-hides-regression", "The new prompt scores higher, ship it", "Intermediate", "Common",
  "A new prompt raises the eval score from 80% to 84% on 100 cases. Looking closer, it fixed 9 cases and broke 5. All 5 are refund questions that used to work. Do you ship?",
  ["Yes, it is 4 points better", "No. 9 against 5 is weak evidence, and losing a whole category is a serious regression",
   "Yes, but tell support about refunds", "Run it again until it scores 90%"], 1,
  "Ship it. The number went up.",
  "One average is comfortable and easy to report. It treats every case as equal and hides which ones changed. Four points on 100 cases also feels like a result, although random variation alone can produce it. The pattern in the five broken cases carries more information than the headline number.",
  "Two reasons to hold. First, the evidence is thin: 14 cases changed, and 9 to 5 or better happens by luck often (a two-sided sign test gives about p = 0.42). Second, the five failures aren't random. They're one category, and refunds cost money. Read those five, find the line in the new prompt that causes them, fix it, and run again. Report scores by category so this shows up at once. And keep a regression set of things that must keep working, which blocks a release whatever the average says.",
  None,
  "Ask \"which cases flipped?\" before you comment on any average. It's the habit they are looking for.")

T("retry-everything", "Retry until it works", "Basic", "Very common",
  "A service calls an LLM API with `for i in range(5): try ... except Exception: time.sleep(1)`. Name the most serious problem.",
  ["Five attempts is too few", "It retries errors that can never succeed and, with a fixed wait, sends all clients back at the same moment",
   "`time.sleep` isn't accurate", "It should use a while loop"], 1,
  "It only needs more attempts or a longer sleep.",
  "It works on a laptop, where the only failures are short network problems. The two weaknesses appear only at scale: a bug that sends invalid requests gets repeated five times and looks like an outage, and a rate limit makes hundreds of workers wait exactly one second and strike again together.",
  "Sort errors into two groups. **Can heal:** 429, 5xx, timeouts and connection errors. **Can't heal:** 400, 401, 403 and 404, which should fail at once with a clear log line. For the first group use exponential backoff with full jitter, respect `retry-after`, and cap the total time, because a user won't wait 40 seconds. Remember that official SDKs already retry, so your loop may multiply their attempts. If the call causes an action, such as sending an email, add an idempotency key, since a timeout doesn't mean it failed.",
  """```python
except ApiError as e:
    if e.status != 429 and e.status < 500: raise       # can't heal
    if attempt == max_attempts - 1: raise
    sleep(max(random() * min(cap, base * 2 ** attempt), e.retry_after or 0))
```""",
  "Mention that the SDK already retries. Few candidates do, and it shows real use.")

T("cosine-threshold", "The 0.8 similarity threshold", "Intermediate", "Common",
  "A team copies the rule 'only use passages with cosine similarity above 0.8' into a system that uses a different embedding model. Now nearly every question returns nothing. Why?",
  ["The index is corrupted", "Score ranges differ between embedding models, so a threshold from one means nothing for another",
   "0.8 is too low", "Cosine similarity needs a reranker"], 1,
  "The documents must be bad, because nothing is similar enough.",
  "Cosine similarity runs from -1 to 1, so 0.8 looks like an absolute '80% similar'. It isn't. Some models squeeze nearly all text pairs between 0.7 and 0.9, while others put strong matches at 0.4. The number only has meaning inside one model, and often only for one type of text.",
  "Treat the score as a *ranking* signal, not a percentage. If you need a cut-off, set it from data. Take 50 answerable and 20 unanswerable questions, plot the top score for each, and choose the value that separates them best on your documents. Do it again whenever the embedding model, the chunking or the language changes. A reranker's score is usually a better basis for 'I don't know', because it judges the question and the passage together, though it also needs calibrating. Store the model name next to every vector, so the mix-up can't happen silently.",
  None,
  "Say how you'd choose the number: labelled answerable and unanswerable questions, then pick the point that separates them.")

T("eval-set-leak", "95% on the eval set, 70% in production", "Advanced", "Common",
  "You improved a prompt over three weeks by checking it against the same 60 cases and adding examples for each failure. It now scores 95%. Real users get about 70%. What went wrong?",
  ["Production uses a different model", "The prompt was fitted to those 60 cases, so the score no longer predicts anything",
   "60 cases is a large enough set", "Users ask bad questions"], 1,
  "Production must be broken, because the evals are great.",
  "It never felt like training, because no weights changed. But each time you look at a failure and edit the prompt, you teach the system those exact cases. Putting them into the prompt as examples goes further and hands it the answers. The score climbs steadily, which feels like progress.",
  "This is overfitting, done by hand. Use the same discipline as machine learning. Split the cases: a **development** set that you may read and tune on, and a **held-out** set that you score rarely and never read while tuning. Never use eval cases as prompt examples. Refresh both sets with real traffic each month, since users drift. Then the gap between the two scores becomes useful: a large gap means you're memorising. In this situation, sample 100 live traces, label them, and treat that as the true starting point.",
  None,
  "Connect it to train and test splits. It proves that you understand the principle and not only the tool.")
