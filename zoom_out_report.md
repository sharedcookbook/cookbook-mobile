# EGM Stage 5 · Initial Zoom Out

Reviewed the full [design](docs/designs/adding-recipes-with-ai.md) and the linked mobile and backend context. Both reviewers reported that the required inputs were readable.

## Skeptical Architect

- **ZO1 · Major.** The shared tray can use the existing endpoints, including Apply on an empty recipe. Moving dictation from its prior endpoint changes the accepted transcript length from 5,000 to 2,000. Specify how to preserve the text, show the limit, and let users recover. See **Detection, requests, and form updates** and target files 5–8.
- **ZO2 · Major.** Removing launch-time paywalls removes every upgrade entry from the recipe workflow. The retained usage banner offers no action. Decide whether a capped Send can link to the existing paywall and return to the retained composer. See **Detection, requests, and form updates** and target files 1, 4, and 5.
- **ZO3 · Nit.** Combine the existing form dirty flag and content helper for replacement checks. Reuse the local weekly count helper and existing mapper for both Add paths. See target files 2 and 5–8.
- **ZO4 · Nit.** Request camera or library permission after the user chooses the source. The retired photo screen checks library permission before offering the camera. Preserve the existing oversized-file error distinction and keep server 429 wording broad. See target files 4 and 5.
- **ZO5 · Nit.** The two URL modes share a server endpoint. The social wrapper can use the typed transport, which already supports the video flag and token refresh. The separate multi-link chooser is an optional complexity trade-off. See **Link entry and detection** and target files 6–8.

## Inventive Catalyst

- **IC1 · Major advisory.** A separate optional follow-up could retain only the unused instruction text without replaying its source. It would take another explicit Send and add composer state, parsing rules, and tests. The planned clear-on-success interaction is a product choice. See **One operation per submission**.
- **IC2 · Major advisory.** A per-form guard does not cover a request that outlives its screen. A shared reservation could prevent two forms from spending the final local weekly use. Reservation release, week rollover, and result ownership would need tests. See **Detection, requests, and form updates** and target files 5–6.
- **IC3 · Nit advisory.** Allowing edits during a slow request is possible if a changed form revision forces result review. That would add state and focus complexity. See **Processing feedback**.
