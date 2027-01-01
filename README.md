# unloved-web

Website for [Unloved](https://github.com/dwip-the-dev/unloved), the 27-crate Rust macOS compatibility runtime for Linux.

Zero build step, zero runtime frameworks, pure static HTML/CSS/JS styled in the Terminal aesthetic (`Martian Mono`, near-black green-cast ground, phosphor green signal).

## Pages

- `index.html` — Overview, fractured-heart glyph mosaic built from Unloved runtime symbols, quick-start command tabs, verified metrics, Darling diff teaser, and low-end PC spotlight.
- `apps.html` — Clean searchable Gold / Silver / Bronze / Inspect app directory with pre-filled GitHub issue requests when an app is not listed yet.
- `compatibility.html` — Filterable application compatibility matrix (`LocalSend`, `Maccy 2.8.0`, `CotEditor 7.2.1`, `Itsycal 0.15.15`, `Stats 3.1.5`), v0.5.0 milestones, 27-crate subsystem status table, and honest limitations.
- `compare.html` — Technical comparison and unified diff between Unloved and Darling (including where Darling is still ahead).
- `how-it-works.html` — ASCII architecture pipeline, real `LocalSend.app` boot trace, and CLI synopsis.

## Local Preview

```bash
python3 -m http.server 8080
```

Then open `http://127.0.0.1:8080`.

## Deployment

Deploy directly on [Vercel](https://vercel.com) by importing `dwip-the-dev/unloved-web`:

- **Framework Preset:** Other (static site)
- **Build Command:** *(none)*
- **Output Directory:** `.`

Clean URLs and static headers are configured in `vercel.json`.

## Contact

- Email: `dwipbiswas@yahoo.com`
- Runtime Repository: https://github.com/dwip-the-dev/unloved

## License

Dual-licensed under either of:

- [MIT License](LICENSE-MIT)
- [Apache License, Version 2.0](LICENSE-APACHE)

at your option. See [LICENSE](LICENSE).
