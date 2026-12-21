import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { useUiStore } from "./uiStore"
import { claimWeeklyImport, settleWeeklyImport } from "./recipeAiAllowance"

vi.mock("@/stores/persistStorage", () => ({
  zustandPersistStorage: { getItem: () => null, setItem: vi.fn(), removeItem: vi.fn() },
}))

function lastFreeSlot() {
  useUiStore.setState({ weeklyImportCount: 4, weeklyImportWeekStart: "2026-12-14" })
  const token = claimWeeklyImport(false)
  if (typeof token !== "symbol") throw new Error("Expected the last use to be available")
  return token
}

describe("shared recipe AI allowance", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 20, 12))
  })
  afterEach(() => vi.useRealTimers())

  it("blocks a second claim and counts the delivered result once", () => {
    const token = lastFreeSlot()
    expect(claimWeeklyImport(false)).toBe("reserved")
    settleWeeklyImport(token, true)
    settleWeeklyImport(token, true)
    expect(useUiStore.getState().weeklyImportCount).toBe(5)
    expect(claimWeeklyImport(false)).toBe("spent")
  })

  it("lets another form claim a released reservation", () => {
    const token = lastFreeSlot()
    settleWeeklyImport(token, false)
    const next = claimWeeklyImport(false)
    expect(typeof next).toBe("symbol")
    if (typeof next === "symbol") settleWeeklyImport(next, false)
  })

  it("does not charge a new week for a result from the previous week", () => {
    const old = lastFreeSlot()
    vi.setSystemTime(new Date(2026, 11, 21, 12))
    const next = claimWeeklyImport(false)
    if (typeof next !== "symbol") throw new Error("Expected a new week reservation")
    settleWeeklyImport(next, true)
    settleWeeklyImport(old, true)
    expect(useUiStore.getState().weeklyImportCount).toBe(1)
    expect(useUiStore.getState().weeklyImportWeekStart).toBe("2026-12-21")
  })
})
