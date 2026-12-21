import { AutoImage } from "@/components/AutoImage"
import { Button } from "@/components/Button"
import { RecipePhotoField } from "@/components/recipe/RecipePhotoField"
import { RecipeTimeFields } from "@/components/recipe/RecipeTimeFields"
import { Divider } from "@/components/Divider"
import { ImageCropper } from "@/components/ImageCropper"
import { PressableIcon } from "@/components/Icon"
import { Text } from "@/components/Text"
import { TextField } from "@/components/TextField"
import { IngredientSectionEditor } from "@/components/recipe/IngredientSectionEditor"
import { SectionCard } from "@/components/SectionCard"
import {
  getRecipeTagChipColor,
  RECIPE_TAG_CHIP_TEXT_COLOR,
} from "@/components/recipe/recipeTagColors"
import { useInFlightAction } from "@/hooks/useInFlightAction"
import { useImageCropSession } from "@/hooks/useImageCropSession"
import { translate } from "@/i18n"
import { api } from "@/services/api"
import type { ThemedStyle } from "@/theme"
import { spacing } from "@/theme"
import { useThemedStyles } from "@/theme/useThemedStyles"
import { useAppTheme } from "@/theme/context"
import { useHeader } from "@/utils/useHeader"
import { getImageUploadErrorMessage } from "@/utils/getImageUploadErrorMessage"
import { RECIPE_IMAGE_ASPECT } from "@/utils/imageCrop"
import { MAX_INGREDIENT_SECTIONS } from "@/utils/recipeIngredientSections"
import { recipeSchema } from "@/validators/recipeSchema"
import { yupResolver } from "@hookform/resolvers/yup"
import { Ionicons } from "@expo/vector-icons"
import * as ImagePicker from "expo-image-picker"
import { router } from "expo-router"
import * as React from "react"
import { useCallback, useEffect, useRef, useState } from "react"
import { Controller, useFieldArray, useForm } from "react-hook-form"
import {
  ActivityIndicator,
  Alert,
  ImageStyle,
  TextStyle,
  TouchableOpacity,
  View,
  ViewStyle,
} from "react-native"

type IngredientLineForm = { name: string; optional: boolean | null }

type IngredientSectionForm = {
  title: string
  ingredients: IngredientLineForm[]
}

const defaultIngredientSection = (): IngredientSectionForm => ({
  title: "",
  ingredients: [
    { name: "", optional: null },
    { name: "", optional: null },
    { name: "", optional: null },
  ],
})

export interface RecipeFormInputs {
  title: string
  summary: string | null
  preparationTimeInMinutes: number | null
  cookingTimeInMinutes: number | null
  bakingTimeInMinutes: number | null
  servings: number | null
  ingredientSections: IngredientSectionForm[]
  directions: {
    text: string
    image: string | null
  }[]
  images: string[]
  isVegetarian: boolean | null
  isVegan: boolean | null
  isGlutenFree: boolean | null
  isDairyFree: boolean | null
  isCheap: boolean | null
  isHealthy: boolean | null
  isLowFodmap: boolean | null
  isHighProtein: boolean | null
  isBreakfast: boolean | null
  isLunch: boolean | null
  isDinner: boolean | null
  isDessert: boolean | null
  isSnack: boolean | null
}

const defaultForm: RecipeFormInputs = {
  title: "",
  summary: null,
  preparationTimeInMinutes: null,
  cookingTimeInMinutes: null,
  bakingTimeInMinutes: null,
  servings: null,
  ingredientSections: [defaultIngredientSection()],
  directions: [{ text: "", image: null }],
  images: [],
  isVegetarian: null,
  isVegan: null,
  isGlutenFree: null,
  isDairyFree: null,
  isCheap: null,
  isHealthy: null,
  isLowFodmap: null,
  isHighProtein: null,
  isBreakfast: null,
  isLunch: null,
  isDinner: null,
  isDessert: null,
  isSnack: null,
}

export interface RecipeFormHandle {
  getValues: () => RecipeFormInputs
  isDirty: boolean
  isBusy?: () => boolean
}

export interface RecipeFormProps {
  aiBlocked?: boolean
  isAiBlocked?: () => boolean
  onBack?: () => void
  formValues?: RecipeFormInputs
  onSubmit: (formData: RecipeFormInputs) => void
  onError?: (errors: unknown) => void
  isEdit?: boolean
  formRef?: React.RefObject<RecipeFormHandle | null>
}

