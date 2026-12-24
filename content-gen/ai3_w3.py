"""Sprint week 3 lessons. Each lesson teaches one idea, the usual mistake, and what to say in an interview."""
from ai3_common import L, Q, R

LESSONS = []

LESSONS.append(L(
    "s3-errors", "Error analysis", 25,
    idea="Read real outputs and name what went wrong. It is the highest-value hour in AI engineering, and the one most people skip.",
    content=r"""
Evals are the biggest separator between candidates. Most people begin with a dashboard of generic scores such as "helpfulness 4.2". The people who run evals for a living begin by reading.

1. **Collect about 100 varied traces.** A trace is the full record: input, retrieved passages, tool calls, output. No users yet? Write varied questions by role, task and difficulty.
2. **Read and note.** Do at least the first 30 yourself. Write one plain sentence on the *first* thing that went wrong in each. Later errors are often caused by the first.
3. **Group the notes** into five to ten failure types: "ignored the date filter", "invented a policy", "right answer, wrong tone".
4. **Count them.** You now have a ranked to-do list. Usually two types cause most of the failures.
5. **Fix the largest**, and write an automatic check only for failures that will come back.

Stop when new traces no longer show you new types of failure. Repeat after every significant change, and look at 10 to 20 a week once you are live.

Practitioners Hamel Husain and Shreya Shankar report spending 60 to 80% of development time on error analysis and evaluation. Say that in an interview and then show your own failure table. Almost nobody else will have one.
""",
    exercise='Run 30 varied questions through your RAG project. For each bad answer write one plain sentence about the first thing that went wrong. Group the sentences, count them, and save the table as `FAILURES.md`. This file is worth more than another feature.',
    trap=("Asking a model to read the traces for you from the start.",
          "You lose the understanding that was the point of the exercise, and it will miss failures that need domain knowledge. Label the first 30 yourself, then let a model help."),
    say="Before I built any metric I read 100 traces. Two failure types explained most of the bad answers, so I fixed those first.",
    deeper="m12-evals-llmops/m12-eval-sets",
    resources=[
        R("Hamel Husain and Shreya Shankar: Evals FAQ", "https://hamel.dev/blog/posts/evals-faq/", "article",
          "60 min. The most useful page on this subject. Read it twice."),
        R("Lenny's Podcast: Why AI evals are the hottest new skill", "https://www.youtube.com/watch?v=BsWxPI9UM4c", "video",
          "1 h 46 min. Includes a live error analysis."),
        R("A field guide to improving AI products", "https://hamel.dev/blog/posts/field-guide/", "article",
          "30 min. Error analysis on real cases."),
    ],
    quiz=[
        Q("You have a working prototype and no evals. What do you do first?",
          ["Buy an evaluation platform","Add a 1-to-5 helpfulness judge","Read around 100 traces and group the failures","Write 500 synthetic tests"], 2,
          "You can't measure failures you haven't discovered. Generic scores move without telling you what to fix."),
        Q("In a trace the agent picks the wrong customer, then gives a wrong balance and a rude reply. What do you note?",
          ["All three, equally","The wrong customer, the first failure","The rude reply, since users saw it","Nothing until you have a rubric"], 1,
          "The balance error followed from the wrong customer. Fix the first cause and the later ones often vanish."),
    ],
))

