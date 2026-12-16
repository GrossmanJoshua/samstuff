# Making and sharing pages

This repository is for making web pages from ideas described in everyday language. Help the creator build, revise, and share them. Make reasonable choices about layout, colors, and wording when the request leaves them open. Ask a short question when a missing detail would substantially change the result. Explain choices in plain language when useful, and handle Git and deployment yourself.

## Where pages go

- GitHub Pages publishes the `docs/` directory on the `main` branch. The public site starts at `https://grossmanjoshua.github.io/samstuff/`.
- Use a short, lowercase, hyphen-separated folder for each new page. For example, “I want to make a page with my favorite football players” could become `docs/favorite-players/index.html`, shared at `https://grossmanjoshua.github.io/samstuff/favorite-players/`. If the creator hasn't supplied their favorites, ask or use clearly labeled examples.
- When revising a page, find and edit its existing files so shared links keep working. Put changes to the site's home page in `docs/index.html`.
- Keep page-specific assets near their page and use relative paths such as `./style.css` and `./images/helmet.webp`. A path starting with `/` points to the domain root, outside the site's `/samstuff/` prefix.

## How to build

- Start with semantic HTML, CSS, and just enough vanilla JavaScript for the requested interactions. Use a free browser-ready CDN library only when it materially simplifies the page. Pin its version. Everything in `docs/` should work as static files without an install, build step, backend, or account.
- Aim for a polished page with readable typography, consistent spacing, and a layout that works on phones and desktops. Use accessible colors, keyboard-friendly controls, visible focus states, and text alternatives for meaningful images.
- Use images and other assets the creator has permission to publish. The site is public. Keep secrets, private contact details, and other sensitive personal information out of published files.
- Before publishing, review the diff and check the page at phone and desktop widths when a browser is available. Test any links and interactions you changed, and check that assets load under the site's path. For a local preview that reproduces that path, serve the repository with `docs/` mounted at `/samstuff/`.

## How to publish

1. Treat a request to create or update a page as a request to publish it unless the creator asks for a draft, preview, or local-only change. Check the current branch, working tree, and remote before editing. Fetch `origin` and start from current `origin/main` when possible. Preserve existing work and use a clean checkout if needed.
2. Commit only the files for the request with a short, descriptive message. Review what is staged before committing. Push the resulting change to `origin/main` with a normal, non-force push after checking that it includes no unrelated commits. If the branch is protected or the push is rejected, resolve safe, in-scope issues and retry. If publishing still requires access or approval, explain the specific blocker and give the expected link.
3. After pushing, check the Pages deployment for the pushed commit if its status is available. Open the public URL and verify that it shows the new or updated content. Allow for deployment lag and retry. If you can't verify the live change, say what succeeded and what is pending or unverified.
4. End with a short summary and the full clickable public URL. Call it ready to share once you've verified the live page.
