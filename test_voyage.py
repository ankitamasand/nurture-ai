from langchain_core.documents import Document

from app.knowledge.retriever import rerank_documents

# rerank_documents expects LangChain Documents (it reads .page_content and returns them)
results = rerank_documents(
    question="How can I help my toddler during tantrums?",
    documents=[
        Document(
            page_content="Teach your child acceptable ways to show that they are upset.",
            metadata={"title": "Test A", "section": "Emotions"},
        ),
        Document(
            page_content="Encourage your toddler to learn simple songs.",
            metadata={"title": "Test B", "section": "Play"},
        ),
        Document(
            page_content="Follow up when saying no with what your child should do instead.",
            metadata={"title": "Test C", "section": "Behaviour"},
        ),
    ],
    top_k=3,
)

for rank, (doc, score) in enumerate(results, start=1):
    print(f"\nRank: {rank}")
    print(f"Score: {score}")
    print(f"Title: {doc.metadata.get('title')}")
    print(f"Section: {doc.metadata.get('section')}")
    print()
