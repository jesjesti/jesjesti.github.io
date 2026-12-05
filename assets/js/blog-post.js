(function () {
  "use strict";

  const AI_USAGE_POLICY_TEXT =
    "Every article starts from my own ideas, engineering questions, and concepts I want to explore and document. I use AI tools as a writing and editorial partner to structure, draft, and refine much of the written content, as well as to generate cover thumbnails and illustrations. While the core perspective and intent are mine, AI-assisted text and visuals may contain inaccuracies—please verify critical technical or business details independently.";
  const DISCLAIMER_TEXT =
    "The views expressed are my own and do not represent any employer or other organization. Content is shared for informational purposes, not professional or legal advice; some material may be AI-assisted and may contain errors. No harm or disparagement toward any person or organization is intended.";

  const metadataElement = document.getElementById("blog-metadata");
  const articleElement = document.getElementById("blog-article-content");
  const headerElement = document.getElementById("blog-post-header");
  const tableOfContents = document.getElementById("blog-table-of-contents");
  const relatedList = document.getElementById("blog-related-list");

  function showError(element, message) {
    const error = document.createElement("p");
    error.className = "blog-related-empty";
    error.setAttribute("role", "status");
    error.textContent = message;
    element.replaceChildren(error);
  }

  function formatDate(dateString) {
    return new Intl.DateTimeFormat(undefined, {
      year: "numeric",
      month: "long",
      day: "numeric",
      timeZone: "UTC",
    }).format(new Date(`${dateString}T00:00:00Z`));
  }

  function displayHeadline(headline) {
    const markdownLink = headline.match(/^\[([^\]]+)\]\([^)]+\)$/);
    return markdownLink ? markdownLink[1] : headline;
  }

  function createLink(text, href, className) {
    const link = document.createElement("a");
    link.href = href;
    link.textContent = text;
    if (className) link.className = className;
    return link;
  }

  function createMetaItem(iconName, text) {
    const item = document.createElement("span");
    item.className = "blog-meta-item";
    const icon = document.createElement("i");
    icon.className = `bi ${iconName}`;
    icon.setAttribute("aria-hidden", "true");
    const value = document.createElement("span");
    value.textContent = text;
    item.append(icon, value);
    return item;
  }

  function renderMetadata(metadata) {
    const headline = displayHeadline(metadata.headline);
    document.title = `${headline} | Jestin T Wilson`;
    document
      .querySelector('meta[name="description"]')
      .setAttribute("content", metadata.description);
    document.querySelector(
      '.blog-breadcrumbs [aria-current="page"]'
    ).textContent = metadata.headline;

    const image = metadata.image
      ? Object.assign(document.createElement("img"), {
          className: "blog-post-cover",
          src: metadata.image,
          alt: metadata.imageAlt || "",
        })
      : null;

    const eyebrow = document.createElement("span");
    eyebrow.className = "blog-post-eyebrow";
    eyebrow.textContent = metadata.section || "Engineering article";

    const title = document.createElement("h1");
    title.textContent = headline;

    const summary = document.createElement("p");
    summary.className = "blog-post-summary";
    summary.textContent = metadata.description;

    const meta = document.createElement("div");
    meta.className = "blog-post-meta";
    meta.append(
      createMetaItem(
        "bi-calendar3",
        `Published ${formatDate(metadata.datePublished)}`
      )
    );

    if (metadata.dateModified && metadata.dateModified !== metadata.datePublished) {
      meta.append(
        createMetaItem(
          "bi-pencil-square",
          `Updated ${formatDate(metadata.dateModified)}`
        )
      );
    }

    meta.append(createMetaItem("bi-person", `By ${metadata.author.name}`));

    if (metadata.readingTime) {
      meta.append(
        createMetaItem("bi-clock", `${metadata.readingTime} min read`)
      );
    }

    const topics = document.createElement("ul");
    topics.className = "blog-post-tags";
    topics.setAttribute("aria-label", "Article topics");
    metadata.keywords.forEach((keyword) => {
      const item = document.createElement("li");
      const topic = createLink(
        keyword,
        `../../index.html?topic=${encodeURIComponent(
          keyword.toLowerCase().replace(/\s+/g, "-")
        )}#articles`
      );
      item.append(topic);
      topics.append(item);
    });

    headerElement.replaceChildren(
      ...(image ? [image] : []),
      Object.assign(document.createElement("div"), {
        className: "blog-post-heading",
      })
    );
    const heading = headerElement.lastElementChild;
    heading.append(eyebrow, title, summary, meta, topics);
  }

  function renderTableOfContents() {
    const headings = [...articleElement.querySelectorAll("h2, h3")];
    headings.forEach((heading, index) => {
      if (!heading.id) heading.id = `section-${index + 1}`;
      const item = document.createElement("li");
      if (heading.tagName === "H3") item.className = "toc-subheading";
      item.append(createLink(heading.textContent.trim(), `#${heading.id}`));
      tableOfContents.append(item);
    });

    if (!headings.length) {
      tableOfContents.closest(".blog-post-aside-card").hidden = true;
    }
  }

  function renderRelatedArticles(metadata) {
    const catalog = window.BLOG_CATALOG;
    if (!catalog) {
      throw new Error("Blog catalog script is missing.");
    }
    const currentTags = new Set(metadata.keywords.map((tag) => tag.toLowerCase()));
    const pathParts = window.location.pathname.split("/").filter(Boolean);
    const currentSlug =
      pathParts.at(-1) === "index.html"
        ? pathParts.at(-2)
        : pathParts.at(-1).replace(/\.html$/, "");
    const related = catalog.posts
      .filter((post) => post.slug !== currentSlug && post.published)
      .map((post) => ({
        post,
        overlap: post.keywords.filter((tag) =>
          currentTags.has(tag.toLowerCase())
        ).length,
      }))
      .sort((a, b) => b.overlap - a.overlap || b.post.datePublished.localeCompare(a.post.datePublished))
      .slice(0, 4);

    if (!related.length) {
      showError(
        relatedList,
        "More articles will appear here as the library grows."
      );
      return;
    }

    relatedList.replaceChildren();
    related.forEach(({ post }) => {
      const item = document.createElement("li");
      item.append(createLink(post.headline, `../../${post.url}`));
      relatedList.append(item);
    });
  }

  function setupShareButton() {
    const button = document.getElementById("blog-share-button");
    const label = document.getElementById("blog-share-label");
    button.addEventListener("click", async () => {
      try {
        if (navigator.share) {
          await navigator.share({
            title: document.title,
            url: window.location.href,
          });
        } else if (navigator.clipboard) {
          await navigator.clipboard.writeText(window.location.href);
          label.textContent = "Link copied";
          window.setTimeout(() => {
            label.textContent = "Share article";
          }, 1800);
        } else {
          throw new Error("Sharing is not supported in this browser.");
        }
      } catch (error) {
        if (error.name === "AbortError") return;
        console.error("Unable to share this article.", error);
        label.textContent = "Unable to share — copy the page URL";
      }
    });
  }

  function setupBackToTopButton() {
    const button = document.createElement("button");
    button.className = "blog-back-to-top";
    button.type = "button";
    button.setAttribute("aria-label", "Back to top");
    button.title = "Back to top";
    button.hidden = true;

    const icon = document.createElement("i");
    icon.className = "bi bi-arrow-up";
    icon.setAttribute("aria-hidden", "true");
    button.append(icon);
    document.body.append(button);

    const updateVisibility = () => {
      button.hidden = window.scrollY < 480;
    };

    button.addEventListener("click", () => {
      window.scrollTo({
        top: 0,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
    });
    window.addEventListener("scroll", updateVisibility, { passive: true });
    updateVisibility();
  }

  function renderFooter() {
    let footer = document.getElementById("blog-post-footer");
    if (!footer) {
      footer = document.createElement("footer");
      document.querySelector("main").after(footer);
    }

    footer.className = "blog-site-footer";
    const container = document.createElement("div");
    container.className = "container";

    const footerRow = document.createElement("div");
    footerRow.className = "d-flex flex-wrap justify-content-between gap-2";
    const copyright = document.createElement("span");
    copyright.textContent = "© Jestin T Wilson";

    const footerLinks = document.createElement("div");
    footerLinks.className = "d-flex flex-wrap align-items-center gap-3";

    const backLink = document.createElement("a");
    backLink.className = "blog-footer-link";
    backLink.href = "../../index.html";
    const backIcon = document.createElement("i");
    backIcon.className = "bi bi-arrow-left";
    backIcon.setAttribute("aria-hidden", "true");
    const backLabel = document.createElement("span");
    backLabel.textContent = "View all articles";
    backLink.append(backIcon, backLabel);

    const portfolioLink = document.createElement("a");
    portfolioLink.className = "blog-footer-link";
    portfolioLink.href = "../../../index.html";
    const portfolioIcon = document.createElement("i");
    portfolioIcon.className = "bi bi-person-vcard";
    portfolioIcon.setAttribute("aria-hidden", "true");
    const portfolioLabel = document.createElement("span");
    portfolioLabel.textContent = "Back to portfolio";
    portfolioLink.append(portfolioIcon, portfolioLabel);

    const topBtn = document.createElement("button");
    topBtn.type = "button";
    topBtn.className = "blog-footer-link blog-footer-top-btn";
    const topIcon = document.createElement("i");
    topIcon.className = "bi bi-arrow-up";
    topIcon.setAttribute("aria-hidden", "true");
    const topLabel = document.createElement("span");
    topLabel.textContent = "Move to top";
    topBtn.append(topIcon, topLabel);
    topBtn.addEventListener("click", () => {
      window.scrollTo({
        top: 0,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
    });

    footerLinks.append(backLink, portfolioLink, topBtn);
    footerRow.append(copyright, footerLinks);

    const footerNotes = document.createElement("div");
    footerNotes.className = "blog-footer-notes";

    const aiPolicy = document.createElement("p");
    aiPolicy.className = "blog-ai-policy";
    const aiPolicyLabel = document.createElement("strong");
    aiPolicyLabel.textContent = "AI Usage Policy: ";
    aiPolicy.append(aiPolicyLabel, AI_USAGE_POLICY_TEXT);

    const disclaimer = document.createElement("p");
    disclaimer.className = "blog-disclaimer";
    const disclaimerLabel = document.createElement("strong");
    disclaimerLabel.textContent = "Disclaimer: ";
    disclaimer.append(disclaimerLabel, DISCLAIMER_TEXT);

    footerNotes.append(aiPolicy, disclaimer);
    container.append(footerRow, footerNotes);
    footer.replaceChildren(container);
  }

  function setupNavPolicyDialog() {
    const navLinks = document.querySelector(".blog-nav-links");
    if (!navLinks) return;

    let dialog = document.getElementById("blog-policy-dialog");
    if (!dialog) {
      dialog = document.createElement("dialog");
      dialog.className = "blog-policy-dialog";
      dialog.id = "blog-policy-dialog";
      dialog.setAttribute("aria-labelledby", "blog-policy-dialog-title");

      const header = document.createElement("div");
      header.className = "blog-policy-dialog-header";

      const title = document.createElement("h2");
      title.className = "blog-policy-dialog-title";
      title.id = "blog-policy-dialog-title";
      const titleIcon = document.createElement("i");
      titleIcon.className = "bi bi-shield-check";
      titleIcon.setAttribute("aria-hidden", "true");
      const titleLabel = document.createElement("span");
      titleLabel.textContent = "Usage & AI Policy";
      title.append(titleIcon, titleLabel);

      const closeIconBtn = document.createElement("button");
      closeIconBtn.type = "button";
      closeIconBtn.className = "blog-policy-dialog-close";
      closeIconBtn.setAttribute("aria-label", "Close usage policy");
      const closeIcon = document.createElement("i");
      closeIcon.className = "bi bi-x-lg";
      closeIcon.setAttribute("aria-hidden", "true");
      closeIconBtn.append(closeIcon);

      header.append(title, closeIconBtn);

      const body = document.createElement("div");
      body.className = "blog-policy-dialog-body";
      const aiHeading = document.createElement("h3");
      aiHeading.textContent = "AI Usage Policy";
      const aiCopy = document.createElement("p");
      aiCopy.textContent = AI_USAGE_POLICY_TEXT;
      const disclaimerHeading = document.createElement("h3");
      disclaimerHeading.textContent = "Disclaimer";
      const disclaimerCopy = document.createElement("p");
      disclaimerCopy.textContent = DISCLAIMER_TEXT;
      body.append(aiHeading, aiCopy, disclaimerHeading, disclaimerCopy);

      const modalFooter = document.createElement("div");
      modalFooter.className = "blog-policy-dialog-footer";
      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "btn btn-sm btn-outline-secondary";
      closeBtn.textContent = "Close";
      modalFooter.append(closeBtn);

      dialog.append(header, body, modalFooter);
      document.body.append(dialog);

      const closeDialog = () => {
        if (typeof dialog.close === "function") {
          dialog.close();
        } else {
          dialog.removeAttribute("open");
        }
      };

      closeIconBtn.addEventListener("click", closeDialog);
      closeBtn.addEventListener("click", closeDialog);
      dialog.addEventListener("click", (event) => {
        if (event.target === dialog) closeDialog();
      });
    }

    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "blog-nav-link";
    trigger.setAttribute("aria-haspopup", "dialog");
    trigger.setAttribute("aria-controls", "blog-policy-dialog");
    const triggerIcon = document.createElement("i");
    triggerIcon.className = "bi bi-shield-check";
    triggerIcon.setAttribute("aria-hidden", "true");
    const triggerLabel = document.createElement("span");
    triggerLabel.textContent = "Usage policies";
    trigger.append(triggerIcon, triggerLabel);

    trigger.addEventListener("click", () => {
      if (typeof dialog.showModal === "function") {
        dialog.showModal();
      } else {
        dialog.setAttribute("open", "");
      }
    });

    const portfolioLink = navLinks.querySelector('a[href$="index.html"]:last-child');
    if (portfolioLink) {
      navLinks.insertBefore(trigger, portfolioLink);
    } else {
      navLinks.append(trigger);
    }
  }

  async function initialize() {
    if (!metadataElement || !articleElement || !headerElement) {
      throw new Error("The blog post template is missing required elements.");
    }

    const metadata = JSON.parse(metadataElement.textContent);
    renderMetadata(metadata);
    renderTableOfContents();
    setupShareButton();
    setupBackToTopButton();
    setupNavPolicyDialog();
    renderFooter();

    try {
      renderRelatedArticles(metadata);
    } catch (error) {
      console.error("Unable to load related articles.", error);
      showError(relatedList, "Related articles are temporarily unavailable.");
    }
  }

  initialize().catch((error) => {
    console.error("Unable to initialize the blog article.", error);
    const header = document.getElementById("blog-post-header");
    showError(header, "Article details could not be loaded.");
  });
})();
