import re
from urllib.parse import urlparse

import requests
from bs4 import BeautifulSoup


ALLOWED_DOMAINS = {
    "cdc.gov",
    "www.cdc.gov",
    "unicef.org",
    "www.unicef.org",
    "healthychildren.org",
    "www.healthychildren.org",
    "www.nhs.uk",
}

# Tried in order; the first match is treated as the page's main content.
CONTENT_SELECTORS = [
    "main",
    "article",
    "#read_content",  # healthychildren.org (AAP): SharePoint page with no <main>/<article>
]

# Sections that are mostly links, not parenting knowledge
SKIP_HEADINGS = (
    "resources",
    "for more information",
    "more information",
    "additional information",
    "acknowledgments",
    "acknowledgements",
)


def validate_url(url: str):
    parsed = urlparse(url)

    if parsed.scheme != "https":
        raise ValueError("Only HTTPS URLS are allowed")
    if parsed.hostname not in ALLOWED_DOMAINS:
        raise ValueError(f"Domain not allowed: {parsed.hostname}")


def load_web_page(source: dict) -> dict:
    url = source["url"]

    validate_url(url)

    response = requests.get(url, headers={"User-Agent": "NurtureAI-ResearchBot/0.1"}, timeout=20)
    response.raise_for_status()
    response.encoding = response.apparent_encoding
    validate_url(response.url)

    content_type = response.headers.get("Content-Type", "")

    if "text/html" not in content_type:
        raise ValueError("Expected an HTML page")

    soup = BeautifulSoup(response.text, "html.parser")

    # Remove elements that aren't useful for knowledge retrieval.
    # Don't remove <form>: ASP.NET sites wrap the entire page in one.
    for element in soup(["script", "style", "nav", "header", "footer", "aside", "noscript"]):
        element.decompose()

    # cdc.gov puts "last updated", reviewer names and translation credits in a sources
    # block at the end of the page; it's page metadata, not parenting knowledge
    for element in soup.select(".page-content-sources"):
        element.decompose()

    # Find the main content area using the first selector that matches
    content = None
    for selector in CONTENT_SELECTORS:
        content = soup.select_one(selector)
        if content:
            break
    content = content or soup.body or soup

    title_tag = content.find("h1") or soup.find("title")

    page_title = title_tag.get_text(" ", strip=True) if title_tag else source["title"]

    sections = []
    current_heading = page_title
    current_paragraphs = []

    def save_section():
        heading = current_heading.strip().lower().rstrip(":")
        if current_paragraphs and not heading.startswith(SKIP_HEADINGS):
            sections.append(
                {"heading": current_heading, "content": "\n\n".join(current_paragraphs)}
            )

    for element in content.find_all(["h2", "h3", "h4", "p", "li"]):
        # A <p> or <li> inside a <li> is already part of the outer <li>'s text.
        # Reading it again stores the passage twice, which fills the top-k with repeats
        # and can create identical chunks that share an ID.
        if element.name in ("p", "li") and element.find_parent("li"):
            continue

        # HealthyChildren pages contain zero-width spaces inside words ("go\u200btten"),
        # which split tokens for the embedder and look odd in quotes
        text = element.get_text(" ", strip=True).replace("\u200b", "").strip()
        if not text:
            continue

        if element.name in ["h2", "h3", "h4"]:
            save_section()
            current_heading = text
            current_paragraphs = []
        else:
            current_paragraphs.append(text)

    save_section()

    if not sections:
        raise ValueError(
            f"No content extracted from {url}. "
            "The page structure probably needs a custom selector in CONTENT_SELECTORS."
        )

    return {
        "source_id": source["id"],
        "title": page_title,
        "url": response.url,
        "publisher": source["publisher"],
        "topics": source["topics"],
        "age_group": source["age_group"],
        "sections": sections,
        "content": "\n\n".join(
            f"## {section['heading']}\n{section['content']}" for section in sections
        ),
    }
