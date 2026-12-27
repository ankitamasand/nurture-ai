# Load the sample documents
# Convert each document into an embedding using `nomic-embed-text`
# Store the vectors and metadata in chromadb
# Persist the database locally


from langchain_core.documents import Document
from langchain_chroma import Chroma
from langchain_ollama import OllamaEmbeddings

from app.knowledge.chunker import split_into_chunks
from app.knowledge.source_registry import SOURCES
from app.knowledge.web_loader import load_web_page


COLLECTION_NAME = "parenting_knowledge_v2"
PERSIST_DIRECTORY = "./data/chroma"

embeddings = OllamaEmbeddings(model="nomic-embed-text")

vector_store = Chroma(
    collection_name=COLLECTION_NAME,
    persist_directory=PERSIST_DIRECTORY,
    embedding_function=embeddings,
)


def ingest_source(source: dict) -> int:
    print(f"\nIngesting: {source['title']}")

    # 1. Fetch webpage
    document = load_web_page(source)

    # 2. Split into chunks
    chunks = split_into_chunks(
        document,
        chunk_size=500,
        overlap=80,
    )

    if not chunks:
        raise ValueError("No chunks were extracted")

    # 3. Convert chunks into LangChain Documents
    documents = []
    chunk_ids = []

    for chunk in chunks:
        metadata = {
            "source_id": chunk["source_id"],
            "title": chunk["title"],
            "publisher": chunk["publisher"],
            "url": chunk["url"],
            "topics": ",".join(chunk["topics"]),
            "age_group": chunk["age_group"],
            "chunk_index": chunk["chunk_index"],
            "review_status": chunk["review_status"],
            "section": chunk["section"],
        }

        documents.append(
            Document(
                page_content=chunk["content"],
                metadata=metadata,
            )
        )

        chunk_ids.append(chunk["id"])

    # 4. Upsert using deterministic IDs
    vector_store.add_documents(
        documents=documents,
        ids=chunk_ids,
    )

    # 5. Remove stale chunks belonging to this source.
    # Add first so a failed ingestion doesn't erase old content.
    existing = vector_store.get(
        where={"source_id": source["id"]},
        include=["metadatas"],
    )

    existing_ids = set(existing["ids"])
    current_ids = set(chunk_ids)

    stale_ids = list(existing_ids - current_ids)

    if stale_ids:
        vector_store.delete(ids=stale_ids)

    print(f"Stored {len(documents)} chunks")
    print(f"Removed {len(stale_ids)} stale chunks")

    return len(documents)


def remove_orphaned_sources():
    """Delete chunks whose source_id is no longer in the registry."""
    registry_ids = {source["id"] for source in SOURCES}
    stored = vector_store.get(include=["metadatas"])

    orphan_ids = [
        chunk_id
        for chunk_id, metadata in zip(stored["ids"], stored["metadatas"])
        if metadata.get("source_id") not in registry_ids
    ]

    if orphan_ids:
        vector_store.delete(ids=orphan_ids)

    print(f"Removed {len(orphan_ids)} chunks from sources no longer in the registry")


def ingest_all_sources():
    total_chunks = 0
    failed = []

    for source in SOURCES:
        try:
            total_chunks += ingest_source(source)
        except Exception as error:
            failed.append(source["id"])
            print(f"Failed to ingest {source['id']}: {error}")

    # Safe even when some sources failed: they're still in the registry, so they keep their chunks
    remove_orphaned_sources()

    print("\nIngestion completed")
    print(f"Sources succeeded: {len(SOURCES) - len(failed)}/{len(SOURCES)}")
    print(f"Total chunks processed: {total_chunks}")

    if failed:
        print(f"⚠️  FAILED: {', '.join(failed)}")


if __name__ == "__main__":
    ingest_all_sources()
