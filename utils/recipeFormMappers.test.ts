import { describe, expect, it } from "vitest"
import type { RecipeDetail } from "@/types/recipe"
import { recipeDetailToRecipeToAdd } from "@/utils/recipeFormMappers"

describe("recipeDetailToRecipeToAdd", () => {
  it("copies the recipe content and leaves the made count behind", () => {
    const recipe = {
      id: "recipe-1",
      title: "Chili",
      author: "Sam",
      isAuthor: false,
      summary: "Weeknight",
      madeCount: 4,
      servings: 6,
      images: [{ name: "https://cdn.example/chili.jpg", ordinal: 1 }],
      directions: [{ text: "Simmer", ordinal: 1, image: null }],
      ingredientSections: [
        {
          title: "",
          ordinal: 1,
          ingredients: [{ name: "beans", optional: false, ordinal: 1 }],
        },
      ],
    } as RecipeDetail

    const copy = recipeDetailToRecipeToAdd(recipe)

    expect(copy.title).toBe("Chili")
    expect(copy.summary).toBe("Weeknight")
    expect(copy.servings).toBe(6)
    expect(copy.images).toEqual([{ name: "https://cdn.example/chili.jpg", ordinal: 1 }])
    expect(copy.directions[0]?.text).toBe("Simmer")
    expect(copy.ingredientSections[0]?.ingredients[0]?.name).toBe("beans")
    expect(copy).not.toHaveProperty("madeCount")
    expect(copy).not.toHaveProperty("author")
    expect(copy).not.toHaveProperty("id")
  })
})
