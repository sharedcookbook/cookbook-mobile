import { describe, expect, it } from "vitest"
import { findRecipeLinks } from "./recipeImportUrl"

describe("recipe tray link detection", () => {
  it("retains the query and fragment inside outer punctuation", () => {
    const result = findRecipeLinks("Use (https://example.com/r?x=1&y=2#steps) please")
    expect(result.links.map((link) => link.url)).toEqual(["https://example.com/r?x=1&y=2#steps"])
    expect(result.hasInstructions).toBe(true)
  })

  it("keeps malformed links and disabled links visible", () => {
    const result = findRecipeLinks(
      "https:/example.com ftp://example.com https://youtube.com/watch?v=1",
    )
    expect(result.links.map((link) => link.status)).toEqual([
      "invalid",
      "unsupported",
      "shortsOnly",
    ])
    expect(result.hasInstructions).toBe(false)
  })

  it("deduplicates only the same link and preserves candidate order", () => {
    const result = findRecipeLinks(
      "https://EXAMPLE.com/a https://example.com/a https://example.com/a?x=1",
    )
    expect(result.links).toHaveLength(2)
    expect(result.links[1].url).toBe("https://example.com/a?x=1")
  })
})
