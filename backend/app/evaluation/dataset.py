"""Built-in benchmark dataset for RAG chatbot evaluation."""

BENCHMARK_DATASET_NAME = "RAG Chatbot Evaluation Benchmark Dataset"

BENCHMARK_DATASET = [
    {
        "question": "What is Retrieval-Augmented Generation (RAG)?",
        "reference_answer": "RAG is a technique that retrieves relevant information from external sources and provides it to a language model as context before generating an answer.",
    },
    {
        "question": "Why is RAG useful for AI applications?",
        "reference_answer": "RAG allows AI applications to use external or private knowledge that may not be available in the model's training data and can help reduce hallucinations.",
    },
    {
        "question": "What are the main steps in a RAG pipeline?",
        "reference_answer": "The main steps are document ingestion, text splitting, embedding generation, storing embeddings, retrieving relevant chunks, and generating an answer using the retrieved context.",
    },
    {
        "question": "What is a vector embedding?",
        "reference_answer": "A vector embedding is a numerical representation of text that captures its semantic meaning, allowing similar pieces of information to be compared mathematically.",
    },
    {
        "question": "Why are documents split into chunks in a RAG system?",
        "reference_answer": "Documents are split into smaller chunks so the retriever can find and provide focused, relevant information to the language model instead of retrieving an entire document.",
    },
    {
        "question": "What is a vector database?",
        "reference_answer": "A vector database stores vector embeddings and enables efficient similarity searches to retrieve information that is semantically related to a query.",
    },
    {
        "question": "What is semantic search?",
        "reference_answer": "Semantic search finds information based on the meaning of a query rather than relying only on exact keyword matches.",
    },
    {
        "question": "What is the difference between keyword search and vector search?",
        "reference_answer": "Keyword search primarily matches words or terms, while vector search compares embeddings to find content with similar semantic meaning.",
    },
    {
        "question": "What is hybrid search in RAG?",
        "reference_answer": "Hybrid search combines keyword-based retrieval, such as BM25, with vector similarity search to improve retrieval quality.",
    },
    {
        "question": "What does top-K mean in a retrieval system?",
        "reference_answer": "Top-K is the number of highest-ranked documents or chunks returned by the retriever for a given query.",
    },
    {
        "question": "What is faithfulness in RAG evaluation?",
        "reference_answer": "Faithfulness measures whether the generated answer is supported by the information contained in the retrieved context.",
    },
    {
        "question": "What is answer correctness in RAG evaluation?",
        "reference_answer": "Answer correctness measures whether the chatbot's response accurately answers the user's question compared with the expected answer or available evidence.",
    },
    {
        "question": "What is context precision?",
        "reference_answer": "Context precision measures how much of the retrieved context is relevant to answering the user's question.",
    },
    {
        "question": "What is context recall?",
        "reference_answer": "Context recall measures whether the retrieval system successfully retrieved the information needed to answer the question.",
    },
    {
        "question": "What is PostgreSQL pgvector?",
        "reference_answer": "pgvector is an open-source PostgreSQL extension that stores vector embeddings alongside relational data and supports approximate nearest-neighbor cosine, L2, and inner-product search using HNSW or IVFFlat indexes.",
    },
]
