import { GettingStartedGuide } from "@/components/cookbooks/GettingStartedGuide"
import { useAddRecipeTour } from "@/hooks/useGettingStartedScreenTour"
import { RecipeAiEditDialog, RecipeAiEditFab } from "@/components/recipe/RecipeAiEditDialog"
import { RecipeForm, RecipeFormHandle, RecipeFormInputs } from "@/components/recipe/RecipeForm"
import { Screen } from "@/components/Screen"
import { Text } from "@/components/Text"
import { translate } from "@/i18n"
import {
  useApplyRecipeEditFromPromptMutation,
  useCreateRecipeMutation,
} from "@/hooks/queries/useRecipesQuery"
import { useSelectedCookbook } from "@/hooks/useSelectedCookbook"
import { useSubscriptionStore } from "@/stores/subscriptionStore"
import { getEffectiveWeeklyImportCount, useUiStore, WEEKLY_IMPORT_LIMIT } from "@/stores/uiStore"
import type { RecipeToAdd } from "@/types/recipe"
import { draftItemHasContent, hasDraftContent } from "@/utils/recipeDraftHelpers"
import { formDataToIngredientSectionsSnapshot } from "@/utils/recipeIngredientSections"
import { formInputsToAiRecipeDto, updateDtoToFormInputs } from "@/utils/recipeFormMappers"
import { normalizeRouteParam } from "@/utils/routeParams"
import type { ThemedStyle } from "@/theme"
import { useThemedStyles } from "@/theme/useThemedStyles"
import { getCookbookImage } from "@/utils/cookbookImages"
import { router, useLocalSearchParams } from "expo-router"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { Image, ImageStyle, TextStyle, View, ViewStyle } from "react-native"

