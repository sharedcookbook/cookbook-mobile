import { ItemNotFound } from "@/components/ItemNotFound"
import { useRecipeAiTray } from "@/hooks/useRecipeAiTray"
import { RecipeAiEditDialog, RecipeAiEditFab } from "@/components/recipe/RecipeAiEditDialog"
import { RecipeForm, RecipeFormHandle, RecipeFormInputs } from "@/components/recipe/RecipeForm"
import { Screen } from "@/components/Screen"
import { translate } from "@/i18n"
import { useRecipeQuery, useUpdateRecipeMutation } from "@/hooks/queries/useRecipesQuery"
import { useAuthStore } from "@/stores/authStore"
import { useSelectedCookbook } from "@/hooks/useSelectedCookbook"
import type { RecipeDetail } from "@/types/recipe"
import { recipeLikeToFormInputs } from "@/utils/recipeFormMappers"
import { formDataToIngredientSectionsSnapshot } from "@/utils/recipeIngredientSections"
import { router, useLocalSearchParams } from "expo-router"
import React, { useCallback, useMemo, useRef, useState } from "react"
import { View, ViewStyle } from "react-native"

export default function EditRecipe() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const recipeId = id ?? ""
  const { selected: cookbook } = useSelectedCookbook()
  const { data: selected } = useRecipeQuery(recipeId, cookbook?.id ?? null)
  const updateRecipe = useUpdateRecipeMutation()

  const formRef = useRef<RecipeFormHandle | null>(null)
  const account = useAuthStore((state) => state.userId)
  const owner = (cookbook?.id ?? "") + ":" + recipeId + ":" + account
  const [applied, setApplied] = useState<{ owner: string; values: RecipeFormInputs }>()
  const appliedFormValues = applied?.owner === owner ? applied.values : null

  const mapRecipeToFormInputs = useCallback((): RecipeFormInputs | null => {
    if (!selected) return null
    return recipeLikeToFormInputs(selected)
  }, [selected])

  const resolveFormValues = useMemo(
    () => appliedFormValues ?? mapRecipeToFormInputs() ?? undefined,
    [appliedFormValues, mapRecipeToFormInputs],
  )

  const tray = useRecipeAiTray({
    owner,
    formRef,
    protectExisting: true,
    onApply: (values) => setApplied({ owner, values }),
  })

  const onPressSend = async (formData: RecipeFormInputs) => {
    const updatedRecipe: RecipeDetail = {
      id: selected?.id ?? "",
      title: formData.title?.trim() ?? "",
      summary: formData.summary?.trim() ?? "",
      thumbnail: selected?.thumbnail ?? null,
      videoPath: selected?.videoPath ?? null,
      preparationTimeInMinutes: formData.preparationTimeInMinutes,
      cookingTimeInMinutes: formData.cookingTimeInMinutes,
      bakingTimeInMinutes: formData.bakingTimeInMinutes,
      servings: formData.servings,
      author: selected?.author,
      directions: formData.directions
        .filter((direction) => direction.text?.trim())
        .map((direction, index) => ({
          text: direction.text.trim(),
          ordinal: index + 1,
          image: direction.image || null,
        })),
      ingredientSections: formDataToIngredientSectionsSnapshot(formData),
      images: formData.images
        .filter((image) => image?.trim())
        .map((image, index) => ({
          name: image.trim(),
          ordinal: index + 1,
        })),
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
      await updateRecipe.mutateAsync({ recipe: updatedRecipe, cookbookId: cookbook?.id ?? "" })
      router.dismissTo(`/(logged-in)/cookbook/${cookbook?.id ?? ""}`)
    } catch (error) {
      console.error("Update recipe failed:", error)
      alert(translate("recipeEditScreen:updateFailed"))
    }
  }

  if (!selected) return <ItemNotFound message={translate("recipeEditScreen:notFound")} />

  return (
    <View style={$screenRoot}>
      <Screen preset="scroll" keyboardBottomOffset={120} contentContainerStyle={$formScrollContent}>
        <RecipeForm
          key={owner}
          onSubmit={onPressSend}
          formValues={resolveFormValues}
          isEdit={true}
          formRef={formRef}
          aiBlocked={tray.formBlocked}
          isAiBlocked={tray.blocksForm}
          onBack={tray.onBack}
        />
      </Screen>

      <RecipeAiEditFab tray={tray} />
      <RecipeAiEditDialog tray={tray} />
    </View>
  )
}

const $screenRoot: ViewStyle = {
  flex: 1,
}

const $formScrollContent: ViewStyle = {
  paddingBottom: 140,
}
