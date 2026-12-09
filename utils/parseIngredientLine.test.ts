import { describe, expect, it } from "vitest"
import { scaleIngredientLine } from "@/utils/parseIngredientLine"

describe("scaleIngredientLine", () => {
  it("returns the original line at 1×", () => {
    expect(scaleIngredientLine("  2 cups flour  ", 1)).toBe("  2 cups flour  ")
    expect(scaleIngredientLine("salt to taste", 1)).toBe("salt to taste")
  })

  it("doubles a quantity, unit, and the words that follow", () => {
    expect(scaleIngredientLine("2 cups all-purpose flour, sifted", 2)).toBe(
      "4 cups all-purpose flour, sifted",
    )
    expect(scaleIngredientLine("1/2 tsp vanilla", 2)).toBe("1 tsp vanilla")
    expect(scaleIngredientLine("1½ sticks butter", 2)).toBe("3 sticks butter")
    expect(scaleIngredientLine("1 1/2 sticks butter", 2)).toBe("3 sticks butter")
    expect(scaleIngredientLine("3 large eggs", 2)).toBe("6 large eggs")
    expect(scaleIngredientLine("200 g chicken", 2)).toBe("400 g chicken")
    expect(scaleIngredientLine("15 millilitres milk", 2)).toBe("30 millilitres milk")
    expect(scaleIngredientLine("1 pinch salt", 2)).toBe("2 pinches salt")
    expect(scaleIngredientLine("1 scoop protein powder", 2)).toBe("2 scoops protein powder")
  })

  it("halves and keeps the singular unit at one or below", () => {
    expect(scaleIngredientLine("2 cups flour", 0.5)).toBe("1 cup flour")
    expect(scaleIngredientLine("1 cup flour", 0.5)).toBe("1/2 cup flour")
    expect(scaleIngredientLine("1 tbsp butter", 0.5)).toBe("1/2 tbsp butter")
  })

  it("scales ranges and hedges", () => {
    expect(scaleIngredientLine("2-3 tbsp milk", 2)).toBe("4-6 tbsp milk")
    expect(scaleIngredientLine("1/2 to 1 cup broth", 2)).toBe("1 to 2 cups broth")
    expect(scaleIngredientLine("about 1 cup broth", 2)).toBe("about 2 cups broth")
    expect(scaleIngredientLine("1 heaping tablespoon sugar", 2)).toBe("2 heaping tablespoons sugar")
    expect(scaleIngredientLine("a pinch of salt", 2)).toBe("2 pinches of salt")
  })

  it("leaves lines it cannot scale as written", () => {
    expect(scaleIngredientLine("salt to taste", 2)).toBe("salt to taste")
    expect(scaleIngredientLine("butter for the pan", 2)).toBe("butter for the pan")
    expect(scaleIngredientLine("1 (14 oz) can chickpeas", 2)).toBe("1 (14 oz) can chickpeas")
    expect(scaleIngredientLine("1 cup plus 2 tablespoons", 2)).toBe("1 cup plus 2 tablespoons")
    expect(scaleIngredientLine("1-inch piece of ginger", 2)).toBe("1-inch piece of ginger")
    expect(scaleIngredientLine("1 to taste", 2)).toBe("1 to taste")
    expect(scaleIngredientLine("juice of 1 lemon", 2)).toBe("juice of 1 lemon")
  })

  it("scales lines written in French or Korean", () => {
    expect(scaleIngredientLine("2 tasses de farine", 2)).toBe("4 tasses de farine")
    expect(scaleIngredientLine("1 c. à soupe d'huile", 2)).toBe("2 c. à soupe d'huile")
    expect(scaleIngredientLine("1 pincée de sel", 2)).toBe("2 pincées de sel")
    expect(scaleIngredientLine("2컵 밀가루", 2)).toBe("4 컵 밀가루")
    expect(scaleIngredientLine("1큰술 간장", 2)).toBe("2 큰술 간장")
  })

  it("keeps a period that was attached to the unit", () => {
    expect(scaleIngredientLine("2 tsp. vanilla", 2)).toBe("4 tsp. vanilla")
  })
})