export function RecipeForm(props: RecipeFormProps) {
  const {
    onSubmit,
    onError,
    formValues: formValuesProp,
    isEdit = false,
    formRef,
    aiBlocked,
    isAiBlocked,
    onBack,
  } = props
  const formValues = formValuesProp ?? defaultForm
  const hasExternalFormValues = formValuesProp !== undefined
  const { themed, theme } = useAppTheme()
  const { isInFlight, isBusyNow, run } = useInFlightAction()
  const [isUploading, setIsUploading] = useState(false)
  const crop = useImageCropSession()

  const $themedButtonHeightOverride = useThemedStyles($buttonHeightOverride)
  const $themedDirectionItemContainer = useThemedStyles($directionItemContainer)
  const $themedDirectionIndex = useThemedStyles($directionIndex)
  const $themedTextFieldContainer = useThemedStyles($textFieldContainer)

  const {
    control,
    handleSubmit,
    formState: { errors, isDirty },
    setValue,
    watch,
    getValues,
    reset,
  } = useForm<RecipeFormInputs>({
    resolver: yupResolver(recipeSchema),
    mode: "onSubmit",
    defaultValues: formValues,
  })

  const lastResetFormValuesRef = useRef(formValues)
  useEffect(() => {
    if (!hasExternalFormValues) return
    if (formValues === lastResetFormValuesRef.current) return
    lastResetFormValuesRef.current = formValues
    reset(formValues, { keepDirty: false })
  }, [formValues, hasExternalFormValues, reset])

  // Keep formRef in sync so the parent can read current values and dirty state
  // (including inside useEffect cleanup callbacks on unmount)
  if (formRef) {
    formRef.current = { getValues, isDirty, isBusy: isBusyNow }
  }

  const currentImages = watch("images") ?? []

  // Map uploaded key → local file URI so we can display new images before save (keys are not full URLs)
  const [newImageKeysToLocalUri, setNewImageKeysToLocalUri] = useState<Record<string, string>>({})
  const [uploadingDirectionIndex, setUploadingDirectionIndex] = useState<number | null>(null)

  const pickDirectionImage = (directionIndex: number) => {
    if (isAiBlocked?.()) return
    return run(async () => {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync()
      if (status !== "granted") {
        alert(translate("recipeFormScreen:allowCameraRollAccess"))
        return
      }

      setUploadingDirectionIndex(directionIndex)
      try {
        const result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ["images"],
          allowsMultipleSelection: false,
          quality: 1,
        })

        if (result.canceled || !result.assets?.length) return
        const cropped = await crop.start(result.assets, RECIPE_IMAGE_ASPECT)
        if (!cropped?.length) return

        const uploadResponse = await api.uploadImage(cropped)
        if (uploadResponse.kind !== "ok") {
          alert(getImageUploadErrorMessage(uploadResponse, "recipeFormScreen:imageUploadFailed"))
        } else if (uploadResponse.keys.length > 0) {
          const key = uploadResponse.keys[0]
          setValue(`directions.${directionIndex}.image`, key)
          if (cropped[0]?.uri) {
            setNewImageKeysToLocalUri((prev) => ({ ...prev, [key]: cropped[0].uri }))
          }
        } else {
          alert(translate("recipeFormScreen:imageUploadFailed"))
        }
      } finally {
        setUploadingDirectionIndex(null)
      }
    })
  }

  const removeDirectionImage = (directionIndex: number) => {
    setValue(`directions.${directionIndex}.image`, null)
  }

  const handleSave = useCallback(() => {
    if (isAiBlocked?.()) return
    void run(() =>
      handleSubmit(async (formData) => {
        await onSubmit(formData)
      }, onError)(),
    )
  }, [handleSubmit, isAiBlocked, onSubmit, onError, run])

  useHeader(
    {
      titleTx: isEdit ? "recipeListScreen:edit" : "recipeListScreen:add",
      leftIcon: "back",
      onLeftPress: onBack ?? (() => router.back()),
      rightTx: "common:save",
      onRightPress: isInFlight || aiBlocked ? undefined : handleSave,
    },
    [handleSave, isInFlight, isEdit, aiBlocked, onBack],
  )

  const {
    fields: ingredientSectionFields,
    append: appendIngredientSection,
    remove: removeIngredientSection,
  } = useFieldArray({ control, name: "ingredientSections" })

  const watchedIngredientSections = watch("ingredientSections")
  const totalIngredientSlots =
    watchedIngredientSections?.reduce((n, s) => n + (s.ingredients?.length ?? 0), 0) ?? 0

  const {
    fields: directionFields,
    append: addDirection,
    remove: removeDirection,
  } = useFieldArray({ control, name: "directions" })

  const removeImage = (index: number) => {
    const next = currentImages.filter((_, i) => i !== index)
    setValue("images", next)
  }

  const getImageDisplayUri = (uriOrKey: string) => newImageKeysToLocalUri[uriOrKey] ?? uriOrKey

  const pickImage = () => {
    if (isAiBlocked?.()) return
    return run(async () => {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync()
      if (status !== "granted") {
        alert(translate("recipeFormScreen:allowCameraRollAccess"))
        return
      }

      setIsUploading(true)
      try {
        const result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ["images"],
          allowsMultipleSelection: true,
          quality: 1,
        })

        if (result.canceled || !result.assets?.length) return
        const cropped = await crop.start(result.assets, RECIPE_IMAGE_ASPECT)
        if (!cropped?.length) return

        const uploadResponse = await api.uploadImage(cropped)
        if (uploadResponse.kind === "ok") {
          const existing = isEdit ? (getValues("images") ?? []) : []
          const combined = [...existing, ...uploadResponse.keys].slice(0, 6)
          setValue("images", combined)
          const keyToUri: Record<string, string> = {}
          uploadResponse.keys.forEach((key, i) => {
            if (cropped[i]?.uri) keyToUri[key] = cropped[i].uri
          })
          setNewImageKeysToLocalUri((prev) => ({ ...prev, ...keyToUri }))
        } else {
          alert(getImageUploadErrorMessage(uploadResponse, "recipeFormScreen:imageUploadFailed"))
        }
      } finally {
        setIsUploading(false)
      }
    })
  }

  return (
    <View
      pointerEvents={aiBlocked ? "none" : "auto"}
      accessibilityElementsHidden={aiBlocked}
      importantForAccessibility={aiBlocked ? "no-hide-descendants" : "auto"}
    >
      <SectionCard
        description={
          isEdit
            ? translate("recipeFormScreen:descriptionEdit")
            : translate("recipeFormScreen:descriptionNew")
        }
      >
        <RecipePhotoField
          images={currentImages}
          isEdit={isEdit}
          isUploading={isUploading}
          imageUri={getImageDisplayUri}
          onPick={pickImage}
          onRemove={removeImage}
        />

        <Divider size={spacing.lg} />

        <Controller
          name={"title"}
          control={control}
          render={({ field: { onChange, value } }) => (
            <TextField
              value={value}
              onChangeText={onChange}
              placeholderTx="recipeFormScreen:titlePlaceholder"
              labelTx="recipeFormScreen:titleLabel"
              status="error"
              helper={errors.title?.message ?? ""}
            />
          )}
        />

        <Divider size={spacing.lg} />

        <Controller
          name={"summary"}
          control={control}
          render={({ field: { onChange, value } }) => (
            <TextField
              value={value ?? ""}
              onChangeText={onChange}
              helper={errors.summary?.message ?? ""}
              placeholderTx="recipeFormScreen:summaryPlaceholder"
              labelTx="recipeFormScreen:summaryLabel"
              status="error"
              multiline
              maxLength={2048}
            />
          )}
        />

        <Divider size={spacing.xxl} line />

        <RecipeTimeFields control={control} errors={errors} />

        <Divider size={spacing.xxl} line />

        {/* Ingredients (grouped by section) */}
        <View style={{ minHeight: spacing.xxs }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.xs }}>
            <Text tx="recipeDetailsScreen:ingredients" preset="bold" />
            <TouchableOpacity
              onPress={() =>
                Alert.alert(
                  translate("recipeFormScreen:ingredientSectionsInfoTitle"),
                  translate("recipeFormScreen:ingredientSectionsInfoMessage"),
                  [{ text: translate("common:ok") }],
                )
              }
              accessibilityRole="button"
              accessibilityLabel={translate("recipeFormScreen:ingredientSectionsInfoA11y")}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="information-circle-outline" size={22} color={theme.colors.textDim} />
            </TouchableOpacity>
          </View>
          {errors.ingredientSections?.message && (
            <Text text={errors.ingredientSections.message as string} style={{ color: "red" }} />
          )}
          <Divider size={spacing.md} />
          {ingredientSectionFields.map((sectionField, sectionIndex) => (
            <View key={sectionField.id}>
              {sectionIndex > 0 && <Divider size={spacing.lg} line />}
              <IngredientSectionEditor
                control={control}
                sectionIndex={sectionIndex}
                errors={errors}
                themedDirectionItemContainer={$themedDirectionItemContainer}
                themedDirectionIndex={$themedDirectionIndex}
                themedTextFieldContainer={$themedTextFieldContainer}
                themedButtonHeightOverride={$themedButtonHeightOverride}
                errorTextStyle={$errorText}
                onRemoveSection={() => removeIngredientSection(sectionIndex)}
                canRemoveSection={ingredientSectionFields.length > 1}
                totalIngredientSlots={totalIngredientSlots}
              />
            </View>
          ))}
          <Divider size={spacing.md} />
          <Button
            tx="recipeFormScreen:addAnotherSection"
            onPress={() => appendIngredientSection(defaultIngredientSection())}
            style={$themedButtonHeightOverride}
            disabled={ingredientSectionFields.length >= MAX_INGREDIENT_SECTIONS}
          />
          <Divider size={spacing.xl} />
        </View>

        {/* Directions Section */}
        <View style={{ minHeight: spacing.xxs }}>
          <Text tx="recipeDetailsScreen:directions" preset="bold" />
          {errors.directions?.message && (
            <Text text={errors.directions.message} style={{ color: "red" }} />
          )}
          <Divider size={spacing.md} />
          {directionFields.map((item, index) => {
            const directionImage = watch(`directions.${index}.image`)
            const directionImageUri = directionImage ? getImageDisplayUri(directionImage) : null
            return (
              <View key={item.id || String(index)}>
                {index > 0 && <Divider size={spacing.sm} />}
                <View style={$themedDirectionItemContainer}>
                  <Text text={`${index + 1}.`} style={$themedDirectionIndex} />
                  <Controller
                    control={control}
                    name={`directions.${index}.text`}
                    render={({ field }) => (
                      <TextField
                        value={field.value}
                        onChangeText={field.onChange}
                        placeholderTx="recipeFormScreen:directionPlaceholder"
                        containerStyle={$themedTextFieldContainer}
                        helper={errors.directions?.[index]?.text?.message ?? ""}
                        status="error"
                        maxLength={2048}
                        multiline
                        RightAccessory={() => (
                          <View style={$directionAccessoryRow}>
                            <PressableIcon
                              icon="camera"
                              onPress={() => pickDirectionImage(index)}
                              size={20}
                            />
                            <PressableIcon icon="x" onPress={() => removeDirection(index)} />
                          </View>
                        )}
                      />
                    )}
                  />
                </View>
                {uploadingDirectionIndex === index && (
                  <ActivityIndicator style={{ marginLeft: spacing.xl }} />
                )}
                {directionImageUri && (
                  <View style={$directionImagePreviewContainer}>
                    <AutoImage
                      source={{ uri: directionImageUri }}
                      style={$directionImagePreview as ImageStyle}
                    />
                    <View style={$directionImageRemoveButton}>
                      <PressableIcon
                        icon="x"
                        onPress={() => removeDirectionImage(index)}
                        color="#fff"
                        size={14}
                      />
                    </View>
                  </View>
                )}
                {errors.directions?.[index]?.text?.message && (
                  <Text
                    text={errors.directions[index].text.message}
                    style={[$errorText, { marginLeft: spacing.xl }]}
                  />
                )}
              </View>
            )
          })}
          <Divider size={spacing.md} />
          <Button
            tx="recipeFormScreen:addAnotherDirection"
            onPress={() => addDirection({ text: "", image: null })}
            style={$themedButtonHeightOverride}
            disabled={directionFields.length >= 20}
          />
          <Divider size={spacing.xl} />
        </View>

        {/* Tags Section */}
        <View>
          <Text tx="recipeFormScreen:tagsLabel" preset="bold" />
          <Divider size={spacing.md} />
          <View style={$tagRow}>
            {RECIPE_TAGS.map(({ key, labelTx }) => (
              <Controller
                key={key}
                control={control}
                name={key}
                render={({ field: { value, onChange } }) => {
                  const chipColor = value === true ? getRecipeTagChipColor(key)! : undefined
                  return (
                    <TouchableOpacity
                      onPress={() => onChange(value === true ? null : true)}
                      style={[
                        themed($tagChip),
                        chipColor
                          ? { backgroundColor: chipColor, borderColor: chipColor }
                          : undefined,
                      ]}
                    >
                      <Text
                        tx={labelTx}
                        style={[
                          themed($tagChipText),
                          chipColor && { color: RECIPE_TAG_CHIP_TEXT_COLOR },
                        ]}
                      />
                    </TouchableOpacity>
                  )
                }}
              />
            ))}
          </View>
          <Divider size={spacing.xl} />
        </View>

        {isInFlight && <ActivityIndicator />}
      </SectionCard>
      {crop.pending ? (
        <ImageCropper
          key={crop.pending.asset.uri}
          asset={crop.pending.asset}
          aspect={crop.pending.aspect}
          onCancel={crop.cancel}
          onConfirm={crop.accept}
        />
      ) : null}
    </View>
  )
}

