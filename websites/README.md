# Saputra Ari Wijaya — engineering portfolio

A recruiter-facing, responsive portfolio that presents professional experience, technical case studies, research and credentials with supporting evidence and direct contact links.

## Open locally

Double-click `index.html` in Finder, or run:

```sh
open "/Users/realary27gmail.com/Documents/new-journeys-americas/personal-informations/websites/index.html"
```

No installation, backend, or internet connection is needed. Mermaid 11.17.2 is included locally under `vendor/` for offline diagram rendering.

For local HTTP use, serve the **parent** folder so the original document links remain reachable:

```sh
cd "/Users/realary27gmail.com/Documents/new-journeys-americas/personal-informations"
python3 -m http.server 8080 --bind 127.0.0.1
```

Then open http://127.0.0.1:8080/websites/.

## Content and maintenance

- `index.html`: portfolio structure, hero, contact and navigation.
- `styles.css`: responsive layout, accessible focus, motion and print styles.
- `app.js`: portfolio cards, filters, document search and mobile navigation.
- `knowledge.html`, `knowledge.js`, `knowledge-data.js` and `knowledge-intuition.js`: searchable knowledge library, category navigation, and 52 concept pages with concrete before/processing/after teaching illustrations, analogies, applied examples, benefits, trade-offs and evidence references.
- `report.html` and `report.js`: dedicated full-page report routes using `?id=...`, section-aware return links, table of contents, printing and Mermaid diagrams.
- `reports.js`: generated offline snapshot of the seven Markdown reports, two paper-specific research views, and a catalog of all 18 PDFs/Markdown documents from the four neighboring folders.
- `build_reports.py`: refresh the catalog and report snapshot after changing source documents.
- `vendor/mermaid.min.js`: local Mermaid renderer for flowcharts, sequence diagrams, ER diagrams and state diagrams. Report views render diagrams as SVG, fitted to width by default, with zoom (25–400%), fit reset, and pan controls. The third-party license is in `vendor/mermaid.LICENSE`.

Run `python3 build_reports.py` from this directory when the original reports change. Review the curated marketing summaries in `app.js` and `index.html` separately to keep their claims current. Original files remain in their existing locations; the website uses relative links.

## Verification

- JavaScript syntax checks passed.
- All 31 diagram views (29 distinct Mermaid diagrams) passed parsing and SVG generation in jsdom with mock geometry; native browser visual layout is not verified. The original source reports are unchanged.
- DOM interaction checks using the workspace's existing jsdom dependency passed: project filtering, seven report readers, document search and category filtering, mobile menu state, contact link, and all 18 original source paths.
- Actual Playwright browser rendering was blocked by the macOS sandbox (Mach port permission denial); visual appearance and native dialog behavior still require manual browser verification.
- Project metrics are drawn from the source reports, with local/synthetic outcomes and limitations distinguished from production results.

## Public sharing

The site is local only; it has not been deployed. Before hosting it publicly, review the CV, certificate PDFs and original reports for personal details, company/client names and confidential information. The current relative file structure needs to be preserved (or links rewritten) if hosting a reviewed public copy. Serving only this directory will not serve the sibling PDF/Markdown evidence.
