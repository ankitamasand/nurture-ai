from app.knowledge.ingest import vector_store

results = vector_store.similarity_search_with_score(
    "How can I help my toddler manage tantrums?",
    k=5,
)

for document, score in results:
    print("\n" + "=" * 60)

    print("SCORE:", score)
    print("SOURCE:", document.metadata["publisher"])
    print("TITLE:", document.metadata["title"])
    print("TOPICS:", document.metadata["topics"])
    print("AGE:", document.metadata["age_group"])

    print("\nCONTENT:")
    print(document.page_content)