LESSONS.append(L(
    "s3-judge", "Golden sets and LLM judges", 30,
    idea="Use code to check what code can check, a model to judge the rest, and people to check the model.",
    content=r"""
A **golden set** is a fixed list of inputs with known good outcomes. Begin with 20 to 50 cases taken from real failures. Include easy ones, hard ones, and ones where the right move is to decline. Give each case a category so you can see *where* quality moved.

Pick the cheapest grader that works:

1. **Code.** Exact match, valid JSON, "contains the order number", "the SQL returns the same rows". Fast, free and never moody.
2. **LLM as judge.** For things code can't see, such as "did it invent a policy?". Ask one narrow **pass or fail** question per judge, with a written definition and a few examples. Avoid 1-to-5 scales: nobody can say what separates a 3 from a 4.
3. **People.** Slow and costly, and the standard the judge is measured against.

**Validate the judge.** Label 100 to 200 examples by hand. Tune the judge on one half and test on the other. Report two numbers: of the cases people passed, how many did the judge pass (true positive rate), and of those people failed, how many did it fail (true negative rate)? Plain accuracy misleads: if 90% of answers are good, a judge that always says "pass" is 90% accurate and worthless.

Judges have known biases: they favour longer answers, the first option shown, and text in their own style. Randomise the order, and give the judge an "unknown" way out.
""",
    exercise='Pick your most common failure type. Write a one-question pass or fail judge for it, label 40 outputs yourself, and compute the true positive and true negative rates. Improve the judge prompt once and measure again.',
    lab="judge-agreement",
    trap=("Having a model write the test set, answer it and grade it.",
          "It will agree with itself. Real failures and human labels have to enter somewhere, or your 95% means nothing."),
    say="My judge asks one yes-or-no question. I checked it against human labels and report true positive and true negative rates, not accuracy.",
    deeper="m12-evals-llmops/m12-llm-as-judge",
    resources=[
        R("Hamel Husain: Creating an LLM judge that drives results", "https://hamel.dev/blog/posts/llm-judge/", "article",
          "40 min. Step by step, with prompts."),
        R("Eugene Yan: Evaluating LLM evaluators", "https://eugeneyan.com/writing/llm-evaluators/", "article",
          "45 min. The research, summarised well."),
        R("Judging LLM-as-a-judge (paper)", "https://arxiv.org/abs/2306.05685", "docs",
          "Section 3 covers the biases."),
    ],
    quiz=[
        Q("A judge agrees with people 91% of the time, and 90% of the answers are good. What do you conclude?",
          ["The judge is excellent","Almost nothing; look at how often it catches the bad ones","The humans are wrong","Switch to a 1-to-5 scale"], 1,
          "Always answering 'pass' would score 90%. The true negative rate tells you whether it detects failures at all."),
        Q("Which check should NOT use an LLM judge?",
          ["Is the tone suitable for a grieving customer?","Does the reply contain the correct order ID?","Is each claim supported by the passages?","Did it answer the actual question?"], 1,
          "A string comparison is free, instant and always right. Save judges for what code cannot see."),
    ],
))

LESSONS.append(L(
    "s3-stats", "Is it really better?", 20,
    idea="82 out of 100 against 78 out of 100 is probably noise. Know that before you announce it.",
    content=r"""
An eval score is an estimate from a small sample. If 80 of 100 cases pass, the true rate could plausibly be anywhere from 71% to 87%. Move the slider and watch how slowly that range shrinks.

- **Compare on the same cases.** Run old and new on an identical set and look at the cases that *changed*. "12 fixed, 3 broken" is stronger evidence than two averages, and you can read all 15.
- **Repeat runs.** Outputs vary, so run each case three to five times and use the pass rate per case.
- **Small gains need big sets.** Detecting a move from 80% to 85% with two independent samples takes about 900 cases each. If you have 100 cases, hunt for big improvements.

Then put it to work as a **release gate**. Keep two sets. The **regression set** holds things that already work and should pass nearly 100%; any drop blocks the merge. The **capability set** holds things you can't do yet and should start low, so it shows progress.

Decide the shipping rule *before* you see the results: "ship if faithfulness is at least 95%, no regression case breaks, and p95 latency stays under 4 seconds."
""",
    exercise='Change one thing in your project, such as the prompt or top-k. Run both versions on the same cases, list every case that flipped, and write a two-line verdict: ship or not, and why.',
    lab="is-it-better",
    trap=("Rerunning the eval until the number looks good.",
          "Try enough prompts and one will win by luck. Keep a held-out set that you score once, at the end."),
    say="On 100 cases, four points is inside the noise. I look at paired wins and losses and read every case that flipped.",
    widget="ci",
    deeper="m12-evals-llmops/m12-eval-sets",
    resources=[
        R("Demystifying evals for AI agents", "https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents", "article",
          "30 min. Regression against capability sets, and grader types."),
        R("Applied LLMs: what we learned in a year of building", "https://applied-llms.org/", "article",
          "60 min. The evaluation sections are the best part."),
    ],
    quiz=[
        Q("Version B scores 83% and version A 80% on the same 100 cases. B fixed 9 and broke 6. What now?",
          ["Ship B, it is 3 points better","Read the 15 changed cases before deciding","Discard B","Run it again until B clearly wins"], 1,
          "9 against 6 is close to a coin toss. The flipped cases will show whether the 6 breakages are serious."),
        Q("Your regression set sits at 71%. What does that tell you?",
          ["The product is terrible","It contains cases that never worked; move those to a capability set","You need a bigger model","Nothing"], 1,
          "A regression set should pass nearly always, so that any drop is an alarm. At 71% nobody will notice the alarm."),
    ],
))

