import {
  getCurrentWeekKey,
  getEffectiveWeeklyImportCount,
  WEEKLY_IMPORT_LIMIT,
  useUiStore,
} from "./uiStore"

const reservations = new Map<symbol, { week: string; isPro: boolean }>()

export function claimWeeklyImport(isPro: boolean): symbol | "spent" | "reserved" {
  const week = getCurrentWeekKey()
  const { weeklyImportCount, weeklyImportWeekStart } = useUiStore.getState()
  const used = getEffectiveWeeklyImportCount(weeklyImportCount, weeklyImportWeekStart)
  if (!isPro && used >= WEEKLY_IMPORT_LIMIT) return "spent"
  const held = [...reservations.values()].filter(
    (entry) => entry.week === week && !entry.isPro,
  ).length
  if (!isPro && used + held >= WEEKLY_IMPORT_LIMIT) return "reserved"

  const token = Symbol()
  reservations.set(token, { week, isPro })
  return token
}

export function settleWeeklyImport(token: symbol, delivered: boolean) {
  const entry = reservations.get(token)
  reservations.delete(token)
  const week = getCurrentWeekKey()
  if (!entry || !delivered || entry.week !== week) return
  const { weeklyImportCount, weeklyImportWeekStart } = useUiStore.getState()
  useUiStore.setState({
    weeklyImportCount: getEffectiveWeeklyImportCount(weeklyImportCount, weeklyImportWeekStart) + 1,
    weeklyImportWeekStart: week,
  })
}
