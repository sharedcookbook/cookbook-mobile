import type { RecipeFormInputs } from "@/components/recipe/RecipeForm"
import { hasDraftContent } from "@/utils/recipeDraftHelpers"
import { formInputsToAiRecipeDto } from "@/utils/recipeFormMappers"
import { recipeSchema } from "@/validators/recipeSchema"

const draftSchema = recipeSchema.omit(["title"])

export function draftFingerprint(values: RecipeFormInputs) {
  return JSON.stringify({
    ...formInputsToAiRecipeDto(values),
    directions: values.directions
      .filter((step) => step.text.trim() || step.image)
      .map(({ text, image }) => ({ text: text.trim(), image: image || null })),
  })
}

export function hasEditableValues(values: RecipeFormInputs) {
  return (
    hasDraftContent(values) ||
    Object.values(formInputsToAiRecipeDto(values)).some(
      (value) => typeof value === "boolean" || typeof value === "number",
    )
  )
}

export async function isUsableRecipeResult(values: RecipeFormInputs, imported: boolean) {
  if (typeof values.title !== "string" || values.title.length > 255) return false
  if (!(await draftSchema.isValid(values, { strict: true }))) return false
  return (
    !imported ||
    values.directions.some((step) => step.text.trim()) ||
    values.ingredientSections.some((section) =>
      section.ingredients.some((item) => item.name.trim()),
    )
  )
}
