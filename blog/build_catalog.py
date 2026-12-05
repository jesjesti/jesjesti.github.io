#!/usr/bin/env python3
"""Build the static blog catalog from each article's embedded JSON-LD metadata."""

import json
import re
from datetime import date
from html.parser import HTMLParser
from pathlib import Path


BLOG_DIR = Path(__file__).resolve().parent
ROOT_DIR = BLOG_DIR.parent
POSTS_DIR = BLOG_DIR / "posts"
CATALOG_PATH = BLOG_DIR / "posts.json"
SCRIPT_CATALOG_PATH = BLOG_DIR / "posts.js"
SITEMAP_PATH = ROOT_DIR / "sitemap.xml"
SITE_URL = "https://jesjesti.github.io"


class MetadataParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.capture = False
        self.parts = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if (
            tag == "script"
            and attrs.get("type") == "application/ld+json"
            and attrs.get("id") == "blog-metadata"
        ):
            self.capture = True

    def handle_endtag(self, tag):
        if tag == "script" and self.capture:
            self.capture = False

    def handle_data(self, data):
        if self.capture:
            self.parts.append(data)


def read_metadata(article_path):
    parser = MetadataParser()
    parser.feed(article_path.read_text(encoding="utf-8"))
    if not parser.parts:
        raise ValueError(f"{article_path.name}: missing #blog-metadata JSON-LD")

    try:
        metadata = json.loads("".join(parser.parts))
    except json.JSONDecodeError as error:
        raise ValueError(f"{article_path.name}: invalid metadata JSON: {error}") from error

    required = ("headline", "description", "datePublished", "author", "keywords")
    missing = [key for key in required if not metadata.get(key)]
    if missing:
        raise ValueError(
            f"{article_path.name}: missing required metadata: {', '.join(missing)}"
        )
    if not isinstance(metadata["author"], dict) or not metadata["author"].get("name"):
        raise ValueError(f"{article_path.name}: author.name is required")
    if not isinstance(metadata["keywords"], list) or not all(
        isinstance(tag, str) and tag.strip() for tag in metadata["keywords"]
    ):
        raise ValueError(f"{article_path.name}: keywords must be a list of strings")

    try:
        date.fromisoformat(metadata["datePublished"])
        if metadata.get("dateModified"):
            date.fromisoformat(metadata["dateModified"])
    except ValueError as error:
        raise ValueError(f"{article_path.name}: dates must use YYYY-MM-DD format") from error

    slug = article_path.parent.name
    if not re.fullmatch(r"[a-z0-9]+(?:[-_][a-z0-9]+)*", slug):
        raise ValueError(
            f"{article_path.parent.name}: folder name must be a lowercase URL slug"
        )

    metadata["slug"] = slug
    metadata["published"] = metadata.get("published", True)
    if not isinstance(metadata["published"], bool):
        raise ValueError(f"{article_path.name}: published must be true or false")
    if "featured" in metadata and not isinstance(metadata["featured"], bool):
        raise ValueError(f"{article_path.name}: featured must be true or false")
    if "readingTime" in metadata and (
        not isinstance(metadata["readingTime"], int) or metadata["readingTime"] <= 0
    ):
        raise ValueError(f"{article_path.name}: readingTime must be a positive integer")
    if metadata["published"]:
        metadata["url"] = f"posts/{slug}/index.html"
        if metadata.get("image"):
            if not isinstance(metadata["image"], str):
                raise ValueError(f"{article_path.parent.name}: image must be a relative path")
            image_path = Path(metadata["image"])
            if image_path.name != metadata["image"]:
                raise ValueError(
                    f"{article_path.parent.name}: cover image must be in the post folder root"
                )
            article_directory = article_path.parent.resolve()
            resolved_image = (article_directory / image_path).resolve()
            try:
                resolved_image.relative_to(article_directory)
            except ValueError as error:
                raise ValueError(
                    f"{article_path.parent.name}: cover image must stay inside its post folder"
                ) from error
            if not resolved_image.is_file():
                raise ValueError(
                    f"{article_path.parent.name}: cover image does not exist: {image_path}"
                )
            metadata["image"] = f"posts/{slug}/{image_path.name}"
    return metadata


def write_sitemap(posts):
    """Write an XML sitemap for the portfolio, blog index, and published posts."""
    entries = [
        (f"{SITE_URL}/", date.today().isoformat(), "1.0"),
        (
            f"{SITE_URL}/blog/",
            max((p.get("dateModified") or p["datePublished"] for p in posts), default=date.today().isoformat()),
            "0.8",
        ),
    ]
    for post in posts:
        lastmod = post.get("dateModified") or post["datePublished"]
        entries.append((f"{SITE_URL}/blog/posts/{post['slug']}/", lastmod, "0.7"))

    lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ]
    for loc, lastmod, priority in entries:
        lines.extend(
            [
                "  <url>",
                f"    <loc>{loc}</loc>",
                f"    <lastmod>{lastmod}</lastmod>",
                f"    <priority>{priority}</priority>",
                "  </url>",
            ]
        )
    lines.append("</urlset>")
    SITEMAP_PATH.write_text("\n".join(lines) + "\n", encoding="utf-8")


def main():
    articles = sorted(
        (
            directory / "index.html"
            for directory in POSTS_DIR.iterdir()
            if directory.is_dir()
            and not directory.name.startswith("_")
            and (directory / "index.html").is_file()
        ),
        key=lambda path: path.parent.name,
    )
    posts = [read_metadata(path) for path in articles]
    slugs = [post["slug"] for post in posts if post["published"]]
    if len(slugs) != len(set(slugs)):
        raise ValueError("Article slugs must be unique")

    posts = [post for post in posts if post["published"]]
    posts.sort(key=lambda post: (post["datePublished"], post["headline"]), reverse=True)

    catalog = {"posts": posts}
    serialized_catalog = json.dumps(catalog, ensure_ascii=False, indent=2)
    CATALOG_PATH.write_text(serialized_catalog + "\n", encoding="utf-8")
    SCRIPT_CATALOG_PATH.write_text(
        f"window.BLOG_CATALOG = {serialized_catalog};\n",
        encoding="utf-8",
    )
    write_sitemap(posts)
    print(f"Built {CATALOG_PATH.name} and {SITEMAP_PATH.name} with {len(posts)} published article(s).")


if __name__ == "__main__":
    main()
