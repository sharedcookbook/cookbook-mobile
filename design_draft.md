# Adding recipes with AI in Shared Cookbook

- **Author** `=` (configured Git name)
- **Status** Draft
- **Date** 2026-12-15

## Overview

Give people one place to start a new recipe in the mobile app. **Add a recipe** opens the blank recipe form with a collapsible AI tray expanded and ready for input. People can type, dictate into the same text box, attach a photo, or paste a recipe link. Each submission fills or updates the recipe form so the person can review, edit, and save the result. They can reopen the tray to send another instruction. The same tray is available when editing a saved recipe.

Opening the tray puts the AI input in focus and makes the form underneath visibly inactive. People who want to enter a recipe by hand can collapse the tray and start typing in the form. **Continue draft** and **From a cookbook** both open the same add form with its fields already filled and the tray collapsed, ready for review.

## The Problem

Adding a recipe currently asks people to choose between separate link, photo, voice, and manual flows. The import flows ask for input before opening the recipe form. Once there, a separate AI dialog handles changes. Someone adding a recipe has to pick a workflow before they can give the app what they already have. [Current recipe creation flow](docs/features/adding-a-recipe.md)

Putting every input on the form at once would trade extra screens for extra controls. The form already asks for a title, ingredients, directions, and other details. The person should have one clear place to focus at a time. Pasting a recipe link also needs to stay quick, and people should be able to tell before sending whether the app recognized their link and can use it.

## Goals

- Give a new recipe one entry point, **Add a recipe**, with typing, dictation, photo attachment, and link paste in the same tray. Use the same form for continuing a draft or cloning a recipe from another cookbook, with the tray collapsed for those two paths.
- Make the active surface obvious. While the tray is open, keep the recipe fields in the background and inactive. Once it is collapsed, make it easy to resume reviewing or editing the form.
- Detect recipe links in the tray and identify their source before submission, for example YouTube, Instagram, Pinterest, TikTok, or a recipe website. Show whether the detected link can be imported so recognition does not imply support.
- Let each submission fill or update the current form, with an explicit save after review. Show when a request is processing and give the person a clear way to recover from failure with their input and recipe edits intact.
- Keep the AI entry visible and openable at the weekly limit. If a person tries to send, explain the limit where they submitted and keep manual entry and editing available.

## Non-Goals

- A chat transcript, saved prompt history, or a threaded AI conversation.
- Changes to recipe field structure or to the weekly allowance itself.

## Technical Plan

### One tray on the recipe form

Share the tray and submission logic across [Add Recipe](<app/(logged-in)/recipe/add.tsx>) and [Edit Recipe](<app/(logged-in)/recipe/[id]/edit.tsx>). The current [AI dialog](components/recipe/RecipeAiEditDialog.tsx) provides the starting point for dictation, keyboard handling, and the bottom-right button. **Add a recipe** opens the blank add form with the tray expanded. Its close control makes the form immediately available for manual entry. **Continue draft** restores the draft, and **From a cookbook** prefills a new recipe from the selected source for review and explicit save. Both open the same form with the tray collapsed. Keep the existing cookbook selection and permission checks.

An expanded tray dims the form and keeps it out of touch and screen-reader focus. The keyboard belongs to the tray until it closes. Dictation fills the same editable field as typing, and the user can review the transcript before sending. An attached photo has a removable preview and serves as source material for the request. Collapsing the tray keeps the current prompt and attachment for this visit. A successful submission clears that input and returns focus to the populated form. Saving still uses the form’s existing save action.

```mermaid
flowchart LR
    Entry["Add a recipe or AI button"] --> Tray["Text, dictation, link, or photo"]
    Tray --> Send["Validate input and check weekly allowance"]
    Send -->|Photo attached| Photo["Image import"]
    Send -->|Link and no photo| URL["Web or social import"]
    Send -->|Text only| Prompt["Apply prompt to current form"]
    URL --> Result["Validate and apply result to this form"]
    Photo --> Result
    Prompt --> Result
    Result --> Review["Review, edit, or send another prompt"]
    Review --> Save["Save recipe"]
```

### Detection, requests, and form updates

