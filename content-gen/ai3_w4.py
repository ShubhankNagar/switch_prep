"""Sprint week 4 lessons: agents, tools and MCP, long tasks, agent evals."""
from ai3_common import L, Q, R

LESSONS = []

LESSONS.append(L(
    "s4-agentloop", "Agents, and when not to build one", 30,
    idea="An agent is a loop: the model picks a tool, your code runs it, the result goes back, and it repeats until the job is done.",
    content=r"""
Strip away the frameworks and an agent is about twenty lines. The model never runs anything itself. It *asks* for a tool call, your code decides whether to run it, and you send back the result.

**Workflow or agent?** In a workflow, your code fixes the steps and the model fills in each one. In an agent, the model decides the next step. Choose the simplest option that works:

1. One good prompt with the right context.
2. A fixed chain: classify, retrieve, answer.
3. An agent, when you can't list the steps in advance *and* mistakes can be caught and undone.

**The arithmetic that decides it.** If each step succeeds 95% of the time and one failure ruins the task, 10 steps succeed 60% of the time and 20 steps 36%. Long chains need checks, retries and recovery at each step, or fewer steps. Try it below.

**Every loop needs brakes:** a step limit, a token or money budget, a time limit, detection of the same call repeated, and a clean way to hand over to a person.

```python
def run(task: str) -> str:
    messages = [{"role": "user", "content": task}]
    for _ in range(MAX_STEPS):
        r = client.messages.create(model="claude-opus-5-6", max_tokens=16000,
                                   tools=TOOLS, messages=messages)
        messages.append({"role": "assistant", "content": r.content})
        if r.stop_reason == "end_turn":
            return "".join(b.text for b in r.content if b.type == "text")
        if r.stop_reason == "pause_turn":
            continue
        if r.stop_reason != "tool_use":
            raise RuntimeError(r.stop_reason)      # refused, or cut off

        results = []
        for b in r.content:                        # there may be several calls
            if b.type == "tool_use":
                output, failed = run_tool(b.name, b.input)
                results.append({"type": "tool_result", "tool_use_id": b.id,
                                "content": output, "is_error": failed})
        messages.append({"role": "user", "content": results})   # all in one message
    return hand_over_to_person(task, messages)
```

Write this by hand once. After that, use LangGraph or an SDK's tool runner when you need saved state, approvals or resuming. Being able to say what the framework does for you is what interviewers check.
""",
    exercise="Build the loop with two harmless tools: a calculator and a search over your week 2 index. Give it a question that needs both. Then make one tool raise an error and check that the model reads the message and recovers.",
    lab="agent-loop",
    widget="reliability",
    trap=("Reaching for a multi-agent framework first.",
          "Most job tasks are a fixed chain. Start with a workflow, measure where it fails, and add autonomy only at the step that needs it."),
    say="I start with a workflow, because I can test each step. I use an agent when the path can't be known in advance and errors are cheap to undo.",
    deeper="m10-agents/m10-agent-loop",
    resources=[
        R("Building effective agents", "https://www.anthropic.com/engineering/building-effective-agents", "article",
          "25 min. The article most interviewers have read. Learn its workflow patterns."),
        R("How We Build Effective Agents: Barry Zhang", "https://www.youtube.com/watch?v=D7_ipDqhtwk", "video",
          "15 min. When not to build an agent."),
        R("12-Factor Agents", "https://www.youtube.com/watch?v=8kMaTybvDUw", "video", "17 min. Agents as ordinary software."),
    ],
    quiz=[
        Q("Each step of an agent works 97% of the time, and any failure ruins the task. Roughly how often does a 25-step task succeed?",
          ["97%", "75%", "47%", "10%"], 2,
          "0.97 to the power 25 is about 0.47. This is why demos impress and long tasks fail."),
        Q("Invoices always go through: extract, validate, match to the order, post. What should you build?",
          ["A multi-agent system", "A fixed workflow with a model call at the extraction step", "An autonomous agent with ten tools",
           "A fine-tuned model that does everything"], 1,
          "The steps are known, so code should own them. You get tests, predictable cost and clear failures."),
    ],
))

