import { AutoImage } from "@/components/AutoImage"
import { Button } from "@/components/Button"
import { CustomBackButton } from "@/components/CustomBackButton"
import { Divider } from "@/components/Divider"
import { PressableIcon } from "@/components/Icon"
import { ItemNotFound } from "@/components/ItemNotFound"
import { MoreButton } from "@/components/MoreButton"
import { Popover } from "@/components/Popover"
import { DirectionText } from "@/components/recipe/DirectionText"
import { IngredientItem } from "@/components/recipe/IngredientItem"
import {
  IngredientScaleControl,
  type IngredientScale,
} from "@/components/recipe/IngredientScaleControl"
import { MeasurementConverterDialog } from "@/components/recipe/MeasurementConverterDialog"
import { RecipeDetailsSkeleton } from "@/components/recipe/RecipeDetailsSkeleton"
import { MadeCountLabel } from "@/components/recipe/MadeCountLabel"
import { RecipeImages } from "@/components/recipe/RecipeImages"
import RecipeSummary from "@/components/recipe/RecipeSummary"
import { Screen } from "@/components/Screen"
import { Text } from "@/components/Text"
import { Switch } from "@/components/Toggle"
import {
  findCachedRecipeBrief,
  useDeleteRecipeMutation,
  useRecordRecipeMadeMutation,
  useRecipeQuery,
} from "@/hooks/queries/useRecipesQuery"
import { useRecipeMadeCooldown } from "@/hooks/useRecipeMadeCooldown"
import { usePrintRecipe } from "@/hooks/usePrintRecipe"
import type { TxKeyPath } from "@/i18n"
import { useSelectedCookbook } from "@/hooks/useSelectedCookbook"
import { useMembershipStore } from "@/stores/membershipStore"
import { canDeleteAnyRecipe, canEditAnyRecipe } from "@/utils/membershipTier"
import { scaleIngredientLine } from "@/utils/parseIngredientLine"
import { getRecipeMadeHoursAgo } from "@/utils/recipeMadeCooldown"
import type { ThemedStyle } from "@/theme"
import { spacing } from "@/theme"
import { useThemedStyles } from "@/theme/useThemedStyles"
import { useAppTheme } from "@/theme/context"
import * as Haptics from "expo-haptics"
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake"
import { useQueryClient } from "@tanstack/react-query"
import { router, useLocalSearchParams } from "expo-router"
import React, { useCallback, useEffect, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { Alert, ImageStyle, TextStyle, TouchableOpacity, View, ViewStyle } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"

export default function RecipeScreen() {
  const ownMembership = useMembershipStore((s) => s.ownMembership)
  const { selectedCookbookId } = useSelectedCookbook()
  const { id } = useLocalSearchParams<{ id: string }>()
  const recipeId = id ?? ""
  const cookbookId = selectedCookbookId ?? ""
  const queryClient = useQueryClient()
  const { data: selected, isPending, isError } = useRecipeQuery(recipeId, selectedCookbookId)
  const cachedBrief = useMemo(
    () => findCachedRecipeBrief(queryClient, recipeId),
    [queryClient, recipeId],
  )
  const deleteRecipeMutation = useDeleteRecipeMutation()
  const recordRecipeMadeMutation = useRecordRecipeMadeMutation()
  const { canRecordMade, cooldownEndsAt, recordCooldown } = useRecipeMadeCooldown(recipeId)
  const madeHoursAgo = cooldownEndsAt == null ? null : getRecipeMadeHoursAgo(cooldownEndsAt)
  const { themed } = useAppTheme()
  const { t } = useTranslation()
  const insets = useSafeAreaInsets()
  const printRecipe = usePrintRecipe()
  const [popoverVisible, setPopoverVisible] = useState(false)
  const isRecipeAuthor = selected?.isAuthor === true
  const canEdit = isRecipeAuthor || canEditAnyRecipe(ownMembership?.tier)
  const canDelete = isRecipeAuthor || canDeleteAnyRecipe(ownMembership?.tier)
  const recipeHasImages = selected?.images?.[0]
  const hasIngredients = selected?.ingredientSections?.some(
    (section) => section.ingredients.length > 0,
  )

  const $themedListItemStyle = useThemedStyles($listItemStyle)
  const $themedBorderTop = useThemedStyles($borderTop)
  const $themedBorderBottom = useThemedStyles($borderBottom)
  const $themedSeparator = useThemedStyles($separator)
  const $themedDirectionsContainer = useThemedStyles($directionsContainer)
  const $themedIngredientsContainer = useThemedStyles($ingredientsContainer)
  const $themedSeparatorAboveIngredients = React.useMemo(
    () => themed($separatorAboveIngredients),
    [themed],
  )
  const $themedSeparatorBelowImages = useThemedStyles($separatorBelowImages)
  const $themedMadeSection = useThemedStyles($madeSection)
  const $themedMadeThisAgo = useThemedStyles($madeThisAgo)
  const [cookMode, setCookMode] = useState(false)
  const [converterVisible, setConverterVisible] = useState(false)
  const [ingredientScaleState, setIngredientScaleState] = useState<{
    recipeId: string
    scale: IngredientScale
  }>({ recipeId, scale: 1 })
  if (ingredientScaleState.recipeId !== recipeId) {
    setIngredientScaleState({ recipeId, scale: 1 })
  }
  const ingredientScale =
    ingredientScaleState.recipeId === recipeId ? ingredientScaleState.scale : 1
  const [completedDirections, setCompletedDirections] = useState<Set<number>>(new Set())

  const toggleDirectionCompleted = (index: number) => {
    setCompletedDirections((prev) => {
      const next = new Set(prev)
      if (next.has(index)) next.delete(index)
      else next.add(index)
      return next
    })
  }

  useEffect(() => {
    if (cookMode) activateKeepAwakeAsync()
    else deactivateKeepAwake()
    return () => {
      deactivateKeepAwake()
    }
  }, [cookMode])

  const handlePressEdit = useCallback(() => {
    router.push(`/(logged-in)/recipe/${selected?.id}/edit`)
  }, [selected?.id])

  const handlePressDelete = useCallback(async () => {
    Alert.alert(t("recipeDetailScreen:deleteTitle"), t("recipeDetailScreen:deleteMessage"), [
      {
        text: t("common:cancel"),
        style: "cancel",
      },
      {
        text: t("recipeDetailScreen:deleteButton"),
        style: "destructive",
        onPress: () => {
          router.back()
          deleteRecipeMutation.mutate(
            { recipeId, cookbookId },
            {
              onError: () => {
                Alert.alert(t("common:error"), t("recipeDetailScreen:deleteFailed"))
              },
            },
          )
        },
      },
    ])
  }, [cookbookId, deleteRecipeMutation, recipeId, t])

  const handlePressMore = () => setPopoverVisible(true)

  const handlePressMadeThis = useCallback(() => {
    recordRecipeMadeMutation.mutate(
      { recipeId, cookbookId },
      {
        onSuccess: () => {
          void recordCooldown()
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
        },
        onError: () => {
          Alert.alert(t("common:error"), t("recipeDetailsScreen:madeThisFailed"))
        },
      },
    )
  }, [cookbookId, recordRecipeMadeMutation, recordCooldown, recipeId, t])

  const popoverOptions = useMemo(
    () => [
      ...(canEdit
        ? [
            {
              key: "editRecipe",
              tx: "recipeDetailsScreen:editRecipe" as const,
              leftIcon: "settings" as const,
              onPress: handlePressEdit,
            },
          ]
        : []),
      {
        key: "exportRecipe",
        tx: "recipeDetailsScreen:exportRecipe" as const,
        leftIcon: "share" as const,
        disabled: true,
        onPress: () => {},
      },
      {
        key: "printRecipe",
        tx: "recipeDetailsScreen:printRecipe" as const,
        leftIcon: "printer" as const,
        onPress: () => {
          if (selected) printRecipe(selected)
        },
      },
      {
        key: "deleteRecipe",
        tx: "recipeDetailsScreen:deleteRecipe" as const,
        leftIcon: "x" as const,
        destructive: true,
        onPress: handlePressDelete,
      },
    ],
    [canEdit, handlePressEdit, handlePressDelete, printRecipe, selected],
  )

  if (isError) {
    return (
      <>
        <Divider size={spacing.xxxl} />
        <ItemNotFound messageTx="itemNotFound:recipe" />
      </>
    )
  }

  if (isPending && !selected) {
    return (
      <RecipeDetailsSkeleton
        title={cachedBrief?.title}
        hasImages={cachedBrief?.hasImages}
        onBack={() => router.back()}
      />
    )
  }

  const popoverAnchorTop = insets.top + (recipeHasImages ? spacing.xl : spacing.sm) + 40

  return (
    <>
      <Popover
        visible={popoverVisible}
        onDismiss={() => setPopoverVisible(false)}
        options={popoverOptions}
        anchorTop={popoverAnchorTop}
      />
      <MeasurementConverterDialog
        visible={converterVisible}
        onDismiss={() => setConverterVisible(false)}
      />
      <Screen safeAreaEdges={recipeHasImages ? [] : ["top"]} preset="scroll">
        <CustomBackButton
          onPress={() => router.back()}
          top={recipeHasImages ? spacing.xl : spacing.sm} // TODO check both recipeHasImages AND the image loaded properly... We get warnings when there's a size issue (image loaded from URL but is way too big) or its found but the file is 0kb etc
        />
        {(canEdit || canDelete) && (
          <MoreButton onPress={handlePressMore} top={recipeHasImages ? spacing.xl : spacing.sm} />
        )}
        {selected?.images && <RecipeImages data={selected?.images} />}
        {recipeHasImages && <View style={$themedSeparatorBelowImages} />}
        {selected && (
          <RecipeSummary
            recipe={selected}
            servingsControl={
              selected.servings || hasIngredients ? (
                <IngredientScaleControl
                  servings={selected.servings}
                  value={ingredientScale}
                  onChange={(scale) => setIngredientScaleState({ recipeId, scale })}
                />
              ) : undefined
            }
            actions={
              <View style={themed($recipeActions)}>
                <Switch
                  value={cookMode}
                  onValueChange={setCookMode}
                  labelTx="recipeDetailScreen:keepScreenOn"
                  accessibilityLabel={t("recipeDetailScreen:keepScreenOn")}
                  labelPosition="left"
                  containerStyle={$cookModeRow}
                />
              </View>
            }
          />
        )}

        {selected && <View style={$themedSeparatorAboveIngredients} />}

        {selected && (
          <View style={$themedIngredientsContainer}>
            <View style={$ingredientsHeaderRow}>
              <Text
                preset="subheading"
                tx="recipeDetailsScreen:ingredients"
                style={$ingredientsTitle}
              />
              <PressableIcon
                icon="convert"
                size={18}
                onPress={() => setConverterVisible(true)}
                accessibilityRole="button"
                accessibilityLabel={t("measurementConverter:openA11y")}
                hitSlop={spacing.sm}
              />
            </View>
            {(() => {
              const sections = [...(selected.ingredientSections ?? [])].sort(
                (a, b) => a.ordinal - b.ordinal,
              )
              const totalLines = sections.reduce((n, s) => n + s.ingredients.length, 0)
              let lineIndex = 0
              const nodes: React.ReactNode[] = []
              for (let sectionIndex = 0; sectionIndex < sections.length; sectionIndex++) {
                const section = sections[sectionIndex]
                const lines = [...section.ingredients].sort((a, b) => a.ordinal - b.ordinal)
                if (section.title.trim()) {
                  nodes.push(
                    <Text
                      key={`section-title-${sectionIndex}-${section.ordinal}`}
                      preset="formLabel"
                      style={{ paddingTop: spacing.sm, paddingBottom: spacing.xs }}
                      text={section.title}
                    />,
                  )
                }
                for (let ingredientIndex = 0; ingredientIndex < lines.length; ingredientIndex++) {
                  const item = lines[ingredientIndex]
                  const isFirst = lineIndex === 0
                  const isLast = lineIndex === totalLines - 1
                  nodes.push(
                    <IngredientItem
                      key={`ingredient-${sectionIndex}-${ingredientIndex}-${lineIndex}-${item.ordinal}`}
                      ingredient={item}
                      index={lineIndex}
                      isFirst={isFirst}
                      isLast={isLast}
                      label={scaleIngredientLine(item.name, ingredientScale)}
                    />,
                  )
                  lineIndex += 1
                }
              }
              return nodes
            })()}
          </View>
        )}

        {selected &&
          (() => {
            const directions = selected.directions ?? []
            return (
              <View style={$themedDirectionsContainer}>
                <View style={$directionsHeaderRow}>
                  <Text preset="subheading" tx="recipeDetailsScreen:directions" />
                </View>
                {directions.map((item, index) => (
                  <View
                    key={index}
                    style={[
                      $themedListItemStyle,
                      index === 0 && $themedBorderTop,
                      index === directions.length - 1 && $themedBorderBottom,
                    ]}
                  >
                    <TouchableOpacity
                      onPress={() => toggleDirectionCompleted(index)}
                      style={[$directionItem, index !== directions.length - 1 && $themedSeparator]}
                    >
                      <DirectionText
                        ordinal={item?.ordinal}
                        text={item?.text ?? ""}
                        completed={completedDirections.has(index)}
                      />
                      {item?.image ? (
                        <AutoImage
                          source={{ uri: item.image }}
                          style={$directionImage as ImageStyle}
                        />
                      ) : null}
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )
          })()}

        {selected ? (
          <View style={$themedMadeSection}>
            <View style={$madeAction}>
              <Button
                tx="recipeDetailsScreen:madeThis"
                onPress={handlePressMadeThis}
                disabled={!canRecordMade}
                disabledStyle={$madeThisButtonDisabled}
                loading={recordRecipeMadeMutation.isPending}
              />
              {madeHoursAgo != null ? (
                <Text {...madeThisAgoTx(madeHoursAgo)} size="xs" style={$themedMadeThisAgo} />
              ) : null}
            </View>
            <MadeCountLabel count={selected.madeCount ?? 0} recipeId={recipeId} />
          </View>
        ) : null}
      </Screen>
    </>
  )
}

function madeThisAgoTx(hoursAgo: number): { tx: TxKeyPath; txOptions?: { count: number } } {
  if (hoursAgo < 1) return { tx: "recipeDetailsScreen:madeThisLessThanHourAgo" }
  return {
    tx:
      hoursAgo === 1
        ? "recipeDetailsScreen:madeThisHoursAgo"
        : "recipeDetailsScreen:madeThisHoursAgo_plural",
    txOptions: { count: hoursAgo },
  }
}

// #region Styles

const $listItemStyle: ThemedStyle<ViewStyle> = (theme) => ({
  backgroundColor: theme.colors.backgroundDim,
  paddingHorizontal: theme.spacing.md,
})

const $borderTop: ThemedStyle<ViewStyle> = (theme) => ({
  borderTopLeftRadius: theme.spacing.xs,
  borderTopRightRadius: theme.spacing.xs,
})

const $borderBottom: ThemedStyle<ViewStyle> = (theme) => ({
  borderBottomLeftRadius: theme.spacing.xs,
  borderBottomRightRadius: theme.spacing.xs,
})

const $directionsContainer: ThemedStyle<ViewStyle> = (theme) => ({
  padding: theme.spacing.md,
  paddingBottom: theme.spacing.xl,
})

const $ingredientsHeaderRow: ViewStyle = {
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "space-between",
  gap: spacing.sm,
  paddingBottom: spacing.md,
}

const $ingredientsTitle: TextStyle = {
  flexShrink: 1,
}

const $recipeActions: ThemedStyle<ViewStyle> = (theme) => ({
  marginHorizontal: theme.spacing.md,
})

const $directionsHeaderRow: ViewStyle = {
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "space-between",
  paddingBottom: spacing.md,
}

const $cookModeRow: ViewStyle = {
  minHeight: 44,
  justifyContent: "center",
}

const $separatorBelowImages: ThemedStyle<ViewStyle> = (theme) => ({
  height: 1,
  backgroundColor: theme.colors.separator,
  marginHorizontal: theme.spacing.sm,
  marginTop: theme.spacing.xs,
  marginBottom: theme.spacing.sm,
})

const $separatorAboveIngredients: ThemedStyle<ViewStyle> = (theme) => ({
  height: 1,
  backgroundColor: theme.colors.separator,
  marginHorizontal: theme.spacing.sm,
  marginTop: theme.spacing.md,
  marginBottom: theme.spacing.xs,
})

const $ingredientsContainer: ThemedStyle<ViewStyle> = (theme) => ({
  padding: theme.spacing.md,
  paddingTop: theme.spacing.xs,
  paddingBottom: theme.spacing.lg,
})

const $directionItem: ViewStyle = {
  padding: spacing.sm,
}

const $separator: ThemedStyle<ViewStyle> = (theme) => ({
  borderBottomWidth: 1,
  borderBottomColor: theme.colors.separator,
})

const $directionImage: ImageStyle = {
  width: 160,
  height: 160,
  borderRadius: 8,
  marginTop: spacing.sm,
}

const $madeSection: ThemedStyle<ViewStyle> = (theme) => ({
  padding: theme.spacing.md,
  paddingBottom: theme.spacing.xxl,
  gap: theme.spacing.md,
  alignItems: "center",
})

const $madeAction: ViewStyle = {
  alignSelf: "stretch",
  alignItems: "center",
  gap: spacing.xs,
}

const $madeThisButtonDisabled: ViewStyle = {
  opacity: 0.45,
}

const $madeThisAgo: ThemedStyle<TextStyle> = (theme) => ({
  color: theme.colors.textDim,
  textAlign: "center",
})

// #endregion