- **Detect links before Send.** Reuse the host rules in [recipeImportUrl.ts](utils/recipeImportUrl.ts) and extend detection to pasted text. Show a source label for a recognized link, with generic website copy that indicates the app will attempt an import. Show the existing Shorts-only message for unsupported YouTube links. Distinguish a link from surrounding text. When no photo is attached and the tray detects multiple links, ask the user to select one before sending. Pasting alone starts no request.
- **Reuse the single-input endpoints.** The [backend drafting routes](../SharedCookbook/src/Web/Endpoints/RecipeDrafting.cs) accept a URL with an optional video flag, one image file, a transcript, or a text prompt with a recipe. The current [recipe editor](../SharedCookbook/src/Infrastructure/Ai/OpenAiRecipeEditor.cs) supports drafting from an empty recipe as well as editing one with content. Verify that flow from an empty mobile form and from typed and dictated input. Keep the existing web versus video routing for URL imports. The tray routes each submission to one existing endpoint.
- **Apply results to the screen that sent the request.** Existing import mutations hand their result to the next screen through `recipeToAdd`. In the tray, return the result to the current form through the [query hooks](hooks/queries/useRecipesQuery.ts) and [form mappers](utils/recipeFormMappers.ts). A source import returns a full draft. Before applying it over a filled form, make the replacement explicit and let the user keep the existing form. A prompt uses the live form values at Send, including unsaved edits. Keep one submission in flight per form, discard responses for a screen the user has left, and keep form data and composer input available if the request fails.
- **Check quota where the person submits.** Open the tray at any weekly usage level. At the local weekly cap, keep the prompt and attachment and show a limit message before any API call. Handle the API’s daily limit or other rate limiting separately. Keep the existing accounting for the one operation each Send performs.

### Link entry and detection

To import a link, choose **Add a recipe** and paste into the open tray. The input placeholder says “Describe a recipe or paste a recipe link.” When the tray finds a URL, it shows the detected source before Send, for example “Pinterest link detected.” For unsupported links, it shows the reason in the same place. Paste and import both happen in the tray reached through the primary entry.

### One operation per submission

An attached photo takes priority over a detected link because attaching the photo is an explicit source selection. With no photo, a detected recipe link takes priority over surrounding text. With neither source, the tray treats typed or dictated text as a recipe prompt. A failed photo import keeps the same source selected for retry. Removing the photo switches the action back to the detected link, if present.

- **Photo with text** shows **Import photo** and “Only the photo will be imported. Send instructions after import.” If a link is also present, name it in the notice, for example “Only the photo will be imported. Remove it to import the link.”
- **Link with text** shows **Import link** and “Only the link will be imported. Send instructions after import.” Keep the detected source visible alongside the action.
- **Text only** shows **Send** and applies the instruction to the current recipe form.

Use **Import photo** and **Import link** for source-only submissions as well. After a successful import, clear the tray’s full input, including any unused URL, attachment, or text. The person can review the imported recipe and reopen the empty tray to type a new instruction. Import failures preserve the full input and identify the source that failed.

### Processing feedback

After input validation and the weekly allowance check pass, dismiss the keyboard, collapse the tray, and show the existing [EggTimer](components/EggTimer.tsx) over the dimmed recipe form. Keep the form visible and inactive, and hide the bottom-right AI button while the request is running. Pair the timer with a status label that describes the action in progress. The timer respects reduced-motion settings, and its repeating dial indicates activity without promising a completion time.

- **Success.** Dismiss the timer as the result becomes available, apply the result or ask for replacement confirmation as appropriate, and restore the bottom-right AI button. Announce the result and return focus to the form for review.
- **Failure.** Dismiss the timer and reopen the tray with the original text, link, and photo attachment as applicable. Show and announce the error in the tray so the person can retry or change the input. Keep the existing recipe form values intact.
- **Validation or weekly limit.** Keep the tray open and show the message there. The timer appears only after a request starts.

## Alternatives Considered

### How users start a link import

The author chose one **Add a recipe** entry for new recipes, including link imports. The tray opens with a placeholder that invites a paste and shows the source once it detects a URL. The flow takes an entry tap, a paste, and an import tap. Manual entry is available by collapsing the tray. Drafts and cookbook copies have their own entry because they already have recipe values to review.