LESSONS.append(L(
    "s4-tools", "Tool design and MCP", 30,
    idea="A tool is a user interface for a model. If a new colleague couldn't use it from the description alone, the model can't either.",
    content=r"""
When an agent misbehaves, look at its tools before its prompt.

- **Few and task-shaped.** Don't wrap all 40 REST endpoints. Offer `schedule_meeting`, not `list_users`, `get_calendar` and `create_event`.
- **Say when to use it, and when not to.** The description is part of the prompt. Name each parameter plainly: `customer_email`, not `id`.
- **Return little, and make it readable.** Send names rather than internal IDs, the 10 most relevant rows rather than 5,000, and say when results were cut.
- **Errors should teach.** `"Date must be YYYY-MM-DD, you sent 5 March"` gets fixed on the next turn. `"Error 500"` gets retried forever.
- **Make writes safe to repeat.** The model may call twice. Take an idempotency key.
- **Check permissions in code.** The tool acts with the *user's* rights, never the agent's own admin key.

**MCP (Model Context Protocol)** is a standard way to offer tools, data and prompts to any AI application. Without it, ten apps and ten systems need up to a hundred custom connectors. With it, each side implements the protocol once, so it is closer to twenty.

What MCP is *not*: a security layer. A server you install can feed your agent hostile text, and its tool descriptions go straight into the context. Treat third-party servers like third-party dependencies.

**Your advantage.** Companies have Java systems that need to be opened up to agents. A Spring Boot developer who can put a well-designed MCP server in front of an existing service, with real authorisation and audit logs, is solving a problem most Python-only candidates can't. The full course shows it with Spring AI.
""",
    exercise="Take one service you know well. Write three tool definitions for it: name, description, parameters, and one example error. Give them to someone who has never seen the service and ask when they would use each. Rewrite whatever confused them.",
    trap=("Exposing every endpoint as its own tool.",
          "The model wastes context choosing among near-duplicates and picks wrongly. Merge them into a few tools that each finish a job, then test with real tasks."),
    say="I design tools around jobs, not endpoints, return only what the next step needs, and write error messages the model can act on.",
    deeper="m13-spring-ai/m13-mcp-spring",
    resources=[
        R("Writing effective tools for agents", "https://www.anthropic.com/engineering/writing-tools-for-agents", "article",
          "25 min. Before and after examples with measurements."),
        R("MCP: introduction", "https://modelcontextprotocol.io/docs/getting-started/intro", "docs", "10 min, then build a server."),
        R("Building Agents with MCP, full workshop", "https://www.youtube.com/watch?v=kQmXtrmQ5Zg", "video",
          "1 h 44 min. Watch the first 45 minutes."),
    ],
    quiz=[
        Q("An agent keeps calling a search tool with the wrong date format and gets 'Bad Request'. Best fix?",
          ["Fine-tune the model", "Return an error that states the expected format and what was sent", "Raise the step limit",
           "Remove dates from the tool"], 1,
          "The error message is the only feedback the model gets. A useful one is corrected on the next turn."),
        Q("What problem does MCP solve?",
          ["It makes tools safe to use", "It gives one standard way to connect many AI apps to many systems", "It makes models faster",
           "It replaces REST APIs"], 1,
          "It standardises the connection. Safety, permissions and good tool design remain your job."),
    ],
))

