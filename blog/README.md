# Publishing an article

The blog is a static site. Article details live in each article's JSON-LD
`blog-metadata` block. `posts.json` and `posts.js` are generated catalogs used
by the homepage, archive search, filters, and suggested-reading sections.
The pages load the JavaScript catalog directly, so the blog works without a
runtime JSON fetch (including when opened from local files).

1. Create a folder using a lowercase URL slug, for example
   `blog/posts/my-new-article/`. Copy `blog/post-template.html` into it as
   `blog/posts/my-new-article/index.html`.
2. Update the JSON-LD metadata in the page head. Use an ISO `YYYY-MM-DD` date,
   a concise description, the author name, a list of searchable keywords, and
   a cover image named `title-card.jpg` in the same folder as `index.html`.
   Keep `"published": false` while drafting.
   For best results across article cards and social previews, make the title
   card **1200 × 630 pixels** (about a 1.91:1 aspect ratio). Keep important
   content near the center to allow for cropping, and use WebP or JPEG to keep
   the file size manageable.
3. Replace the sample content inside `#blog-article-content`. The shared post
   script adds the title, dates, author, tags, table of contents, related
   reading, share action, navigation, and standard footer with the legal
   disclaimer. Keep the footer placeholder and shared script from the template;
   do not copy an older post's footer.
4. Set `"published": true` and run this command from the repository root:

   ```sh
   python3 blog/build_catalog.py
   ```

5. Commit the new post folder and both generated catalogs:
   `blog/posts.json` and `blog/posts.js`.

The catalogs are generated from article metadata so the homepage carousel and
blog archive stay in sync. Topic filters update the archive in place, and the
search matches article titles, descriptions, and keywords.

Publishing is static: after regenerating the catalogs, deploy the site through
the repository's normal GitHub Pages workflow (for example, commit and push).
The Python script updates the catalog; it does not deploy the site by itself.
