import warnings

warnings.filterwarnings("ignore", message="urllib3 v2 only supports OpenSSL")
warnings.filterwarnings("ignore", message="The default value of `allowed_objects`")


from app.agents.parenting_coach import parenting_graph
from app.knowledge.retriever import retrieve_parenting_context

questions = [
    {
        "question": "My child throws tantrums whenever I say no. How should I handle this?",
        "child_age": "3 years",
    },
    # {
    #   "question": "My child has a speech delay. What should I do?",
    #   "child_age": "3 years"
    # }
]

for item in questions:
    result = parenting_graph.invoke(
        {**item, "category": "", "context": "", "answer": "", "sources": []}
    )
    print("\nQuestion:", item["question"])
    print("\nAnswer:", result["answer"])
    print("\n" + "=" * 60)

    print("\nSOURCES Used: \n")

    for source in result.get("sources", []):
        print("\n" + "=" * 50)
        print("SOURCE ID:", source["id"])
        print("TITLE", source["title"])
        print("PUBLISHER", source["publisher"])
        print("AGE GROUP", source["age_group"])
        print("URL", source["url"])
        print("EXCERPT", source["excerpt"][:300])