LESSONS.append(L(
    "s4-memory", "Memory and long-running tasks", 25,
    idea="The context window is working memory. Anything that must survive belongs in a file or a database.",
    content=r"""
A long task fills the window with old tool results. Quality drops well before the limit, because the important lines are buried in noise. Four techniques, from cheap to costly:

1. **Trim.** Drop old raw tool output and keep a line saying what it showed.
2. **Compact.** Summarise the conversation when it gets long. Say what must be kept: decisions, open questions, IDs, constraints. A careless summary loses exactly the detail you need later.
3. **Write notes outside.** Let the agent keep a progress file or a task table, and read it back at the start of each session. This also makes the work easy to inspect.
4. **Split the work.** Give a sub-agent one narrow question and a clean window, and take back a short answer. It costs more tokens, so use it when the parts are truly independent, such as researching five suppliers.

**Memory across sessions** is a database with a policy. Decide what is worth keeping, who can see it, how it is corrected and when it expires. Store facts with a source and a date. "Prefers window seats, said on 3 March" can be updated; a blob of old chat can't.

**Surviving a crash.** A 40-minute task will be interrupted. Save state after every step, give each side effect an idempotency key, and resume from the last completed step. This is the outbox-and-retry thinking you already use in backend systems, and saying so in an interview scores well.

**Human approval** is part of state. When the agent wants to pay, send or delete, store a pending action and stop. A person approves it, and your code, not the model, performs exactly what was approved.
""",
    exercise="Give your agent a task that needs at least eight steps. Kill the process halfway, then make it resume without repeating a side effect. Write down what you had to store to make that work.",
    trap=("Saving every message to a vector database and calling it memory.",
          "Old, contradictory snippets come back at the wrong time. Store small facts with a date and a source, and update them instead of adding duplicates."),
    say="I keep state outside the model: a checkpoint after each step and an idempotency key on each side effect, so a crash resumes and never repeats.",
    deeper="m10-agents/m10-memory",
    resources=[
        R("Effective context engineering for AI agents", "https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents", "article",
          "20 min. The parts on compaction, notes and sub-agents."),
        R("How we built our multi-agent research system", "https://www.anthropic.com/engineering/multi-agent-research-system", "article",
          "25 min. Honest about the token cost."),
        R("LangGraph overview", "https://docs.langchain.com/oss/python/langgraph/overview", "docs",
          "Read about persistence and interrupts."),
    ],
    quiz=[
        Q("After 60 turns an agent forgets a rule given at the start. What is the best fix?",
          ["A bigger context window", "Keep rules in the system prompt and compact old tool results", "Repeat the task from the start",
           "Raise the temperature"], 1,
          "The rule is buried under stale output. Remove the noise and keep what matters in a fixed place."),
        Q("The process dies after the agent sent a payment but before it saved that fact. What prevents a second payment on resume?",
          ["A stronger prompt", "An idempotency key on the payment call", "A larger model", "Longer timeouts"], 1,
          "The agent will try again in good faith. Only the receiving system can recognise the repeat, and it needs the key to do so."),
    ],
))

LESSONS.append(L(
    "s4-agentevals", "Evaluating agents", 25,
    idea="Grade what the agent achieved, not the route it took. And measure how often it works, not whether it can.",
    content=r"""
An agent can reach the right result by a path you never thought of. If your test demands an exact list of tool calls, it punishes good solutions. So check the **outcome**: is the booking in the database, do the tests pass, was the refund the right amount?

**A test case for an agent has four parts:** a starting state (a fresh sandbox), a task, a grader that inspects the final state, and a limit on steps and money. Reset the sandbox for each trial, or one run leaks into the next.

**One success proves little.** Run each task several times and report two numbers:

- **pass@k**: the chance that at least one of k tries works. Right when a person picks the best attempt, as with code suggestions.
- **pass^k**: the chance that *all* k tries work. Right when customers rely on it every time.

At 75% per try, pass@3 is about 98% and pass^3 is about 42%. Same agent, two very different products. Ask which one your user experiences.

**Then read transcripts.** Look at failures *and* at suspicious successes. Did it pass by luck? Did it use a loophole in your grader? If every attempt at a task fails, the task or the grader is often broken.

**Watch the cost side too:** steps per task, tokens per *successful* task, and how often it asks a person. An agent that improves from 80% to 82% by tripling its steps is usually worse.

Path checks still have a use as guardrails: it must never call `delete_account`, and it must verify identity before any refund. Check those rules strictly and leave the rest free.
""",
    exercise="Write five tasks for your agent with a grader that checks the final state in code. Run each three times. Fill a table with pass@3, pass^3, average steps and cost. Put it in the README.",
    trap=("Checking that the agent called the tools in the expected order.",
          "The test breaks whenever the agent finds a better route. Grade the end state, and keep path rules only for things that must never happen."),
    say="Customers feel pass to the power k, so I run each task several times and report how often all runs succeed, next to cost per success.",
    deeper="m10-agents/m10-guardrails-when-not",
    resources=[
        R("Demystifying evals for AI agents", "https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents", "article",
          "30 min. pass@k, pass^k and grader design."),
        R("Inspect, by the UK AI Security Institute", "https://inspect.aisi.org.uk/", "docs", "A solid open source framework for agent evals."),
    ],
    quiz=[
        Q("An agent succeeds 90% of the time per try. A customer uses it 5 times this week. How likely is it that all 5 work?",
          ["90%", "About 77%", "About 59%", "About 50%"], 2,
          "0.9 to the power 5 is about 0.59. Per-try accuracy flatters the experience of anyone who uses it often."),
        Q("What should an agent's grader check first?",
          ["The exact order of tool calls", "The final state of the system", "The length of the answer", "The number of tokens"], 1,
          "Outcome first. The route matters only for rules that must never be broken."),
    ],
))
