import type { RecipeFormHandle, RecipeFormInputs } from "@/components/recipe/RecipeForm"
import {
  useApplyRecipeEditFromPromptMutation,
  useImportRecipeFromImageMutation,
  useImportRecipeFromSocialUrlMutation,
  useImportRecipeFromUrlMutation,
} from "@/hooks/queries/useRecipesQuery"
import { useAuthStore } from "@/stores/authStore"
import { claimWeeklyImport, settleWeeklyImport } from "@/stores/recipeAiAllowance"
import { useSubscriptionStore } from "@/stores/subscriptionStore"
import { getEffectiveWeeklyImportCount, useUiStore, WEEKLY_IMPORT_LIMIT } from "@/stores/uiStore"
import { draftFingerprint, hasEditableValues, isUsableRecipeResult } from "@/utils/recipeAiResult"
import { formInputsToAiRecipeDto, recipeLikeToFormInputs } from "@/utils/recipeFormMappers"
import { findRecipeLinks, recipeUrlUsesVideoExtraction } from "@/utils/recipeImportUrl"
import type { ImagePickerAsset } from "expo-image-picker"
import { router, useFocusEffect } from "expo-router"
import { type RefObject, useCallback, useEffect, useRef, useState } from "react"
import { Keyboard } from "react-native"

type Phase = "closed" | "input" | "working" | "review" | "confirm"
type TrayError =
  | "spent"
  | "reserved"
  | "rateLimited"
  | "timeout"
  | "parseFailed"
  | "photoFailed"
  | "linkFailed"
  | "noChanges"
  | "fileTooLarge"

const blocksForm = (phase: Phase) => phase === "input" || phase === "confirm"

