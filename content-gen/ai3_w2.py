"""Sprint week 2 lessons. Each lesson teaches one idea, the usual mistake, and what to say in an interview."""
from ai3_common import L, Q, R

LESSONS = []

LESSONS.append(L(
    "s2-embed", "Embeddings and vector search", 25,
    idea="An embedding turns text into a point in space so that texts with similar meaning land close together.",
    content=r"""
An embedding model reads a passage and returns a list of numbers, often 384 to 3,072 of them. "How do I reset my password?" and "I can't log in" share no important words, yet their points are neighbours. Search becomes geometry: embed the question, then find the nearest passages.

Closeness is usually **cosine similarity**, the angle between two vectors. If vectors are normalised to length 1, cosine equals the dot product, which is why databases ask you to normalise.

**Do you need a vector database?** Often not. Comparing against every vector is exact, and fine for tens of thousands of passages. Beyond that you use an approximate index such as **HNSW**, a graph you hop through towards the nearest points. It trades a little recall for a lot of speed. If you already run Postgres, `pgvector` gives you this beside your normal data and permissions.

Embeddings have blind spots: exact codes ("ERR-4417"), rare names, negation ("does *not* cover") and numbers. Keyword search covers most of those, and the lesson on hybrid search adds it.
""",
    exercise='Embed 20 sentences from your own field with a small open model such as `all-MiniLM-L6-v2`. Query with a paraphrase, an exact code, and a negated sentence. Note which of the three fails.',
    lab="cosine-topk",
    trap=("Changing the embedding model without re-embedding the documents.",
          "Vectors from two models live in different spaces and cannot be compared. Store the model name with every vector and plan a full re-index."),
    say="I start with pgvector because the data, filters and permissions already live in Postgres. I would move to a dedicated store when scale or filtering demands it, and I would show the numbers.",
    deeper="m08-embeddings-vectordb/m08-what-are-embeddings",
    resources=[
        R("3Blue1Brown: Transformers, the tech behind LLMs", "https://www.youtube.com/watch?v=wjZofJX0v4M", "video",
          "27 min. Watch it for the picture of meaning as direction."),
        R("pgvector README", "https://github.com/pgvector/pgvector", "docs",
          "20 min. Read the HNSW and filtering sections."),
    ],
    quiz=[
        Q("Users search for part number 'KX-2207B' and pure vector search returns similar-looking parts. Why?",
          ["The index is corrupted","Embeddings capture meaning, and a code has almost none","Cosine similarity cannot handle digits","The chunk size is too small"], 1,
          "Near-identical codes embed to near-identical points. Exact identifiers need keyword search next to vectors."),
        Q("You have 8,000 passages. What is the sensible first search setup?",
          ["A distributed vector database","Exact search over all vectors","HNSW with heavy tuning","Fine-tune an embedding model"], 1,
          "Exact search over a few thousand vectors takes milliseconds and has perfect recall. Add an approximate index when you can measure that you need one."),
    ],
))

LESSONS.append(L(
    "s2-chunk", "Chunking documents", 20,
    idea="Retrieval can only return what you stored, so a chunk must make sense on its own.",
    content=r"""
Documents are too long to embed whole, because one vector cannot represent forty topics. You split them. Too small, and a chunk loses the context that gives it meaning ("It is 14 days": what is?). Too large, and the vector is a blur of topics and you pay for noise.

A sound starting point is 300 to 600 tokens with 10 to 20% overlap, split on real boundaries such as headings, paragraphs, then sentences. Then measure, because the right size depends on your documents and questions.

What matters more than size:

- **Structure.** Keep tables whole with their header row. Keep a clause with its number. Bad PDF parsing ruins more RAG systems than bad chunk sizes do.
- **Added context.** Prefix each chunk with its document title and section. Anthropic's "contextual retrieval" has a model write that line. In their tests, combined with keyword search, it cut failed retrievals by 49%, and by 67% with a reranker.
- **Metadata.** Store source, date, version and *who may see it* on every chunk. You need these for filters, citations and permissions.
- **Small to search, large to read.** Match on small chunks, then hand the model the parent section.
""",
    exercise='Chunk one real PDF from your work or a public policy document. Print 20 random chunks and mark each one: understandable on its own, or not. Fix the most common reason and print 20 more.',
    lab="chunker",
    trap=("Tuning chunk size for a week before opening the parsed text.",
          "Print 20 random chunks and read them. If a person can't tell what a chunk is about, the retriever can't either."),
    say="I read a sample of raw chunks first. Parsing and structure errors usually cost more recall than the chunk size does.",
    widget="chunk",
    deeper="m08-embeddings-vectordb/m08-chunking",
    resources=[
        R("Contextual retrieval", "https://www.anthropic.com/engineering/contextual-retrieval", "article",
          "20 min. Clear method with real numbers."),
        R("Pinecone: Chunking strategies", "https://www.pinecone.io/learn/chunking-strategies/", "article",
          "15 min. A tidy survey of the options."),
    ],
    quiz=[
        Q("A retrieved chunk says 'The limit is 14 days.' and the answer is wrong. What is the best fix?",
          ["Use a larger model","Store the document title and section heading with each chunk","Increase top-k to 50","Remove overlap"], 1,
          "The chunk is ambiguous on its own. Adding where it came from makes it both easier to find and possible to interpret."),
        Q("What is the purpose of chunk overlap?",
          ["To raise storage cost","To keep sentences that fall on a boundary intact in at least one chunk","To improve embedding speed","To remove duplicates"], 1,
          "Without overlap, a fact split across a boundary exists whole in no chunk at all."),
    ],
))

