# Guided cooking from View Recipe

- **Author** Brett
- **Date** 2026-12-21
- **Status** EGM working hypothesis for discussion. Independent Goldfish review is pending.

## Overview

A cook with messy hands and a phone on the counter can lose their place just by scrolling to check a quantity. A single-step screen has its own failure mode. It can hide the rest of the recipe while the cook is juggling a sauce, an oven timer, and prep for the next step. The product should make the current instruction easy to read and the rest of the recipe easy to reach, with both views returning the cook to the same place.

**Working hypothesis.** Offer an optional focused Cook Mode from View Recipe. Show the original current step, a preview of what comes next, and shortcuts to the full scaled ingredients, all steps, and running timers. Reuse the egg timer character as the entry point for optional help with the step or a cooking problem.

## Alternatives weighed

| Direction                                                                            | Where it works                                                                                                                          | Strongest objection                                                                                                                                                                   |
| ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Enhance View Recipe with a highlighted step, ingredient shortcut, and timer controls | Familiar to cooks who scan or jump around. Quickest way to help without teaching a new view.                                            | A long recipe still competes for attention. A sticky toolbar can take up scarce room, and the cook still needs to scroll back to the instruction.                                     |
| Offer focused Cook Mode alongside View Recipe                                        | A propped-up phone can show one readable instruction, large controls, and live timers. First-time cooks get an obvious place to resume. | A rigid wizard makes prep and parallel tasks harder. The focused view earns its place only if viewing ingredients, jumping to any step, and returning to the recipe are easy.         |
| Put the assistant in charge of a conversational walkthrough                          | A beginner can describe what they see and ask an imprecise question without knowing culinary terms.                                     | Routine turns waste attention and introduce delays. The cook would have to trust the assistant to track state and reproduce the recipe accurately. Use conversational help on demand. |

**Recommendation.** Start with focused Cook Mode. Keep direct access to the full recipe and shared progress. If first-time cooks repeatedly exit just to see context, test the enhanced View Recipe direction before adding more controls to the focused view.

## Analysis

- **Look ahead without losing your place.** Show the current step and the next step label or opening line. An all-steps list shows completion and supports jumps in either direction. Jumping to a step leaves earlier steps as they were. Use large taps with clear labels and allow text to reflow for longer steps and larger text settings.
- **An ingredient shortcut must earn trust.** Keep the full scaled ingredient list one tap away. In-line quantities help when the source clearly gives a step-specific amount. A recipe-wide quantity can be wrong for this step when butter or stock is divided across components. Preserve wording like “half,” “divided,” and “to taste.” If a step only says “add the butter,” show a recipe-wide reference with its section or open the list.
- **Timers need to outlive the step.** Starting a timer is a direct action. Label timers by task, show more than one running timer, and keep them visible when the cook moves around. Use an explicit duration from the recipe when its meaning is clear. For a range or several durations, let the cook choose a duration. Offer a manual timer for cues like “until golden.” Expiry prompts the cook to check the food.
- **Remember two kinds of progress.** The step being viewed and the steps marked done can diverge. After a call or an app restart, recover both along with scale and timer status. An elapsed timer remains visible until acknowledged. If the recipe changes mid-session, preserve the cook’s place in the version they started with for that session, subject to product approval.
- **Give the character a job.** Use the resting pose for the labeled help entry, thinking while a reply is pending, and writing when presenting help if that pose reads clearly. Keep motion brief and optional. Explain “fold in” with a concrete motion. For a thin sauce, use the recipe to narrow causes and ask a short follow-up when the answer depends on what is already in the pan. Keep the step and timers easy to get back to.
- **Keep cooking through a poor connection.** For a recipe already available on the device, steps, quantities, progress, and timers should keep working with AI unavailable. Network-dependent help can show a short availability message and return the cook to the step.

## Goals and scope

Guide a first-time cook through one saved recipe, with quick access to ingredients, visible timers for overlapping tasks, and a clear place to resume. Keep the original order and wording available and allow experienced cooks to move freely.

Defer voice control, photo diagnosis, automatic step advancement, generated rewrites of directions, and coordinating multiple recipes. Try the glance-and-tap flow with a phone propped up before deciding whether hands-free input warrants the added complexity.

## Decisions before technical planning

1. **Cook Mode entry and naming.** Recommend “Start cooking” or “Resume cooking” from View Recipe and “Keep screen on” for the separate display preference. Confirm whether entering the focused view should enable keep-awake automatically.
2. **Ingredient detail.** Decide how often current recipe directions contain explicit quantities or unambiguous matches. Test divided ingredients and distinct sections before promising coverage for in-step quantities.
3. **Timers and recovery.** Confirm the timer alert promise for lock screen and background, the state shown when alerts are disabled, and how long a cooking session should stay resumable. Review whether a cook needs parallel recipes soon enough to change the initial scope.
4. **Assistant launch boundary.** Decide whether to ship focused cooking before AI help, and whether the first help release should include troubleshooting or start with recipe and technique explanations. Set an access and usage policy for cooking help.
5. **Mid-session recipe changes.** Confirm the proposed behavior of cooking against the version already in use until the session ends, then test how cooks interpret updated recipes and when they want to switch.

See the [draft product sheet](docs/designs/guided-cooking-product-sheet.md) for the proposed first-release experience and validation scenarios.
