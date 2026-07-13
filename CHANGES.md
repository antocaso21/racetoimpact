# Race to Impact v3 — optimisation summary

## Architecture
- Rebuilt the monolithic single-page file as a dependency-free multi-page static application.
- Added clean GitHub Pages URLs for overview, rules, team setup, season map, all 20 cases, report, intelligence and methodology.
- Added a shared data layer, shared design system and shared application logic.
- Added migration from the previous `raceToImpactV2` browser save.

## Game design
- Three modes: Full Season, Sprint Challenge and Open Learning Lab.
- 20 persistent case URLs and a visual season map.
- Real-world benchmark, measured figure and source hidden until a route is selected.
- Resource affordability checks account for replacing an earlier choice.
- Four live telemetry dimensions and six unlockable achievements.
- Optional team adaptation note for every case.
- Completion-weighted portfolio score, benchmark matches and tailored recommendations.

## User experience
- Global menu and instant return to the overview from every page.
- Autosave, manual save, reset, JSON export and JSON import.
- Team-logo compression and local-only storage.
- Keyboard controls, high-contrast mode, reduced-motion support and responsive layouts.
- Spoiler gate and filters in the intelligence library.
- Print-optimised PDF report with team identity, executive summary, decisions and source wall.

## Technical and deployment
- Local optimised WebP imagery; no third-party JavaScript or CSS libraries.
- PWA manifest and service worker for offline workshop use.
- SEO metadata, canonical URLs, sitemap, robots file, favicon and 404 page.
- `.nojekyll` included for GitHub Pages.
