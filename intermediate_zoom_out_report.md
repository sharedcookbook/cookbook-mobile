# EGM Stage 8 · Intermediate Zoom Out

All required inputs were accessible. No false compromise detected.

- **IZ1 · Major.** Under **Processing feedback**, “keep the form visible and inactive” also needs to cover Save in the navigation header and work started before the tray opened. `RecipeForm` owns header Save and its independent field image uploads. Add it to the implementation scope, coordinate busy state across those operations, and test pending replacement as well as request processing. [RecipeForm](components/recipe/RecipeForm.tsx)
- **IZ2 · Scope check.** The single-operation design fits the existing backend interfaces. Keep the empty-form Apply acceptance check. Reuse the current typed video flag, multipart photo conversion, form mappers, quota calculation, submit guard, and timer. The missing endpoint and error table can be addressed in the mobile design. Separate specific errors where they change a user’s recovery. [Drafting routes](../SharedCookbook/src/Web/Endpoints/RecipeDrafting.cs) · [Mobile API errors](services/api/apiProblem.ts)
- **IZ3 · Scope check.** Clarify local allowance accounting and upgrade access, confirm the shorter dictation limit, and specify how to protect photos on edited direction steps before considering backend step IDs. An alternate slow-wait UI and retaining unused text are optional changes to the selected interaction.