export default function AddRecipeScreen() {
  const { active: showRecipeGuide, complete, dismiss, markDone } = useAddRecipeTour()
  const recipeToAdd = useUiStore((s) => s.recipeToAdd)
  const clearRecipeToAdd = useUiStore((s) => s.clearRecipeToAdd)
  const saveDraft = useUiStore((s) => s.saveDraft)
  const deleteDraft = useUiStore((s) => s.deleteDraft)
  const getDraftForCookbook = useUiStore((s) => s.getDraftForCookbook)
  const drafts = useUiStore((s) => s.drafts)
  const createRecipeMutation = useCreateRecipeMutation()
  const applyAiEdit = useApplyRecipeEditFromPromptMutation()
  const { selected: selectedCookbook, selectedCookbookId } = useSelectedCookbook()

  const { t } = useTranslation()
  const isPro = useSubscriptionStore((s) => s.isPro)
  const weeklyImportCount = useUiStore((s) => s.weeklyImportCount)
  const weeklyImportWeekStart = useUiStore((s) => s.weeklyImportWeekStart)
  const [formKey, setFormKey] = useState(0)
  const [appliedFormValues, setAppliedFormValues] = useState<RecipeFormInputs | null>(null)
  const [dialogVisible, setDialogVisible] = useState(false)
  const [aiErrorMsg, setAiErrorMsg] = useState("")

  // Only restore a draft when the user explicitly tapped "Continue Draft"
  const { continueDraft, cookbookId: rawDraftCookbookId } = useLocalSearchParams<{
    continueDraft?: string
    cookbookId?: string
  }>()
  const shouldRestoreDraft = continueDraft === "1"
  const draftCookbookId = normalizeRouteParam(rawDraftCookbookId)
  const restoreCookbookId = draftCookbookId ?? selectedCookbookId

  // Ref exposing the live form state to unmount cleanup without needing a re-render
  const formRef = useRef<RecipeFormHandle | null>(null)
  const effectiveImportCount = getEffectiveWeeklyImportCount(
    weeklyImportCount,
    weeklyImportWeekStart,
  )
  const isAtLimit = !isPro && effectiveImportCount >= WEEKLY_IMPORT_LIMIT
  // Prevents unmount cleanup from re-saving a draft after successful submit
  const submittedSuccessfullyRef = useRef(false)

  const $themedCookbookLabel = useThemedStyles($cookbookLabel)
  const $themedCookbookHeader = useThemedStyles($cookbookHeader)
  const $themedCookbookImage = useThemedStyles($cookbookImage)
  const $themedCookbookTitle = useThemedStyles($cookbookTitle)

  const cookbookImageSource = useMemo(() => {
    if (!selectedCookbook) return null
    if (selectedCookbook.image) {
      return { uri: selectedCookbook.image }
    }
    return getCookbookImage(selectedCookbook.id)
  }, [selectedCookbook])

  useEffect(() => {
    return () => {
      clearRecipeToAdd()
      if (submittedSuccessfullyRef.current) return
      const formHandle = formRef.current
      const cookbookId = useUiStore.getState().selectedCookbookId
      const values = formHandle?.getValues()
      const dirty = formHandle?.isDirty ?? false
      if (!cookbookId || !values) return
      if (hasDraftContent(values)) {
        saveDraft(cookbookId, values)
      } else if (dirty || shouldRestoreDraft) {
        deleteDraft(cookbookId)
      }
    }
  }, [clearRecipeToAdd, deleteDraft, saveDraft, shouldRestoreDraft])

  /** Map recipeToAdd (from social/URL/voice imports) to form inputs — takes priority over draft */
  const mapRecipeToAddToFormInputs = (): RecipeFormInputs | null => {
    if (!recipeToAdd) return null
    const mapped: RecipeFormInputs = {
      title: recipeToAdd.title,
      summary: recipeToAdd.summary ?? null,
      preparationTimeInMinutes: recipeToAdd.preparationTimeInMinutes ?? null,
      cookingTimeInMinutes: recipeToAdd.cookingTimeInMinutes ?? null,
      bakingTimeInMinutes: recipeToAdd.bakingTimeInMinutes ?? null,
      servings: recipeToAdd.servings ?? null,
      ingredientSections:
        recipeToAdd.ingredientSections?.map((section) => ({
          title: section.title,
          ingredients: section.ingredients.map((ingredient) => ({
            name: ingredient.name,
            optional: ingredient.optional,
          })),
        })) ?? [],
      directions:
        recipeToAdd.directions?.map((direction) => ({
          text: direction.text,
          image: direction.image ?? null,
        })) ?? [],
      images: recipeToAdd.images?.map((image) => image.name) ?? [],
      isVegetarian: recipeToAdd.isVegetarian ?? null,
      isVegan: recipeToAdd.isVegan ?? null,
      isGlutenFree: recipeToAdd.isGlutenFree ?? null,
      isDairyFree: recipeToAdd.isDairyFree ?? null,
      isCheap: recipeToAdd.isCheap ?? null,
      isHealthy: recipeToAdd.isHealthy ?? null,
      isLowFodmap: recipeToAdd.isLowFodmap ?? null,
      isHighProtein: recipeToAdd.isHighProtein ?? null,
      isBreakfast: recipeToAdd.isBreakfast ?? null,
      isLunch: recipeToAdd.isLunch ?? null,
      isDinner: recipeToAdd.isDinner ?? null,
      isDessert: recipeToAdd.isDessert ?? null,
      isSnack: recipeToAdd.isSnack ?? null,
    }
    return hasDraftContent(mapped) ? mapped : null
  }

  useEffect(() => {
    if (!recipeToAdd) return
    if (mapRecipeToAddToFormInputs()) return
    clearRecipeToAdd()
    router.dismissTo("/(logged-in)/recipe/add-options")
    // eslint-disable-next-line react-hooks/exhaustive-deps -- redirect when import payload has no saveable content
  }, [recipeToAdd, clearRecipeToAdd])

  const defaultIngredientSection = (): RecipeFormInputs["ingredientSections"][number] => ({
    title: "",
    ingredients: [
      { name: "", optional: null },
      { name: "", optional: null },
      { name: "", optional: null },
    ],
  })

  /** Map a saved draft to form inputs */
  const mapDraftToFormInputs = (cookbookId: string): RecipeFormInputs | null => {
    const draft = getDraftForCookbook(cookbookId)
    if (!draft) return null
    if (!draftItemHasContent(draft)) {
      deleteDraft(cookbookId)
      return null
    }
    return {
      title: draft.title,
      summary: draft.summary ?? null,
      preparationTimeInMinutes: draft.preparationTimeInMinutes ?? null,
      cookingTimeInMinutes: draft.cookingTimeInMinutes ?? null,
      bakingTimeInMinutes: draft.bakingTimeInMinutes ?? null,
      servings: draft.servings ?? null,
      ingredientSections:
        draft.ingredientSections.length > 0
          ? draft.ingredientSections.map((section) => ({
              title: section.title,
              ingredients: section.ingredients.map((i) => ({ name: i.name, optional: i.optional })),
            }))
          : [defaultIngredientSection()],
      directions:
        draft.directions.length > 0
          ? draft.directions.map((d) => ({ text: d.text, image: d.image ?? null }))
          : [{ text: "", image: null }],
      images: draft.images.map((img) => img.name),
      isVegetarian: draft.isVegetarian ?? null,
      isVegan: draft.isVegan ?? null,
      isGlutenFree: draft.isGlutenFree ?? null,
      isDairyFree: draft.isDairyFree ?? null,
      isCheap: draft.isCheap ?? null,
      isHealthy: draft.isHealthy ?? null,
      isLowFodmap: draft.isLowFodmap ?? null,
      isHighProtein: draft.isHighProtein ?? null,
      isBreakfast: draft.isBreakfast ?? null,
      isLunch: draft.isLunch ?? null,
      isDinner: draft.isDinner ?? null,
      isDessert: draft.isDessert ?? null,
      isSnack: draft.isSnack ?? null,
    }
  }

  /** Resolve initial form values: recipeToAdd (import) > draft (only when explicitly continuing) > nothing */
  const resolvedFormValues = useMemo((): RecipeFormInputs | undefined => {
    const fromImport = mapRecipeToAddToFormInputs()
    if (fromImport) return fromImport
    if (shouldRestoreDraft && restoreCookbookId) {
      return mapDraftToFormInputs(restoreCookbookId) ?? undefined
    }
    return undefined
    // eslint-disable-next-line react-hooks/exhaustive-deps -- getDraftForCookbook/deleteDraft are stable; draft reads use restoreCookbookId + drafts
  }, [recipeToAdd, shouldRestoreDraft, restoreCookbookId, drafts])

  const handleFabPress = useCallback(() => {
    if (isAtLimit) {
      router.push("/(logged-in)/recipe/paywall")
      return
    }
    setAiErrorMsg("")
    setDialogVisible(true)
  }, [isAtLimit])

  const handleApplyAiEdit = useCallback(
    async (prompt: string) => {
      setAiErrorMsg("")
      const formValues = formRef.current?.getValues() ?? appliedFormValues ?? resolvedFormValues
      if (!formValues) return

      const result = await applyAiEdit.mutateAsync({
        prompt,
        recipe: formInputsToAiRecipeDto(formValues),
      })

      if (result.ok) {
        setAppliedFormValues(updateDtoToFormInputs(result.recipe))
        setFormKey((k) => k + 1)
        setDialogVisible(false)
        return
      }

      if (result.kind === "rate-limited") {
        setAiErrorMsg(t("recipeAiEditDialog:rateLimited"))
      } else {
        setAiErrorMsg(t("recipeAiEditDialog:parseFailed"))
      }
    },
    [applyAiEdit, appliedFormValues, resolvedFormValues, t],
  )

  const onPressSend = useCallback(
    async (formData: RecipeFormInputs) => {
      if (!selectedCookbook) {
        alert(translate("recipeAddScreen:noCookbookSelected"))
        return
      }

      const validDirections = formData.directions
        .filter((direction) => direction.text?.trim())
        .map((direction, index) => ({
          text: direction.text.trim(),
          ordinal: index + 1,
          image: direction.image || null,
        }))

      const validIngredientSections = formDataToIngredientSectionsSnapshot(formData)

      const validImages = formData.images
        .filter((image) => image?.trim())
        .map((image, index) => ({
          name: image.trim(),
          ordinal: index + 1,
        }))

      const newRecipe: RecipeToAdd = {
        title: formData.title.trim(),
        summary: formData.summary?.trim() || null,
        thumbnail: null,
        videoPath: null,
        preparationTimeInMinutes: formData.preparationTimeInMinutes,
        cookingTimeInMinutes: formData.cookingTimeInMinutes,
        bakingTimeInMinutes: formData.bakingTimeInMinutes,
        servings: formData.servings,
        directions: validDirections,
        ingredientSections: validIngredientSections,
        images: validImages,
        isVegetarian: formData.isVegetarian ?? null,
        isVegan: formData.isVegan ?? null,
        isGlutenFree: formData.isGlutenFree ?? null,
        isDairyFree: formData.isDairyFree ?? null,
        isCheap: formData.isCheap ?? null,
        isHealthy: formData.isHealthy ?? null,
        isLowFodmap: formData.isLowFodmap ?? null,
        isHighProtein: formData.isHighProtein ?? null,
        isBreakfast: formData.isBreakfast ?? null,
        isLunch: formData.isLunch ?? null,
        isDinner: formData.isDinner ?? null,
        isDessert: formData.isDessert ?? null,
        isSnack: formData.isSnack ?? null,
      }

      try {
        await createRecipeMutation.mutateAsync({
          recipe: newRecipe,
          cookbookId: selectedCookbook.id,
        })
        submittedSuccessfullyRef.current = true
        markDone()
        deleteDraft(selectedCookbook.id)
        router.dismissTo("/(logged-in)/(tabs)/cookbooks")
        router.push(`/(logged-in)/cookbook/${selectedCookbook.id}`)
      } catch (e) {
        console.error("Add recipe failed:", e)

        if (e instanceof Error) {
          console.error("Error message:", e.message)
          console.error("Stack trace:", e.stack)
        } else console.error("Non-standard error:", JSON.stringify(e, null, 2))

        // Save draft when create throws
        saveDraft(selectedCookbook.id, formData)
        alert(translate("recipeAddScreen:createFailed"))
      }
    },
    [createRecipeMutation, deleteDraft, markDone, saveDraft, selectedCookbook],
  )

  return (
    <View style={$screenRoot}>
      <Screen preset="scroll" keyboardBottomOffset={120} contentContainerStyle={$formScrollContent}>
        {selectedCookbook && cookbookImageSource && (
          <>
            <Text tx="recipeAddScreen:addingTo" style={$themedCookbookLabel} />
            <View style={$themedCookbookHeader}>
              <Image source={cookbookImageSource} style={$themedCookbookImage} />
              <Text preset="bold" text={selectedCookbook.title} style={$themedCookbookTitle} />
            </View>
          </>
        )}
        <RecipeForm
          key={formKey}
          onSubmit={onPressSend}
          formValues={appliedFormValues ?? resolvedFormValues}
          formRef={formRef}
        />
      </Screen>
      <RecipeAiEditFab onPress={handleFabPress} showLock={isAtLimit} />
      <RecipeAiEditDialog
        visible={dialogVisible}
        isLoading={applyAiEdit.isPending}
        errorMsg={aiErrorMsg}
        onDismiss={() => setDialogVisible(false)}
        onApply={handleApplyAiEdit}
      />
      {showRecipeGuide ? (
        <GettingStartedGuide
          revealScreen
          messageTx="gettingStarted:guideRecipeScreen"
          primaryTx="gettingStarted:gotIt"
          onPrimary={complete}
          onClose={dismiss}
        />
      ) : null}
    </View>
  )
}

const $formScrollContent: ViewStyle = {
  paddingBottom: 140,
}

const $screenRoot: ViewStyle = {
  flex: 1,
}

const $cookbookLabel: ThemedStyle<TextStyle> = (theme) => ({
  color: theme.colors.textDim,
  marginHorizontal: theme.spacing.md,
  marginBottom: theme.spacing.xs,
})

const $cookbookHeader: ThemedStyle<ViewStyle> = (theme) => ({
  flexDirection: "row",
  alignItems: "center",
  paddingHorizontal: theme.spacing.md,
  paddingVertical: theme.spacing.sm,
  backgroundColor: theme.colors.backgroundDim,
  marginHorizontal: theme.spacing.md,
  marginBottom: theme.spacing.xs,
  borderRadius: theme.spacing.sm,
})

const $cookbookImage: ThemedStyle<ImageStyle> = () => ({
  width: 64,
  height: 64,
  borderRadius: 32,
})

const $cookbookTitle: ThemedStyle<TextStyle> = (theme) => ({
  marginLeft: theme.spacing.sm,
  flex: 1,
})
