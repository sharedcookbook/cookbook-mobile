import {
  getRecipeMadeCooldownEndsAt,
  isRecipeMadeCooldownActive,
  setRecipeMadeCooldown,
} from "@/utils/recipeMadeCooldown"
import { useCallback, useEffect, useState } from "react"

export function useRecipeMadeCooldown(recipeId: string) {
  const [storedEndsAt, setStoredEndsAt] = useState<number | null>(null)
  const cooldownEndsAt = recipeId ? storedEndsAt : null

  const refresh = useCallback(async () => {
    if (!recipeId) return
    setStoredEndsAt(await getRecipeMadeCooldownEndsAt(recipeId))
  }, [recipeId])

  useEffect(() => {
    if (!recipeId) return
    let cancelled = false
    void getRecipeMadeCooldownEndsAt(recipeId).then((endsAt) => {
      if (!cancelled) setStoredEndsAt(endsAt)
    })
    return () => {
      cancelled = true
    }
  }, [recipeId])

  const recordCooldown = useCallback(async () => {
    if (!recipeId) return
    const endsAt = await setRecipeMadeCooldown(recipeId)
    setStoredEndsAt(endsAt)
  }, [recipeId])

  return {
    canRecordMade: !isRecipeMadeCooldownActive(cooldownEndsAt),
    cooldownEndsAt,
    recordCooldown,
    refresh,
  }
}
