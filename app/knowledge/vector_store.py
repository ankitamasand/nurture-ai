from langchain_chroma import Chroma
from langchain_ollama import OllamaEmbeddings

COLLECTION_NAME = "parenting_knowledge_v3"
PERSIST_DIRECTORY = "./data/chroma"


class NomicEmbeddings(OllamaEmbeddings):
    """nomic-embed-text was trained with task prefixes on queries and documents."""

    def embed_documents(self, texts: list[str]) -> list[list[float]]:
        return super().embed_documents([f"search_document: {text}" for text in texts])

    def embed_query(self, text: str) -> list[float]:
        return super().embed_query(f"search_query: {text}")


embeddings = NomicEmbeddings(model="nomic-embed-text")

vector_store = Chroma(
    collection_name=COLLECTION_NAME,
    persist_directory=PERSIST_DIRECTORY,
    embedding_function=embeddings,
)