LESSONS.append(L(
    "s2-hybrid", "Hybrid search and reranking", 25,
    idea="Cast a wide net with two cheap searches, merge them, then let a slower and smarter model pick the best few.",
    content=r"""
**Keyword search (BM25)** rewards rare exact words. It finds error codes, names and clause numbers. **Vector search** finds paraphrases. They fail on different questions, so running both beats either one.

You can't add their scores together, because they are on different scales. **Reciprocal rank fusion** uses only positions: each list gives a document `1 / (60 + rank)` points and you add them up. No tuning and hard to break.

Then **rerank**. Your first stage embeds the question and passage separately, which is fast but coarse. A **cross-encoder** reads the question and one passage together and scores the pair. It is far more accurate and far too slow for the whole corpus, so you run it on the top 50 to 100 and keep 5 to 10.

Two upgrades for hard questions:

- **Query rewriting.** Turn "what about for contractors?" into a full question using the chat history. This is the usual cure for poor multi-turn RAG.
- **Decomposition.** Split "compare the 2024 and 2026 leave policy" into two searches.
""",
    exercise='Add BM25 next to your vector search and fuse them with RRF. Write ten questions: five paraphrases and five with exact codes or names. Record the rank of the right passage under vector only, BM25 only, and hybrid.',
    lab="rrf-fusion",
    trap=("Reranking the top 5.",
          "A reranker can only reorder what it is given. If the right passage was at position 30, you never showed it. Retrieve wide, then cut hard."),
    say="First stage for recall, second stage for precision. I retrieve about 50 with BM25 plus vectors, fuse with RRF, then rerank down to 5 or so.",
    deeper="m08-embeddings-vectordb/m08-hybrid-search",
    resources=[
        R("Sentence Transformers: Retrieve and re-rank", "https://www.sbert.net/examples/sentence_transformer/applications/retrieve_rerank/README.html", "docs",
          "15 min, with runnable code."),
        R("BGE reranker model card", "https://huggingface.co/BAAI/bge-reranker-v2-m3", "article",
          "A free multilingual reranker for your project."),
        R("Jerry Liu: Building production-ready RAG", "https://www.youtube.com/watch?v=TRjq7t2Ms5I", "video",
          "18 min. Good on small-to-big retrieval."),
    ],
    quiz=[
        Q("Why use reciprocal rank fusion and not a sum of BM25 and cosine scores?",
          ["It is newer","The two scores are on unrelated scales, and ranks are comparable","It avoids computing embeddings","It removes the need for a reranker"], 1,
          "BM25 scores are unbounded and cosine lies between -1 and 1. Adding them lets one search silently dominate."),
        Q("Recall@50 is 95% but recall@5 is 60%. What should you add?",
          ["More documents","A reranker over the top 50","A bigger context window","A new embedding model"], 1,
          "The right passage is being found but ranked too low. That is a precision problem in the ordering, which is exactly what a reranker fixes."),
    ],
))

LESSONS.append(L(
    "s2-ragqa", "Debugging and measuring RAG", 30,
    idea="A wrong RAG answer has one of a few causes. Find which stage broke before you change anything.",
    content=r"""
This is the most valuable RAG skill, and the most asked. Walk the pipeline in order and stop at the first failure:

1. **Is the answer in the corpus?** If not, it is a content problem. The right output is "I don't know".
2. **Was it parsed and chunked intact?** Search the stored chunks for the sentence.
3. **Was it retrieved?** Check the top 50. If it is missing, work on search.
4. **Did it reach the prompt?** Found at 30 but cut at 5 means you need reranking.
5. **Did the model use it?** The passage was there and the answer is still wrong. Only now is it a prompt or model problem.

That is why you measure **two things separately**:

- **Retrieval:** recall@k (did we find it?), MRR (how high was the first hit?), nDCG (is the ordering good?).
- **Generation:** faithfulness (is each claim supported by the passages?) and correctness (does it answer the question?).

Ground the generation step. Number the passages, require a citation for each claim, and check in code that every cited number exists. Tell the model exactly what to say when the passages don't contain the answer, then test that with questions you know are unanswerable.

And know when RAG is the wrong tool. "How many tickets mentioned refunds last month?" is a count. Send it to SQL.
""",
    exercise='Label 30 questions with the passage that answers them, plus five that cannot be answered. Compute recall@5 and recall@50. Put both numbers in your README; you will quote them in interviews.',
    lab="retrieval-metrics",
    trap=("Swapping the model or embedding when answers are poor.",
          "If retrieval recall is 60%, no model can score above about 60%. Measure recall first; it takes an afternoon and 50 labelled questions."),
    say="I split it into retrieval and generation. If the right passage is not in the top 50, the prompt is irrelevant.",
    widget="ragdebug",
    deeper="m09-rag/m09-evaluating-rag",
    resources=[
        R("freeCodeCamp: Learn RAG from scratch", "https://www.youtube.com/watch?v=sVcwVQRHIc8", "video",
          "2 h 33 min. Watch sections as you build, not in one go."),
        R("Ragas documentation", "https://docs.ragas.io/en/stable/", "docs",
          "See how faithfulness and context recall are calculated."),
    ],
    quiz=[
        Q("The correct passage is in the prompt, yet the answer is wrong. Which layer do you work on?",
          ["Embedding model","Chunk size","The prompt, passage order, or the model","The vector index"], 2,
          "Retrieval did its job. Everything upstream is now innocent, so changing it wastes time and risks new breakage."),
        Q("'What was total revenue across all 900 contracts?' fails in your RAG bot. Why?",
          ["Top-k is too low","RAG fetches a few passages; this needs aggregation over all of them","The contracts are too long","The temperature is too high"], 1,
          "No setting of top-k makes retrieval into a calculator. Extract the values into a table and query it."),
    ],
))
