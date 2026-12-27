from langchain_core.documents import Document

parenting_documents = [
    Document(
        page_content="""
    Toddlers may have difficulty regulating strong emotions.
    When a child has a tantrum, a parent can try to remain calm,
    acknowledge the child's feelings, and use short, clear language.
    Once the child is calmer, the parent can explain the boundary.
    """,
        metadata={
            "topic": "tantrums",
            "age_group": "2-4",
            "source": "nurture_ai_sample_notes",
            "status": "prototype",
        },
    ),
    Document(
        page_content="""
    Consistent daily routines can help young children understand
    what to expect. Predictable sequences around waking, meals,
    playtime and bedtime may make transitions easier.
    Visual schedules and simple advance warnings can help children
    prepare for a change in activity.
    """,
        metadata={
            "topic": "routines",
            "age_group": "2-6",
            "source": "nurture_ai_sample_notes",
            "status": "prototype",
        },
    ),
    Document(
        page_content="""
    Play is an important way for young children to explore,
    communicate and practise new skills. Parents can encourage
    open-ended play using blocks, pretend play, drawing, puzzles
    and age-appropriate household objects.
    Following the child's interests can make shared play engaging.
    """,
        metadata={
            "topic": "play",
            "age_group": "2-6",
            "source": "nurture_ai_sample_notes",
            "status": "prototype",
        },
    ),
    Document(
        page_content="""
    When a child resists a transition, parents can give a simple
    warning before changing activities. Offering two acceptable
    choices can help the child participate, for example choosing
    which toy to put away first. Keep instructions short and
    expectations consistent.
    """,
        metadata={
            "topic": "transitions",
            "age_group": "2-6",
            "source": "nurture_ai_sample_notes",
            "status": "prototype",
        },
    ),
]