const $buttonHeightOverride: ThemedStyle<ViewStyle> = (theme) => ({
  minHeight: theme.spacing.md,
})

const $directionItemContainer: ThemedStyle<ViewStyle> = (theme) => ({
  flexDirection: "row",
  alignItems: "center",
})

const $directionIndex: ThemedStyle<TextStyle> = (theme) => ({
  marginRight: theme.spacing.sm,
})

const $textFieldContainer: ThemedStyle<ViewStyle> = (theme) => ({
  flex: 1,
  minHeight: 50,
})

const $directionAccessoryRow: ViewStyle = {
  flexDirection: "row",
  alignItems: "center",
  gap: 4,
}

const $directionImagePreviewContainer: ViewStyle = {
  marginLeft: spacing.xl,
  marginTop: spacing.xs,
  alignSelf: "flex-start",
}

const $directionImagePreview: ImageStyle = {
  width: 80,
  height: 80,
  borderRadius: 8,
}

const $directionImageRemoveButton: ViewStyle = {
  position: "absolute",
  top: 2,
  right: 2,
  backgroundColor: "rgba(0,0,0,0.5)",
  borderRadius: 10,
  padding: 2,
}

const $errorText: TextStyle = {
  color: "red",
  fontSize: 12,
  marginTop: 4,
}

