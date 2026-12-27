import re
import os
import voyageai
from langchain_chroma import Chroma
from langchain_ollama import OllamaEmbeddings
from dotenv import load_dotenv

load_dotenv()

embeddings = OllamaEmbeddings(model="nomic-embed-text")

vector_store = Chroma(
    collection_name="parenting_knowledge_v2",
    embedding_function=embeddings,
    persist_directory="./data/chroma",
)

STOP_WORDS = {
    "how",
    "can",
    "i",
    "my",
    "a",
    "an",
    "the",
    "is",
    "are",
    "to",
    "for",
    "of",
    "and",
    "or",
    "what",
    "when",
    "do",
    "does",
    "should",
    "during",
    "with",
    "help",
    "your",
    "you",
}

# max_retries enables Voyage's built-in exponential backoff on rate limits (off by default)
client = voyageai.Client(
    api_key=os.getenv("VOYAGE_API_KEY"),
    max_retries=6,
)


def rerank_documents(question, documents, top_k=3):
    # Voyage only accepts plain strings, so pull the text out of each document

    texts = [doc.page_content for doc in documents]
    response = client.rerank(query=question, documents=texts, model="rerank-2.5", top_k=top_k)

    return [(documents[result.index], result.relevance_score) for result in response.results]


# def tokenize(text:str) -> set[str]:
#   words = re.findall(r"\b[a-z0-9]+\b", text.lower())
#  [word for word in words if word not in STOP_WORDS]


def retrieve_parenting_context(question: str, k: int = 5, candidate_k: int = 20):
    """
    Two-stage retrieval:
    1. Vector search pulls a wide pool of candidates (fast, rough)
    2. Voyage reranker re-scores them and keeps the top k (slower, precise)

    Returns a list of (Document, relevance_score) pairs.
    Higher relevance_score (0-1) means more relevant.
    """
    retrieved_results = vector_store.similarity_search_with_score(query=question, k=candidate_k)

    documents = [doc for doc, distance in retrieved_results]

    if not documents:
        return []

    # rerank candidates using voyage
    reranked_documents = rerank_documents(question=question, documents=documents, top_k=k)

    return reranked_documents


if __name__ == "__main__":
    question = "How can I help my toddler during tantrums?"

    results = retrieve_parenting_context(question)

    for index, (document, score) in enumerate(results, start=1):
        print(f"\nResult {index}")
        print("Relevance score:", round(float(score), 4))
        print("Title:", document.metadata.get("title"))
        print("Section:", document.metadata.get("section"))
        print("Age group", document.metadata.get("age_group"))
        print("Content:", document.page_content)
