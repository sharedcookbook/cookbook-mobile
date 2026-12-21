# EGM Stage 9 · Implementation Readiness

All three reviewers reported that the required files were accessible. They reviewed lines 113 onward of the [design](docs/designs/adding-recipes-with-ai.md).

## Implementation readiness

- **IR1 · Major.** Break the file list into buildable phases and checkpoints. If the new tray and changes to import hook results land separately, the legacy screens still need their `recipeToAdd` behavior. A single cutover is another option. See **Target files** and **Verification Plan**.
- **IR2 · Major.** Define the route visit, recipe, and cookbook that own a pending result and draft. Discard results and pending confirmation on blur or identity change, including away and back before the same result arrives. The Add code uses the route cookbook to restore a draft and the global selection to save it. See target files 2–5.
- **IR3 · Major.** Include the form file and coordinate native header Save, in-flight saves and uploads, and the progress overlay. See target files 4–5 and **Verification Plan**.
- **IR4 · Major.** Define usable and pristine form states, prompt and import success separately, and the tray, focus, and Back transition through replacement. Existing draft eligibility excludes numeric and dietary fields, and form resets clear the dirty flag. See target file 5 and **Verification Plan**.
- **IR5 · Major.** Document the client behavior for 429, rejected 422, 413, and timeout. Use generic localized rate-limit and operation-specific failure messages with the current API. Distinct daily/provider messages or server-provided detail need explicit transport handling. The existing API and generated types support the chosen requests. See target files 5–6.

## Codebase details

- **CB1 · Major.** Bind draft writes and pending AI results to the actual form owner. Also clear or reset previously applied Edit form state when its identity changes. See target files 2, 3, and 5.
- **CB2 · Major.** Define `usable` and pristine so nonempty numeric and dietary values are protected. Verify the counter, form, and composer outcome for an unusable HTTP 200. See target files 5–6.
- **CB3 · Major.** Record the exact request shapes and response types, 35-second import and 45-second Apply timeouts, the 10 MiB compressed image limit, and the difference between HTTP status and client error kinds. The current typed client can repeat an operation after a 401 refresh, raw image/social wrappers do not, and the recipe editor retries transient provider failures. No new endpoint or request type is needed. See target files 4–8.
- **CB4 · Major.** Protect against delayed microphone, permission, and photo picker callbacks after closing or leaving. Test dictation while editing the text, denial, cancellation, and reopening while prior native work completes. See target files 4–5.
- **CB5 · Major.** Define duplicate URL equivalence, punctuation trim, and the boundary between invalid link and text-only prompt. See target files 7–8 and the URL tests.
- **CB6 · Major.** Account for `utils/minimumLoadingDelay.ts`, `utils/minimumLoadingDelay.test.ts`, `hooks/AGENTS.md`, and `utils/AGENTS.md` when removing the helper’s only production caller. Verification should name lifecycle assertions possible in the Node-only test setup or give concrete dev-build checks. See **Target files** and **Verification Plan**.

## Style and precision

- **IS1 · Major.** Name the mapped-result acceptance rule, how successful Apply clears its input, and where focus goes during replacement. See target file 5.
- **IS2 · Major.** Specify malformed HTTP(S) and unsupported schemes and whether they start any request. See target files 7–8.
- **IS3 · Major.** State what Back dismisses at each stage and the expected visibility and focus for the timer, AI button, input restoration, and replacement. See **Verification Plan**.
- **IS4 · Nit.** Use “existing authenticated voice endpoint” and reserve button names for the exact actions they label. See target files 4–8.