| Alternative | Benefit | Reason it was ruled out |
| --- | --- | --- |
| Add a second “Paste a Link” button that opens the tray | Advertises link import in the menu. | The author ruled this out because two buttons would lead to the same input. The chosen placeholder makes link paste discoverable inside the primary flow. |
| Keep the dedicated URL screen | Preserves the familiar URL-focused keyboard, supported-site examples, and guided input. | Keeps link handling in two places. Both need to agree on validation, supported sites, errors, and quota. |

### What to do when a source comes with instructions

The author chose to import one source per submission and to tell the person which source will be used before they send. This gives links and photos the same rule and uses one existing API call. A change such as “halve the quantities” requires a new prompt after reviewing the import. Clearing the tray on success prevents a follow-up send from importing the same source again.

| Alternative | Benefit | Reason it was ruled out |
| --- | --- | --- |
| Import first and carry the instruction forward for a second Send | Lets the person review the extraction and apply their instruction without retyping it. | Adds a continuation to manage after import. If the original URL or photo is still attached to the next Send, the app can repeat the import when the person expects an edit. |
| Run import and Apply automatically from one Send | Saves a tap for adaptations like “halve the quantities.” The app could keep the imported recipe and retry the edit alone. | Adds a second point of failure and more waiting. If Apply fails, the app needs to explain partial success, keep the recipe and instruction, and offer recovery. The edit only sees the extracted recipe, so it may lack details from the original webpage or photo. |
| Send instructions to the photo parser with the image | Lets the parser act on details visible in the image, such as “use the handwritten recipe on the left,” in one call. | Requires a backend contract change and gives photos a capability the existing link importer does not have. The chosen flow handles source imports consistently using the current endpoints. |

### Where to show progress

The author chose to collapse the tray and put the egg timer over the dimmed form. The person can see where the result will appear while the overlay prevents edits during replacement. A long wait temporarily blocks form interaction. On failure, reopening the tray with its original input and the error makes the next action clear.

| Alternative | Benefit | Reason it was ruled out |
| --- | --- | --- |
| Show the timer inside the tray | Keeps progress and errors in the same place as the submitted input. | Covers more of the form during processing and makes the transition to reviewing the recipe less apparent. |
| Put a small timer at the AI button and leave the form editable | Lets the person continue manual work during a slow request. | A small indicator is easier to miss. The app would need to hold the result for review when the person edits the form while waiting, or risk overwriting those changes. |

## Detailed Implementation Plan

### Target files

