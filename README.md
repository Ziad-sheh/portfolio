# Ziad Shehade — Portfolio

Live site: https://ziad-sheh.github.io/portfolio/

The homepage introduces Ziad with his portrait, a second photograph from the Relax shoot and links to three pieces of writing. My background connects his career to campaigns. The reel cuts between five films in 20 seconds and describes his contribution to each one. Show notes freezes the selected film and marks a detail in the frame. Visitors can then change focus in The Favourite Son, hear one exchange from Health in English and Arabic, then explore a wall of 19 campaigns and the Across markets collection. That collection opens two further pages for iPhone 18 Pro and Health. The same 20 entries can also be browsed in a compact index.

## Local review

On macOS, double-click `scripts/Preview.command` in Finder. It checks the local server, starts one if needed and opens the matching checkout. With Node installed you can also run `node scripts/preview.mjs` and open `http://127.0.0.1:4174/portfolio/`. An optional port argument selects a different port. The server listens only on this computer and supports seeking inside video files. Opening `index.html` directly provides a fallback with a simpler panoramic player. Browser restrictions may block local captions.

## Editing

- `index.html`: opening, navigation, portrait, About and contact.
- `work-data.js` retains the approved campaign data, role statements, films, credits and sources. `edition.js` contains the shorter introductions, first-person copy, stories and notes displayed to visitors.
- `details.js` and `panorama.js` control the campaign interactions. `bash scripts/prepare-details.sh` rebuilds the short clips, stills and panoramic films with FFmpeg from the source campaign films. The [v360 filter](https://ffmpeg.org/ffmpeg-filters.html#v360) unwraps the equi-angular cubemaps before browser playback.
- `cinema.js` and `cinema.css` control the opening reel and its handwritten notes. `bash scripts/prepare-reel.sh` regenerates the silent cut, stills and thumbnails from the existing films with FFmpeg. Keep the marks in the coordinate space of the 1280 × 720 stills. The portrait is the default. Use `?v=cut` for the earlier film opening or `?v=ink` for the original print stack. `portrait.css` styles the personal introduction, career sheet and first-person notes.
- `edition.css` styles the photo stack, the listening room and the campaign interactions.
- `node scripts/share-pages.cjs` regenerates the 22 project entry pages and image cards from the current campaign data, edition, covers and `scripts/project-card.html`. Run it after editing the intros, roles in the prose, notes, titles or covers. The generator and browser checks need Playwright available to Node and Google Chrome installed.
- `node scripts/share-pages.cjs --project=apple-mac-does-that` renders the two display Macs from `scripts/mac-display.html`, then refreshes the card and direct link. The illustration is a portfolio mockup. The campaign lines and links to both Apple UAE pages are in `work-data.js`. The comparison uses `lines.css` and `details.js`.
- `node scripts/share-pages.cjs --project=apple-privacy` refreshes the Privacy link and card using the paired English and Arabic page captures. The featured Arabic line uses the original screenshot in `edition.js` under `noteImage`. Keep this as a browser capture. The three examples in `work-data.js` use `focus` to mark whole words in each language.
- `choices.js`: project cover images, preview clips and featured case films. Projects with a `parent` appear inside their collection, not on the homepage.
- `personal-touches.js`: project arrangements, handwritten notes and selected film moments.
- `lines-data.js` / `lines.css`: “The line” inside the Snaptacular and iPhone 16 Pro gaming cases — the Arabic outdoor line set large (Alexandria, self-hosted Arabic subset, right to left) with its English line or literal meaning.
- `bts-content.js`: supplied Switchers and Relax behind-the-scenes material.
- `background-data.js`: approved professional background, experience and education.
- `site.js` / `site.css`: shared interaction and responsive design.
- `brands.js` / `brands.css` / `brands/`: official brand marks, their accessible labels and optical sizing; source URLs are retained in `LICENSES.md`.
- `hero-deck.js` / `opening.css`: the illustrated wordmark, the three-card photo stack, the filmstrip selector, swipe and keyboard controls.
- `collection.css`: the campaign wall and index. `WALL` in `site.js` sets the treatment of each project, including the large film posters, Arabic billboards, archival prints and triptychs. Both views use the order from `choices.js`.
- `localisation.css`: collection cards, campaign stories, accessible language controls and social reference gallery.
- `image-dimensions.js`: intrinsic media dimensions that reserve layout space while images load.
- `assets/`: original portfolio web media. `media/`: selected cover frames, short previews, portrait and BTS derivatives.
- `fonts/`, `fonts.css`, `marks/`: local fonts and hand-drawn accents; licence files are retained.
- `scripts/share-card.html`: source for `media/share-card.jpg`, the 1200×630 link preview. Run `node scripts/share-pages.cjs --home` to render just the homepage card with the current wordmark and opening line.

Keep campaign facts in `work-data.js`. New editorial readings should not introduce unconfirmed personal credits, production identities or outcome claims. The visible portrait includes the requested subtle smile edit; original personal files remain outside this public site.

Campaign players open with the first entry in their `variants` array; iPhone 18 Pro leads with French. The film sits before the story, following the existing cases. Language controls and related links share the site's button styles; handwritten headings use a content-sized box anchored at the left edge.

## Checks

Run `node scripts/verify-release.mjs` and `node scripts/verify-hero-touch.mjs` before publishing. The touch regression checks model implicit capture and descendant event bubbling; a narrow viewport alone does not test touch input. With the preview running, use `node scripts/verify-browser.cjs` to test touch, reduced motion, film controls, direct links and all 22 cases in Chrome. Use the same optional port argument as the preview server. Check a photo shuffle by button, keyboard and drag; a short drag should settle back, vertical gestures should not open a campaign, and Pause motion should settle an interrupted shuffle. Only the front card should play video or receive keyboard focus. Verify a fresh homepage load, an old `work.html?project=<slug>` URL, About, video playback, photo navigation and phone layouts. In Across markets, check the two-card overview, each separate campaign, browser Back/Forward, keyboard entry, Escape and direct child links. Within the campaigns, test every language button, English caption restoration, single-film playback, the official-source fallback and the In Arabic cross-link.

Copy project link uses `work/<slug>.html` on the current host. Each entry supplies its own social metadata and sends the browser to `index.html#project=<slug>`. Local preview links stay on the preview host. Verify public social previews after deployment. Old `work.html?project=<slug>`, `about.html` and homepage campaign anchors remain supported. Local preview/review controls are not shipped.

## Publishing

GitHub Pages publishes the `main` branch from the repository root. There is no bundler or application server. Jekyll copies the static files; `_config.yml` excludes source-side research, tools and media provenance from the published website. Do not add `.nojekyll`, which would bypass those exclusions.

Prepare changes on a release branch, run the verifier and browser checks, then publish the reviewed commit to `main` without force-pushing. Confirm the Pages build SHA and inspect the live site after deployment. HTML script/style references carry a release version to avoid mixing cached campaign data with a newer layout.

Campaign films and artwork remain owned by their respective rights holders and are shown as portfolio work. Font and illustration sources are documented in `LICENSES.md`. Research history is retained in Git and `RESEARCH.md`, outside the published Pages output.
