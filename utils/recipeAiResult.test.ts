import { describe, expect, it, vi } from "vitest"
import { draftFingerprint, hasEditableValues, isUsableRecipeResult } from "./recipeAiResult"
import { recipeLikeToFormInputs } from "./recipeFormMappers"

vi.mock("@/i18n", () => ({ translate: (key: string) => key }))

const blank = recipeLikeToFormInputs({ title: "" })

describe("recipe AI results", () => {
  it("rejects a title-only import", async () => {
    expect(await isUsableRecipeResult({ ...blank, title: "Carrot soup" }, true)).toBe(false)
  })

  it("accepts an untitled draft with a real direction", async () => {
    const draft = { ...blank, directions: [{ text: "Chop the carrots.", image: null }] }
    expect(await isUsableRecipeResult(draft, true)).toBe(true)
  })

  it("ignores empty rows when comparing partial results", () => {
    expect(draftFingerprint({ ...blank, directions: [{ text: " ", image: null }] })).toBe(
      draftFingerprint(blank),
    )
  })

  it("recognizes zero times, false flags, and direction photos as content", () => {
    expect(hasEditableValues(blank)).toBe(false)
    expect(hasEditableValues({ ...blank, preparationTimeInMinutes: 0 })).toBe(true)
    expect(hasEditableValues({ ...blank, isVegan: false })).toBe(true)
    expect(hasEditableValues({ ...blank, directions: [{ text: "", image: "photo" }] })).toBe(true)
  })

  it("recognizes clearing a field as an effective edit", () => {
    expect(draftFingerprint({ ...blank, preparationTimeInMinutes: 20 })).not.toBe(
      draftFingerprint(blank),
    )
  })
})
