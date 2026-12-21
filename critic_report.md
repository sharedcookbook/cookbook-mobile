# EGM Stage 7 · Feature Critique

All three reviewers reported that the required baseline files were accessible. This stage reviewed lines 1–112 of the [design](docs/designs/adding-recipes-with-ai.md).

## Design critique

- **DC1 · Major.** **Detection, requests, and form updates** and **Processing feedback** need an endpoint and failure matrix. Apply requires a recipe object and 1–2,000 characters. Photo requires a multipart file up to 10 MB and can return 413, 415, or 422, which its OpenAPI entry omits. The daily limiter can return text and `Retry-After`, while provider throttling returns JSON. The mobile adapter collapses both into `rate-limited` and groups 400 and 422 as `rejected`. Define recovery and decide which distinctions the tray needs. [Backend routes](../SharedCookbook/src/Web/Endpoints/RecipeDrafting.cs) · [OpenAPI](../SharedCookbook/src/Web/wwwroot/api/specification.json) · [Mobile error mapping](services/api/apiProblem.ts)
- **DC2 · Major.** **One operation per submission** and **Processing feedback** need rules for successful responses that are unusable, declined replacements, and abandoned results. State whether the local counter is consumed, when input clears, where focus goes, and whether the weekly cap still offers an upgrade from the recipe flow.
- **DC3 · Major.** **Detection, requests, and form updates** omits existing Apply limitations. It returns a full recipe, preserves scalar fields when the output is null, and reattaches direction photos by array index. Adding, removing, or reordering a step can attach a photo to the wrong step. Declare limits or choose and test a preservation strategy. [Editor response mapping](../SharedCookbook/src/Infrastructure/Ai/OpenAiRecipeEditor.cs)
- **DC4 · Major.** **One tray on the recipe form** leaves the shorter dictation limit, recording completion, and late speech events unstated. The old dialog clears on hide and can submit while recording. Preserve transcript state across the timer and recovery, and define over-limit handling. [Existing dialog](components/recipe/RecipeAiEditDialog.tsx)
- **DC5 · Major.** **One tray on the recipe form** should state the route distinction and getting-started sequence. The existing tour spotlights Type it in, and the copy handoff pushes an unparameterized Add route. The detailed plan already addresses much of this through `openAi=1`, the new anchor, and deferring the form guide.
- **DC6 · Major.** **Link entry and detection** should define the boundary between URL recognition and extractability, malformed input, and how to send text when it contains a link meant as context. **Processing feedback** should explain Back, navigation, and what happens to pending work. Current wrappers lack a caller cancellation contract, and web import can rehost a source image ahead of recipe save.
- **DC7 · Nit.** **Alternatives Considered** can compare carrying forward input after stripping its source to the selected clear-on-success behavior. Retaining only an instruction would avoid an accidental second import.

## Structure

- **ST1 · Major.** Add a Risks and Mitigations section describing authenticated submission, data sent to existing services, file and text bounds, and quota and processing limits. See **Technical Plan**.
- **ST2 · Major.** The two backend links under **Detection, requests, and form updates** depend on a sibling checkout and fail in a mobile-only checkout or hosted document. Supply repository links at a fixed revision for readers outside the workspace.
- **ST3 · Nit.** Keep pre-submission link behavior together under **Link entry and detection**. The hierarchy, tables, and diagram fence passed this review.

## Style and precision

- **FS1 · Major.** **Goals** implies that the tray can verify extractability. Before submission it can label source and eligibility. Extraction can fail afterward.
- **FS2 · Major.** **Detection, requests, and form updates** treats empty-form drafting as verified. The validator permits it and the model is instructed to do it. Retain an actual empty-form acceptance check.
- **FS3 · Major.** **One tray on the recipe form** and **Processing feedback** should distinguish request success, accepting or declining replacement, input clearing, and focus.
- **FS4 · Major.** **Check quota where the person submits** should name the counting event and clarify whether a declined import consumes a local use. Pro bypasses the local gate.
- **FS5 · Nit.** Reserve **Send** for prompts, describe the link placeholder’s observable behavior, and remove repeated form-lock wording.
