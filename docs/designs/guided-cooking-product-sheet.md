# Guided cooking

**Shared Cookbook · Draft product sheet**

## Who it helps

A cook making a recipe for the first time has the phone propped up, a pan on the stove, and hands they can only occasionally spare. They need to see what to do now, what to get ready next, and which timer is about to finish. A returning cook should still be able to scan the whole recipe from View Recipe.

## The first version

Offer **Start cooking** in View Recipe. It opens an optional focused Cook Mode at the current serving scale. If there is a saved session, offer **Resume cooking** and show where the cook left off. Recommend keeping the screen awake while this view is active, with the existing **Keep screen on** control still available when reading the full recipe.

| Moment                 | Product behavior                                                                                                                                                                                                                                                       |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Glance at the counter  | Read the current step and position, such as “Step 3 of 8,” in large type. See a short next-step preview and any active timers. Keep the original instruction and its photo accessible.                                                                                 |
| Check how much to add  | Show a step-specific amount when the recipe clearly gives one. **Ingredients** opens the full scaled list in one tap and returns to the same step. Label recipe-wide amounts so a divided ingredient is easy to recognize.                                             |
| Move around            | **Previous**, **Done & next**, and **All steps** are labeled, large tap targets. Inspect or jump to any step freely. Visiting a step does not mark earlier steps done. Completion is reversible and reflects the same session in View Recipe.                          |
| Start and check timers | A clear duration offers a direct action such as **Start 8 min timer**. A manual timer handles a range, a missing duration, or an additional task. Show labels and remaining times across steps. Let the cook acknowledge elapsed timers and stop a timer deliberately. |
| Get interrupted        | Return to the current step, check-offs, serving scale, and timer state after briefly leaving or reopening the app. Surface timers that finished while away. Aim for background and lock-screen alerts, with clear feedback when alerts are unavailable.                |
| Finish or take a break | Back returns to View Recipe with the session resumable. An explicit finish action ends the session when the cook is ready. If timers are active, let the cook see them and decide what to do before ending.                                                            |

## What the assistant does

A labeled **Ask the assistant** control uses the existing egg timer character. A compact panel shows which step the question refers to and offers short, actionable help. Use the existing resting, thinking, and writing poses where they clarify the interaction. The reply is secondary to the recipe and can be dismissed without changing the current step.

- For “What does fold in mean?” explain the movement and what to look for.
- For “My sauce is too thin,” use the current step and recipe context. Ask a brief question if the right advice depends on what has already been added. State uncertainty when the cause is unclear.
- The cook controls the recipe, serving scale, step completion, and timers directly. An answer can suggest an action, and the cook chooses whether to take it. If AI is slow or unavailable, the recipe, controls, and running timers stay usable.

## Scope and success

Start with one active recipe at a time, multiple timers within that recipe, and optional text help. Validate the core cooking experience with AI turned off. Leave voice, camera help, and cross-device handoff for later.

Run a counter-height usability test with a first-time recipe, divided ingredients, two overlapping timers, and a simulated phone call. Compare with View Recipe as it works today. Observe whether cooks can read what to do from their usual counter position, find the right scaled amount without losing their place, run a second timer while the first is active, and resume at the same step after returning. Record wrong-quantity picks, unexpected check-offs, missed timer states, and extra taps. Test help separately by checking whether cooks can follow a short answer and immediately return to the recipe.

## Decisions to settle

- Keep-awake behavior on entry and how to distinguish **Start cooking** from **Keep screen on**.
- What qualifies an amount for inline display and how an active session handles serving-scale changes.
- Background alert expectations, session lifetime, and what happens if the saved recipe is edited during cooking.
- Whether troubleshooting ships with technique explanations or follows after the core experience, and who gets access to AI help.

See the [working brainstorm](../../concepts_brief.md) for alternatives and trade-offs.