LESSONS.append(L(
    "s3-evalci", "Evals in your release pipeline", 25,
    idea="An eval that runs on every change is a test suite. An eval you ran once is a slide.",
    content=r"""
You already know the shape of this from backend work: unit tests on the pull request, staging, canary, monitoring. AI systems need the same four gates. Only the checks differ.

1. **On every pull request.** Run the regression set. Use code checks first, then judges. Keep it under ten minutes and a fixed cost, or people will skip it.
2. **Before release.** Run the full set, each case three times, with latency and cost next to quality. Compare with the live version case by case.
3. **Canary.** Send 5% of traffic to the new version. Watch the thumbs-down rate, escalations to a person, refusals and cost per task.
4. **In production.** Sample real traces every week, judge them, and read 10 to 20 yourself. Every new failure becomes a case in the regression set.

**Version everything that changes behaviour.** Prompt, model ID, retrieval index, tool definitions and judge prompt. Log those five versions on every trace. Without them you can't answer the classic question: "the bot got worse, but nobody deployed anything".

When that happens, check in this order: a model alias that moved to a new version, documents that were re-indexed or deleted, a shift in what users ask, a tool or API that changed its response, and an upstream service timing out so the context arrives empty.

```yaml
# .github/workflows/evals.yml
on: pull_request
jobs:
  evals:
    steps:
      - run: python -m evals.run --set regression --repeat 1 --max-cost-usd 2
      - run: python -m evals.gate --min-pass 0.97 --no-new-failures
```

A gate needs a number and an owner. "Quality looks fine" is not a gate.
""",
    exercise="Add a script to your project that runs 20 cases and exits with code 1 when any case that used to pass now fails. Wire it to a GitHub Action. Break the prompt on purpose and take a screenshot of the red build for your README.",
    trap=("Building evals only offline, then never looking at production.",
          "Your golden set describes last month's users. Sample live traces weekly and feed new failures back into the set."),
    say="Every pull request runs the regression set and blocks on any new failure. Production failures become new cases, so the set grows with the product.",
    deeper="m12-evals-llmops/m12-observability-tracing",
    resources=[
        R("Demystifying evals for AI agents", "https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents", "article",
          "30 min. How to grow a set from 20 cases and when to retire one."),
        R("Langfuse documentation", "https://langfuse.com/docs", "docs",
          "Open source tracing with datasets and scores. Set it up in an hour."),
    ],
    quiz=[
        Q("Answers got worse this week. Your team deployed nothing. What do you check first?",
          ["Whether the temperature changed", "What changed around you: model alias, documents, user questions, tool responses",
           "Whether to fine-tune", "The CSS of the chat window"], 1,
          "Behaviour depends on things outside your repository. If you log a version for each, this takes minutes. If you don't, it takes days."),
        Q("The eval suite costs $40 and takes 50 minutes per pull request, so people skip it. Best fix?",
          ["Make it mandatory by policy", "Run a small regression set on each PR and the full set before release", "Delete the judges",
           "Run it once a quarter"], 1,
          "A fast, cheap gate that always runs beats a thorough one that doesn't. Keep the slow set for releases."),
    ],
))
