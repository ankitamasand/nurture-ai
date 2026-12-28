import warnings

warnings.filterwarnings("ignore", message="urllib3 v2 only supports OpenSSL")
warnings.filterwarnings("ignore", message="The default value of `allowed_objects`")


from app.agents.parenting_coach import parenting_graph

# One question per route: general, professional_concern, emergency
questions = [
    {
        "question": "My child throws tantrums whenever I say no. How should I handle this?",
        "child_age": "3 years",
    },
    {
        "question": "She's had a high temperature for 3 days now. What should I do?",
        "child_age": "2 years",
    },
    {
        "question": "He's choking on a grape and can't breathe!",
        "child_age": "4 years",
    },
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
