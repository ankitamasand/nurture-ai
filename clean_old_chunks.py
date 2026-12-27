# one-off cleanup for the old chunks

from app.knowledge.ingest import vector_store

old = vector_store.get(where={"source_id": "cdc_parenting_2_4"})
print(f"Deleting {len(old['ids'])} chunks")
vector_store.delete(ids=old["ids"])