1. [`app/(logged-in)/recipe/add-options.tsx`](<app/(logged-in)/recipe/add-options.tsx>) — modify. Replace the separate Link, Photo, Voice, and **Type it in** rows with one primary **Add a recipe** row. Open the existing add route with `openAi=1` at any weekly usage level. Keep **Continue draft**, the eligible **From a cookbook** action, the weekly usage banner, and cookbook permission handling. Move the tour spotlight to **Add a recipe**. Remove the old paywall-on-entry handler and the retired rows’ presentation.
2. [`app/(logged-in)/recipe/add.tsx`](<app/(logged-in)/recipe/add.tsx>) — modify. Read `openAi` once to expand the tray for a blank recipe. Keep the tray collapsed for the existing copy handoff through `recipeToAdd` and the explicit `continueDraft` path. Share the tray controller and presentation with Edit. Pass a stable screen identity and read live values from `RecipeFormHandle` immediately before submission, including when the default form is empty. Use the existing supplied-values mechanism on `RecipeForm` to show accepted results. Preserve create, draft-on-leave, invalid-initial-payload, and tour-completion behavior. Present the existing form tour guide once the tray closes and the form is available, avoiding overlapping overlays. Save the actual form values when leaving. The transient tray input is separate from the saved recipe draft.
3. [`app/(logged-in)/recipe/[id]/edit.tsx`](<app/(logged-in)/recipe/[id]/edit.tsx>) — modify. Open with the tray collapsed. Replace the prompt-only handlers with the same controller and presentation used on Add. Use the selected recipe ID and cookbook as the request identity. When the user accepts a result, update editable form values while preserving the saved recipe’s identity and other metadata through the existing update path. Keep the existing behavior for missing recipes and manual saves.
4. [`components/recipe/RecipeAiEditDialog.tsx`](components/recipe/RecipeAiEditDialog.tsx) — modify in place. Turn the shared dialog into the tray and progress presentation so both routes get the same behavior. Keep the existing bottom-right AI control and editable speech field. Give the tray a visible close control for returning to the form. Use the placeholder “Describe a recipe or paste a recipe link.” Show the detected source label and offer a choice when several links are detected. Add photo attachment from the camera or library, a removable preview, and **Import photo**, **Import link**, or **Send** as appropriate. Picking or dictating input creates no request. Handle picker and microphone cancellation or permission errors in the tray. Keep typed text when starting dictation, let the user edit the transcript, and stop recognition when the tray closes or the route leaves. Use the existing image picker permissions and the selected app language for speech. Render the existing `EggTimer` over the dimmed form during a request. Keep form fields outside touch and screen-reader focus while the tray or timer is active, keep controls above the keyboard and safe area, and announce progress, result, or error. Reopen the tray on failure and restore focus for review on success. Keep the bottom-right button openable at the weekly cap.
5. `hooks/useRecipeAiTray.ts` — create. Own the composer input, attachment, selected URL, validation messages, progress, request identity, and any completed result awaiting replacement confirmation. Use `useInFlightAction` to block duplicate submissions and snapshot the chosen source and live form when sending. Recheck the current local week and subscription at Send. Empty or invalid input and weekly-limit failures stay in the tray and start no request. Show separate messages for an API rate limit, a timeout, and a failed import or edit. A route that closes or changes recipe or cookbook identity discards late results and does not write to the form or draft.

   For an accepted Send, collapse the tray, clear the keyboard, and dispatch exactly the operation described by the button. A photo or URL is passed alone to its import mutation. A text-only instruction uses `formInputsToAiRecipeDto` with the live form snapshot, and only the instruction goes in the prompt field. Use `recipeToAddToFormInputs` or `updateDtoToFormInputs` to map the result. Reject an unusable result as an error. A successful source result clears the entire composer. On a pristine empty form, show the imported result directly. On a saved recipe or a new form with existing content or unsaved edits, present **Replace form** and **Keep current recipe** before changing values. Keeping the current recipe dismisses the result and leaves the form intact. On request failure, restore all original input and the error. Saving the recipe remains a separate form action.
