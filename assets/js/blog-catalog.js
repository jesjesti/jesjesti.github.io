(function () {
  "use strict";

  const script = document.currentScript;
  const blogRoot = script.dataset.blogRoot || "blog/";
  const pageSize = 9;

  function slugify(value) {
    return value
      .toLowerCase()
      .trim()
      .replace(/&/g, "and")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }

  function formatDate(dateString) {
    return new Intl.DateTimeFormat(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    }).format(new Date(`${dateString}T00:00:00Z`));
  }

  function displayHeadline(headline) {
    const markdownLink = headline.match(/^\[([^\]]+)\]\([^)]+\)$/);
    return markdownLink ? markdownLink[1] : headline;
  }

  function createElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function createMetaItem(iconName, text) {
    const item = createElement("span", "blog-meta-item");
    const icon = createElement("i", `bi ${iconName}`);
    icon.setAttribute("aria-hidden", "true");
    item.append(icon, createElement("span", "", text));
    return item;
  }

  function createPostLink(post, className, text) {
    const link = createElement(
      "a",
      className,
      text === undefined ? displayHeadline(post.headline) : text
    );
    link.href = `${blogRoot}${post.url}`;
    return link;
  }

  function createTopicLink(topic) {
    const link = createElement("a", "blog-topic-link", topic);
    link.href = `${blogRoot}index.html?topic=${encodeURIComponent(
      slugify(topic)
    )}#articles`;
    return link;
  }

  function showError(container, message) {
    const error = createElement(
      container.tagName === "UL" ? "li" : "p",
      "blog-catalog-error",
      message
    );
    error.setAttribute("role", "alert");
    container.replaceChildren(error);
  }

  function renderFeaturedPosts(posts) {
    const container = document.getElementById("featured-blog-carousel");
    if (!container) return;

    const featuredPosts = posts.filter((post) => post.featured);
    const slides = [
      ...featuredPosts,
      ...posts.filter((post) => !post.featured),
    ].slice(0, 3);
    if (!slides.length) {
      showError(container, "There are no published articles yet.");
      return;
    }

    const carousel = createElement("div", "blog-carousel");
    const slideList = createElement("div", "blog-carousel-slides");
    const indicators = createElement("div", "blog-carousel-indicators");

    slides.forEach((post, index) => {
      const slide = createElement(
        "article",
        `featured-blog-card blog-carousel-slide${index === 0 ? " active" : ""}`
      );
      slide.hidden = index !== 0;
      slide.setAttribute("aria-roledescription", "slide");
      slide.setAttribute("aria-label", `${index + 1} of ${slides.length}`);

      const row = createElement("div", "row g-0");
      if (post.image) {
        const imageColumn = createElement("div", "col-lg-5");
        const imageLink = createPostLink(post, "featured-blog-image-link", "");
        const image = createElement("img", "featured-blog-image");
        image.src = `${blogRoot}${post.image}`;
        image.alt = post.imageAlt || "";
        image.loading = "lazy";
        imageLink.append(image);
        imageColumn.append(imageLink);
        row.append(imageColumn);
      }

      const contentColumn = createElement(
        "div",
        post.image
          ? "col-lg-7 d-flex align-items-center"
          : "col-12 d-flex align-items-center"
      );
      const body = createElement("div", "card-body");
      const title = createElement(
        "h3",
        "featured-blog-title",
        displayHeadline(post.headline)
      );
      body.append(
        createElement(
          "span",
          "blog-kicker",
          post.featured ? "Featured article" : "Latest article"
        ),
        title
      );

      const summary = createElement("p", "card-text", post.description);
      const date = createElement("p", "blog-featured-meta");
      date.append(createMetaItem("bi-calendar3", formatDate(post.datePublished)));
      if (post.readingTime) {
        date.append(createMetaItem("bi-clock", `${post.readingTime} min read`));
      }
      const topics = createElement("div", "blog-topics");
      topics.setAttribute("aria-label", "Article topics");
      post.keywords.slice(0, 4).forEach((topic) => {
        topics.append(createTopicLink(topic));
      });

      const actions = createElement("div", "blog-actions");
      actions.append(
        createPostLink(post, "btn btn-primary", "Read article"),
        createElement("a", "btn btn-outline-primary", "Browse all articles")
      );
      const readArticleButton = actions.firstElementChild;
      const readIcon = createElement("i", "bi bi-arrow-up-right ms-2");
      readIcon.setAttribute("aria-hidden", "true");
      readArticleButton.append(readIcon);
      const browseButton = actions.lastElementChild;
      const browseIcon = createElement("i", "bi bi-journal-richtext ms-2");
      browseIcon.setAttribute("aria-hidden", "true");
      browseButton.append(browseIcon);
      actions.lastElementChild.href = `${blogRoot}index.html`;
      body.append(summary, date, topics, actions);
      contentColumn.append(body);
      row.append(contentColumn);
      slide.append(row);
      slideList.append(slide);

      if (slides.length > 1) {
        const indicator = createElement("button", "blog-carousel-indicator");
        indicator.type = "button";
        indicator.setAttribute("aria-label", `Show article ${index + 1}`);
        indicator.setAttribute("aria-pressed", String(index === 0));
        indicator.addEventListener("click", () => showSlide(index));
        indicators.append(indicator);
      }
    });

    function showSlide(activeIndex) {
      [...slideList.children].forEach((slide, index) => {
        slide.hidden = index !== activeIndex;
        slide.classList.toggle("active", index === activeIndex);
        slide.setAttribute("aria-label", `${index + 1} of ${slides.length}`);
      });
      [...indicators.children].forEach((button, index) => {
        button.setAttribute("aria-pressed", String(index === activeIndex));
      });
    }

    carousel.append(slideList);
    if (slides.length > 1) {
      const controls = createElement("div", "blog-carousel-controls");
      const previous = createElement("button", "blog-carousel-control", "Previous");
      const next = createElement("button", "blog-carousel-control", "Next");
      const previousIcon = createElement("i", "bi bi-arrow-left me-2");
      const nextIcon = createElement("i", "bi bi-arrow-right ms-2");
      previousIcon.setAttribute("aria-hidden", "true");
      nextIcon.setAttribute("aria-hidden", "true");
      previous.prepend(previousIcon);
      next.append(nextIcon);
      let activeIndex = 0;
      previous.type = "button";
      next.type = "button";
      previous.setAttribute("aria-label", "Previous featured article");
      next.setAttribute("aria-label", "Next featured article");
      previous.addEventListener("click", () => {
        activeIndex = (activeIndex - 1 + slides.length) % slides.length;
        showSlide(activeIndex);
      });
      next.addEventListener("click", () => {
        activeIndex = (activeIndex + 1) % slides.length;
        showSlide(activeIndex);
      });
      controls.append(previous, indicators, next);
      carousel.append(controls);
    }
    container.replaceChildren(carousel);
  }

  function renderArchive(posts) {
    const articleList = document.getElementById("article-list");
    if (!articleList) return;

    const searchInput = document.getElementById("article-search");
    const filters = document.getElementById("topic-filters");
    const filterToggle = document.getElementById("topic-filter-toggle");
    const filterCount = document.getElementById("topic-filter-count");
    const topicSuggestions = document.getElementById("topic-suggestions");
    const resultsCount = document.getElementById("results-count");
    const emptyState = document.getElementById("empty-state");
    const loadMore = document.getElementById("load-more");
    const featuredList = document.getElementById("latest-article-suggestions");
    let activeTopic =
      new URLSearchParams(window.location.search).get("topic") || "all";
    let visibleLimit = pageSize;
    filters.hidden = activeTopic === "all";
    filterToggle.setAttribute("aria-expanded", String(!filters.hidden));
    filterToggle.addEventListener("click", () => {
      filters.hidden = !filters.hidden;
      filterToggle.setAttribute("aria-expanded", String(!filters.hidden));
    });

    const topics = [...new Set(posts.flatMap((post) => post.keywords))]
      .sort((a, b) => a.localeCompare(b));
    filterCount.textContent = `${topics.length} topics`;

    function selectTopic(topic) {
      activeTopic = topic;
      visibleLimit = pageSize;
      filters.hidden = false;
      filterToggle.setAttribute("aria-expanded", "true");
      [...filters.querySelectorAll("button")].forEach((button) => {
        button.setAttribute(
          "aria-pressed",
          String(button.dataset.topic === activeTopic)
        );
      });

      const url = new URL(window.location.href);
      if (activeTopic === "all") url.searchParams.delete("topic");
      else url.searchParams.set("topic", activeTopic);
      history.replaceState(null, "", `${url.pathname}${url.search}#articles`);
      applyFilters();
    }

    function createFilter(topic, label) {
      const button = createElement("button", "filter-button", label);
      button.type = "button";
      button.dataset.topic = topic;
      button.setAttribute("aria-pressed", String(activeTopic === topic));
      button.addEventListener("click", () => selectTopic(topic));
      return button;
    }

    filters.replaceChildren(createFilter("all", "All topics"));
    topics.forEach((topic) => {
      const slug = slugify(topic);
      filters.append(createFilter(slug, topic));

      const suggestion = createElement("button", "topic-link", topic);
      suggestion.type = "button";
      suggestion.addEventListener("click", () => {
        selectTopic(slug);
        document.getElementById("articles").scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      });
      topicSuggestions.append(suggestion);
    });

    if (activeTopic !== "all" && !topics.some((topic) => slugify(topic) === activeTopic)) {
      activeTopic = "all";
      history.replaceState(null, "", `${window.location.pathname}#articles`);
    }
    [...filters.querySelectorAll("button")].forEach((button) => {
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.topic === activeTopic)
      );
    });

    const cards = posts.map((post) => {
      const wrapper = createElement("div", "col-md-6 article-entry");
      const card = createElement("article", "post-card h-100");
      if (post.image) {
        const imageLink = createPostLink(post, "post-card-image-link", "");
        const image = createElement("img", "post-card-image");
        image.src = `${blogRoot}${post.image}`;
        image.alt = post.imageAlt || "";
        image.loading = "lazy";
        imageLink.append(image);
        card.append(imageLink);
      }

      const body = createElement("div", "card-body");
      const meta = createElement("p", "post-meta mb-1");
      meta.append(createMetaItem("bi-calendar3", formatDate(post.datePublished)));
      if (post.readingTime) {
        meta.append(createMetaItem("bi-clock", `${post.readingTime} min read`));
      }
      body.append(
        meta,
        createElement("h3", "post-card-title", displayHeadline(post.headline)),
        createElement("p", "post-card-summary", post.description)
      );

      const keywords = createElement("div", "post-card-topics");
      post.keywords.slice(0, 3).forEach((topic) => {
        const tag = createElement("span", "post-card-topic", topic);
        keywords.append(tag);
      });
      const readLink = createPostLink(post, "read-link", "Read article");
      const readIcon = createElement("i", "bi bi-arrow-right");
      readIcon.setAttribute("aria-hidden", "true");
      readLink.append(readIcon);
      body.append(keywords, readLink);
      card.append(body);
      wrapper.append(card);
      wrapper.dataset.topics = post.keywords.map(slugify).join(" ");
      wrapper.dataset.search = [
        post.headline,
        post.description,
        ...post.keywords,
      ]
        .join(" ")
        .toLowerCase();
      return wrapper;
    });

    articleList.replaceChildren(...cards);

    function applyFilters() {
      const query = searchInput.value.trim().toLowerCase();
      let matchCount = 0;
      let shownCount = 0;

      cards.forEach((card) => {
        const matchesTopic =
          activeTopic === "all" ||
          card.dataset.topics.split(" ").includes(activeTopic);
        const matchesSearch = !query || card.dataset.search.includes(query);
        const matches = matchesTopic && matchesSearch;
        if (matches) matchCount += 1;
        card.hidden = !matches || shownCount >= visibleLimit;
        if (matches && !card.hidden) shownCount += 1;
      });

      resultsCount.textContent = `${matchCount} ${
        matchCount === 1 ? "article" : "articles"
      }`;
      emptyState.hidden = matchCount > 0;
      loadMore.hidden = shownCount >= matchCount;
      loadMore.textContent = `Load more articles (${matchCount - shownCount} remaining)`;
    }

    searchInput.addEventListener("input", () => {
      visibleLimit = pageSize;
      applyFilters();
    });
    loadMore.addEventListener("click", () => {
      visibleLimit += pageSize;
      applyFilters();
    });

    const suggestionPosts = posts.slice(0, 4);
    featuredList.replaceChildren();
    if (!suggestionPosts.length) {
      featuredList.append(
        createElement("p", "blog-related-empty", "New articles will appear here.")
      );
    } else {
      suggestionPosts.forEach((post) => {
        const item = createElement("li");
        item.append(
          createPostLink(post, "", displayHeadline(post.headline))
        );
        featuredList.append(item);
      });
    }

    applyFilters();
  }

  function setupPolicyDialog() {
    const dialog = document.getElementById("blog-policy-dialog");
    if (!dialog) return;

    document.querySelectorAll("[data-policy-open]").forEach((trigger) => {
      trigger.addEventListener("click", () => {
        if (typeof dialog.showModal === "function") {
          dialog.showModal();
        } else {
          dialog.setAttribute("open", "");
        }
      });
    });

    dialog.querySelectorAll("[data-policy-close]").forEach((closer) => {
      closer.addEventListener("click", () => {
        if (typeof dialog.close === "function") {
          dialog.close();
        } else {
          dialog.removeAttribute("open");
        }
      });
    });

    dialog.addEventListener("click", (event) => {
      if (event.target === dialog && typeof dialog.close === "function") {
        dialog.close();
      }
    });
  }

  function setupScrollTop() {
    const scrollToTop = () => {
      window.scrollTo({
        top: 0,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
    };

    document.querySelectorAll("[data-scroll-top]").forEach((btn) => {
      btn.addEventListener("click", scrollToTop);
    });

    if (
      document.getElementById("article-list") &&
      !document.querySelector(".blog-back-to-top")
    ) {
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

      button.addEventListener("click", scrollToTop);
      window.addEventListener("scroll", updateVisibility, { passive: true });
      updateVisibility();
    }
  }

  async function initialize() {
    setupPolicyDialog();
    setupScrollTop();
    const githubProjectCount = document.querySelector(
      "[data-github-project-count]"
    );
    if (githubProjectCount) {
      githubProjectCount.textContent = String(
        document.querySelectorAll(
          '#github-projects .service-item a[href^="https://github.com/"]'
        ).length
      );
    }

    const catalog = window.BLOG_CATALOG;
    if (!catalog) {
      throw new Error(
        "Blog catalog script is missing. Run python3 blog/build_catalog.py and publish blog/posts.js."
      );
    }
    if (!Array.isArray(catalog.posts)) {
      throw new Error("Blog catalog must contain a posts array.");
    }

    const posts = catalog.posts.filter((post) => post.published);
    document
      .querySelectorAll("[data-published-article-count]")
      .forEach((counter) => {
        counter.textContent = String(posts.length);
      });
    renderFeaturedPosts(posts);
    renderArchive(posts);
  }

  initialize().catch((error) => {
    console.error("Unable to load the blog catalog.", error);
    document
      .querySelectorAll("[data-published-article-count]")
      .forEach((counter) => {
        counter.textContent = "—";
      });
    const message = error.message.includes("Blog catalog script is missing")
      ? "The blog catalog is unavailable. Rebuild and publish the blog catalog."
      : "Articles could not be loaded. Please try again later.";
    document.querySelectorAll("[data-blog-loading]").forEach((container) => {
      showError(container, message);
    });
  });
})();
