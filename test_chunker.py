from app.knowledge.source_registry import SOURCES
from app.knowledge.web_loader import load_web_page
from app.knowledge.chunker import split_into_chunks


source = SOURCES[0]

document = load_web_page(source)

chunks = split_into_chunks(
    document,
    chunk_size=500,
    overlap=80,
)

print(f"\nTotal chunks: {len(chunks)}")

for chunk in chunks[:3]:
    print("\n" + "=" * 60)
    print("ID:", chunk["id"][:12])
    print("TOPICS:", chunk["topics"])
    print("AGE:", chunk["age_group"])
    print("CONTENT:")
    print(chunk["content"])