6. [`hooks/queries/useRecipesQuery.ts`](hooks/queries/useRecipesQuery.ts) — modify. Make website, social, and image import mutations return their typed recipe result to the calling tray. Remove their writes to `recipeToAdd` and retire the voice-only mutation. Text and dictation share the existing Apply mutation. Remove the old full-screen import delays from these mutations so the tray follows the actual request. Keep API failure kinds and the existing rule of one local weekly count increment for each successful API response. Confirmation and save do not increment it again. Avoid automatically retrying these requests and keep the existing API wrappers and timeouts. The public voice parsing endpoint and client method remain available to existing callers.
7. [`utils/recipeImportUrl.ts`](utils/recipeImportUrl.ts) — modify. Extract HTTP and HTTPS URL candidates from pasted text, including links surrounded by ordinary punctuation. Preserve the actual query string and use the parsed hostname for classification. Deduplicate matching candidates and preserve their order. Return the source label and whether the URL is a website, a supported social import, or a YouTube link outside Shorts. Reuse the existing host-suffix and Shorts checks. A detected website is a candidate import, with success determined by the server. A recognizable invalid or unsupported link gets a local message when selected as the import source.
8. `utils/recipeAiInput.ts` — create. Resolve a single operation from the attachment, text, and detected links. A photo wins when attached. Without a photo, use the sole detected link or the explicit selection when several links are present. Require the person to choose when there are multiple distinct links and no selection. If there is no source, use trimmed text as the instruction, subject to the existing 2,000-character Apply limit. Never fall back to a text prompt on invalid link selection or failed import. Return the source and reason needed for the correct button label and the before-Send notice. Reset a link selection if its candidate disappears.
9. [`app/(logged-in)/recipe/select-url.tsx`](<app/(logged-in)/recipe/select-url.tsx>) — remove. The tray replaces the dedicated website URL entry.
10. [`app/(logged-in)/recipe/add-social-import.tsx`](<app/(logged-in)/recipe/add-social-import.tsx>) — remove. The tray detects social links and uses the existing video import behavior.
11. [`app/(logged-in)/recipe/add-photo.tsx`](<app/(logged-in)/recipe/add-photo.tsx>) — remove. The camera and photo library actions move into the tray and upload only on Send.
12. [`app/(logged-in)/recipe/add-voice.tsx`](<app/(logged-in)/recipe/add-voice.tsx>) — remove. On-device dictation moves into the shared editable prompt field.
13. [`components/recipe/SupportedRecipeSites.tsx`](components/recipe/SupportedRecipeSites.tsx) — remove. The component’s sole caller was the dedicated URL screen. The tray shows an individual source label on detection.
14. [`i18n/en.ts`](i18n/en.ts) — modify. Define the **Add a recipe** row, composer actions, link-aware placeholder, source labels, source-only notices, link chooser, processing labels, replacement confirmation, permissions, quota and request errors, and accessibility text. Update the getting-started copy to point to **Add a recipe** and explain that the form supports manual entry. Remove copy used only by the retired screens and the old **Type it in** row. Keep the existing Shorts wording and follow-up instructions clear about when typed text is skipped.
15. [`i18n/fr.ts`](i18n/fr.ts) — modify. Add the equivalent French copy and remove the same retired keys.
16. [`i18n/ko.ts`](i18n/ko.ts) — modify. Add the equivalent Korean copy and remove the same retired keys.
17. [`utils/recipeImportUrl.test.ts`](utils/recipeImportUrl.test.ts) — extend. Cover a link embedded in a sentence, surrounding punctuation, repeated and distinct links, preserved query parameters, invalid and unsupported URLs, domain lookalikes, and the website, social, and Shorts routes.
18. `utils/recipeAiInput.test.ts` — create. Verify routing for typed and dictated text, mixed inputs, photo precedence, removing a photo, multiple links with and without a selection, invalid links, empty input, and the prompt length boundary. Assert that an import operation contains only the selected photo or URL.
19. [`docs/features/adding-a-recipe.md`](docs/features/adding-a-recipe.md) — modify. Document the new primary entry, how to enter a recipe by hand from the same form, operation priority, link detection, quota timing, progress and recovery, draft separation, and the copy flow’s remaining `recipeToAdd` handoff.
20. [`hooks/useGettingStartedScreenTour.ts`](hooks/useGettingStartedScreenTour.ts) — modify. Rename the options guide’s manual-row anchor to reflect its new target, **Add a recipe**. Keep the existing tour phases and completion behavior.
21. [`docs/features/getting-started-tour.md`](docs/features/getting-started-tour.md) — modify. Update the recipe options spotlight and explain when the form guide appears after the tray closes.

The implementation reuses the existing backend routes, generated types, persisted store shape, visual assets, form mappers, and native permissions. Server-side daily rate limits remain in effect for the same requests.

### Verification Plan

- Run `npm test`, `npm run lint`, `npm run check:i18n`, `npm run format:check`, and the local TypeScript compiler with `--noEmit`. Check that the removed route names and locale keys have no live references and that Expo Router starts on both platforms.
- On iOS and Android dev builds, test that **Add a recipe** opens the blank form with the tray expanded, gives an immediate link-paste cue, and lets the user close the tray for manual entry. Verify the tray starts collapsed on draft continuation, cookbook copy, and Edit. Test dictation transcript review, camera and library selection, attachment removal, and keyboard and Android Back behavior. Verify denied permissions and picker cancellation leave existing text and the form intact. Check screen-reader focus, large text, dark mode, and reduced motion through open, running, failed, and completed states.
- Inspect requests for a website, social or Shorts link, unsupported YouTube URL, photo, and typed or dictated prompt. Check mixed inputs before and after submission. A photo with a link and text sends only the image. A link with text sends only the URL and the applicable video flag. A source failure sends no follow-up operation. Multiple unique links require a selection. A successful import clears all tray input.
- Trigger a slow response, double Send, timeout, API rate limit, and failed parse. Confirm that the timer and button transition correctly, that failures restore the original composer, and that a late result cannot apply after navigation. Verify the last available weekly use, a capped free account, a new local week, and a Pro account. Check that opening the tray sends no request and that successful requests count once.
- Try importing over unsaved edits and over an existing saved recipe. Exercise both confirmation choices and check the form, recipe identity, and explicit Save. Verify manual entry, draft continuation across restart, copy between cookbooks, viewer permissions, and completion of the getting-started tour.

*Drafted with EGM*
