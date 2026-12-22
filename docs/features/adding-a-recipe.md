# Adding a recipe

From a cookbook, choose **Add a recipe** to open the blank form. In the bottom-right corner, the egg timer lifts its pencil and asks **Need a hand?** Tap the egg or its speech bubble to open the assistant, then tap the text field when you want the keyboard. Touching or scrolling the form tucks the greeting away and leaves the egg in reach. Drag the egg to move it until you leave the form. **Continue draft**, **From a cookbook**, and Edit show the tucked-away egg from the start. Saving is always an explicit form action.

## Using the tray

- Type, paste a recipe link, or attach a photo from the camera or library. If your keyboard offers dictation, you can use it to enter editable text. The app requests camera or library access only when you choose the corresponding action.
- A small site icon in the text box identifies a detected link. Tap it to choose when several links are present. The tray blocks unsupported links. An attached photo takes priority over links and text.
- Use **Send as text** if a URL is part of an instruction. Apply receives the instruction and form snapshot without opening the URL.
- Review your text before submitting. It stays editable when it exceeds the 2,000-character limit. Source imports send the selected photo or URL only.
- The assistant greets you with its pencil ready when the tray opens. While it works, the tray collapses and the thinking pose appears where you last placed the assistant. The lower dial turns and the assistant occasionally scratches its head. The form stays visible and editable. When resting, the assistant occasionally blinks or yawns. Reduce Motion keeps the poses still.
- The assistant shows **Done!** when it updates the form. If you edit while AI is running, tap the assistant when its result is ready to review before replacing your work. A usable source import also asks before replacing an existing or prefilled form. On failure, the assistant shows what happened next to your original input in the reopened tray.

Each submission selects one drafting operation. The existing backend endpoints accept URL, image, or Apply inputs. The app sends the text from the tray when you choose Send. Apply and the import endpoints return form values without saving a recipe.

## Drafts and copies

**Continue draft** appears when there is a saved draft with content. It opens the newest one across your cookbooks in the cookbook where it was started. There is one locally persisted draft per cookbook. Leaving an unfinished recipe saves it if the cookbook has no draft or if you continued that draft. Starting, copying, or saving a separate recipe preserves an existing draft. Saving a continued draft removes it. Edit forms do not create drafts.

**From a cookbook** is available when there is another cookbook to copy from and you can contribute to the destination. The copy flow hands the selected recipe to Add through the transient `recipeToAdd` slot. The imported source remains unchanged. Do not use this slot for tray results. Apply and source imports return to the same open form.

## Weekly allowance

Free accounts share five local weekly uses. The app reserves a slot before sending and counts one use when it applies a usable result or makes it available for review. An unchanged Apply response, an unusable result, or a response abandoned before delivery costs no local use. Keeping the current recipe after a usable import clears the tray and keeps the one use already counted.

The weekly cap is checked on submission. **Upgrade to Pro** opens the existing paywall without clearing the tray. Back, purchase, and restore return to the same input. The user submits explicitly. The backend daily drafting limits are separate.

The old photo, voice, and URL routes now return to the recipe options or cookbook list. Opening one does not start an import.

## Code

- [useRecipeAiTray](../../hooks/useRecipeAiTray.ts) owns submission, form ownership, result acceptance, and quota settlement.
- [RecipeAiEditDialog](../../components/recipe/RecipeAiEditDialog.tsx) renders the tray and handles camera and library selection. [RecipeAssistant](../../components/recipe/RecipeAssistant.tsx) renders the mascot poses and animations.
- [UI store](../../stores/uiStore.ts) keeps draft values and completed use counts. [Weekly reservations](../../stores/recipeAiAllowance.ts) stay in memory.
- [Implementation design](../designs/adding-recipes-with-ai.md) covers API contracts and staging checks.