const RECIPE_TAGS: {
  key: keyof Pick<
    RecipeFormInputs,
    | "isVegetarian"
    | "isVegan"
    | "isGlutenFree"
    | "isDairyFree"
    | "isCheap"
    | "isHealthy"
    | "isLowFodmap"
    | "isHighProtein"
    | "isBreakfast"
    | "isLunch"
    | "isDinner"
    | "isDessert"
    | "isSnack"
  >
  labelTx: Parameters<typeof Text>[0]["tx"]
}[] = [
  { key: "isVegetarian", labelTx: "recipeTags:isVegetarian" },
  { key: "isVegan", labelTx: "recipeTags:isVegan" },
  { key: "isGlutenFree", labelTx: "recipeTags:isGlutenFree" },
  { key: "isDairyFree", labelTx: "recipeTags:isDairyFree" },
  { key: "isCheap", labelTx: "recipeTags:isCheap" },
  { key: "isHealthy", labelTx: "recipeTags:isHealthy" },
  { key: "isLowFodmap", labelTx: "recipeTags:isLowFodmap" },
  { key: "isHighProtein", labelTx: "recipeTags:isHighProtein" },
  { key: "isBreakfast", labelTx: "recipeTags:isBreakfast" },
  { key: "isLunch", labelTx: "recipeTags:isLunch" },
  { key: "isDinner", labelTx: "recipeTags:isDinner" },
  { key: "isDessert", labelTx: "recipeTags:isDessert" },
  { key: "isSnack", labelTx: "recipeTags:isSnack" },
]

const $tagRow: ViewStyle = {
  flexDirection: "row",
  flexWrap: "wrap",
  gap: spacing.sm,
}

const $tagChip: ThemedStyle<ViewStyle> = (theme) => ({
  borderWidth: 1,
  borderColor: theme.colors.separator,
  borderRadius: theme.spacing.xl,
  paddingHorizontal: theme.spacing.sm,
  paddingVertical: theme.spacing.xs,
  backgroundColor: theme.colors.background,
})

const $tagChipText: ThemedStyle<TextStyle> = (theme) => ({
  color: theme.colors.textDim,
  fontSize: 13,
})
