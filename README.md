# Portfolio

The portfolio of **Wafaa Berbache**, a third-year computer science student at the University of Algiers 1.

**Site:** https://wafa-lgtm.github.io/portfolio/

## How it works

All texts are in two files. A small script checks them and creates the pages.

| Folder or file | What it holds |
|---|---|
| `content/projects.json` | Every project and study subject |
| `content/site.json` | Introduction, about, links, quiz, and the `approved` switch |
| `images/` | Pictures |
| `assets/` | Styles, font, icon and the quiz script |
| `scripts/` | The check and the build |

To add a project, follow [HOW_TO_ADD_A_PROJECT.md](HOW_TO_ADD_A_PROJECT.md). The design choices are in [DESIGN.md](DESIGN.md).

## Run it on a computer

You need Node.js 22 or later. There is nothing to install.

```bash
node scripts/build.mjs
```

```bash
node --test
```

The finished site is in `_site/`. Every push to `main` checks the content, builds the site, tests it, and publishes it. If something is wrong, nothing is published and the old site stays online.

## Credits

Built with AI assistance. The font is [Schibsted Grotesk](https://github.com/schibsted/schibsted-grotesk) (SIL Open Font License, see `assets/fonts/OFL.txt`).