export function useRecipeAiTray({
  owner,
  formRef,
  initialOpen = false,
  protectExisting = false,
  onApply,
}: {
  owner: string
  formRef: RefObject<RecipeFormHandle | null>
  initialOpen?: boolean
  protectExisting?: boolean
  onApply: (value: RecipeFormInputs) => void
}) {
  const account = useAuthStore((state) => state.userId)
  const [phase, setPhase] = useState<Phase>(initialOpen ? "input" : "closed")
  const phaseRef = useRef(phase)
  const focus = useRef<symbol | null>(null)
  const pending = useRef<symbol | null>(null)
  const returnToInput = useRef(false)
  const accepted = useRef(false)
  const identity = owner + ":" + account
  const ownerRef = useRef(identity)
  const [prompt, setPrompt] = useState("")
  const [photo, setPhoto] = useState<ImagePickerAsset | null>(null)
  const [selection, select] = useState("")
  const [error, setError] = useState<TrayError>()
  const [replacement, setReplacement] = useState<RecipeFormInputs>()
  const [justApplied, setJustApplied] = useState(false)
  const website = useImportRecipeFromUrlMutation()
  const social = useImportRecipeFromSocialUrlMutation()
  const image = useImportRecipeFromImageMutation()
  const apply = useApplyRecipeEditFromPromptMutation()

  useEffect(() => {
    if (!justApplied) return
    const timeout = setTimeout(() => setJustApplied(false), 4500)
    return () => clearTimeout(timeout)
  }, [justApplied])

  const transition = useCallback((next: Phase) => {
    phaseRef.current = next
    setPhase(next)
  }, [])
  const clear = useCallback(() => {
    setPrompt("")
    setPhoto(null)
    select("")
    setError(undefined)
    setReplacement(undefined)
  }, [])
  useFocusEffect(
    useCallback(() => {
      if (ownerRef.current !== identity) {
        clear()
        accepted.current = false
        returnToInput.current = false
        transition("closed")
        ownerRef.current = identity
      }
      focus.current = Symbol()
      if (returnToInput.current) {
        returnToInput.current = false
        transition("input")
        const usage = useUiStore.getState()
        const capped =
          !useSubscriptionStore.getState().isPro &&
          getEffectiveWeeklyImportCount(usage.weeklyImportCount, usage.weeklyImportWeekStart) >=
            WEEKLY_IMPORT_LIMIT
        setError(capped ? "spent" : undefined)
      }
      return () => {
        focus.current = null
        setJustApplied(false)
        if (pending.current) {
          settleWeeklyImport(pending.current, false)
          pending.current = null
        }
        if (phaseRef.current === "working") {
          returnToInput.current = true
          transition("closed")
        } else if (phaseRef.current === "confirm" || phaseRef.current === "review") {
          clear()
          transition("closed")
        }
      }
    }, [identity, clear, transition]),
  )

  const { links, hasInstructions } = findRecipeLinks(prompt)
  const chosen = links.length === 1 ? links[0] : links.find((link) => link.identity === selection)
  const open = () => {
    const current = phaseRef.current
    if ((current !== "closed" && current !== "review") || formRef.current?.isBusy?.()) return
    Keyboard.dismiss()
    setJustApplied(false)
    transition(current === "review" ? "confirm" : "input")
  }
  const close = () => {
    setError(undefined)
    transition("closed")
  }
  const finish = (value?: RecipeFormInputs) => {
    if (value) {
      accepted.current = true
      onApply(value)
      setJustApplied(true)
    }
    clear()
    transition("closed")
  }

  const submit = async (asText = false) => {
    const handle = formRef.current
    const visit = focus.current
    if (!visit || !handle || handle.isBusy?.() || phaseRef.current !== "input") return
    const trimmed = prompt.trim()
    const useLink = !photo && !asText && links.length > 0
    const failure = photo ? "photoFailed" : useLink ? "linkFailed" : "parseFailed"
    if (useLink && chosen?.status !== "supported") return
    if (!photo && !useLink && (!trimmed || trimmed.length > 2000)) return

    const token = claimWeeklyImport(useSubscriptionStore.getState().isPro)
    if (typeof token !== "symbol") {
      setError(token)
      return
    }

    const snapshot = handle.getValues()
    const submittedForm = JSON.stringify(snapshot)
    const submittedDraft = draftFingerprint(snapshot)
    const protectImport =
      protectExisting || accepted.current || handle.isDirty || hasEditableValues(snapshot)
    pending.current = token
    setError(undefined)
    Keyboard.dismiss()
    transition("working")
    const current = () =>
      focus.current === visit &&
      pending.current === token &&
      useAuthStore.getState().userId === account
    const settle = (delivered: boolean) => {
      settleWeeklyImport(token, delivered)
      if (pending.current === token) pending.current = null
    }
    const fail = (reason: TrayError) => {
      settle(false)
      setError(reason)
      transition(formRef.current?.isBusy?.() ? "closed" : "input")
    }

    try {
      const result = photo
        ? await image.mutateAsync(photo)
        : useLink && chosen
          ? await (recipeUrlUsesVideoExtraction(chosen.url) ? social : website).mutateAsync(
              chosen.url,
            )
          : await apply.mutateAsync({ prompt: trimmed, recipe: formInputsToAiRecipeDto(snapshot) })
      if (!current()) return
      if (result.kind !== "ok") {
        const reason = {
          "rate-limited": "rateLimited",
          "timeout": "timeout",
          "file-too-large": "fileTooLarge",
        } as const
        fail(result.kind in reason ? reason[result.kind as keyof typeof reason] : failure)
        return
      }
      const values = recipeLikeToFormInputs({ ...result.recipe, title: result.recipe.title ?? "" })
      const imported = Boolean(photo || useLink)
      if (!(await isUsableRecipeResult(values, imported))) {
        if (current()) fail(failure)
        return
      }
      if (!current()) return
      if (!imported && draftFingerprint(values) === submittedDraft) {
        fail("noChanges")
        return
      }
      const liveForm = formRef.current
      if (!liveForm) {
        settle(false)
        transition("closed")
        return
      }

      // The form is editable while AI runs. Keep intervening manual edits until review.
      const defer = liveForm.isBusy?.() || JSON.stringify(liveForm.getValues()) !== submittedForm
      settle(true)
      if (defer || (imported && protectImport)) {
        setReplacement(values)
        transition(defer ? "review" : "confirm")
      } else {
        finish(values)
      }
    } catch {
      if (current()) fail(failure)
    }
  }

  const upgrade = () => {
    returnToInput.current = true
    transition("closed")
    router.push("/(logged-in)/recipe/paywall")
  }

  return {
    phase,
    open,
    close,
    prompt,
    setPrompt,
    photo,
    setPhoto,
    links,
    chosen,
    select,
    hasInstructions,
    error,
    justApplied,
    submit,
    upgrade,
    accept: () => finish(replacement),
    decline: () => finish(),
    formBlocked: blocksForm(phase),
    blocksForm: () => blocksForm(phaseRef.current),
    acceptsPhoto: () =>
      Boolean(focus.current) &&
      phaseRef.current === "input" &&
      useAuthStore.getState().userId === account,
    onBack: () => {
      if (phaseRef.current === "input") close()
      else if (phaseRef.current === "confirm") finish()
      else router.back()
    },
  }
}

export type RecipeAiTray = ReturnType<typeof useRecipeAiTray>
