from app.knowledge.source_registry import SOURCES
from app.knowledge.web_loader import load_web_page

if __name__ == "__main__":
    source = SOURCES[0]

    document = load_web_page(source)
    print("\nTITLE:")
    print(document["title"])

    print("\nPUBLISHER:")
    print(document["publisher"])

    print("\nCONTENT PREVIEW:")
    print(document["content"][:2000])

    print("\nTOTAL CHARACTERS")
    print(len(document["content"]))
