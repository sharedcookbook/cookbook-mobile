import { CustomBackButton } from "@/components/CustomBackButton"
import { Screen } from "@/components/Screen"
import { Text } from "@/components/Text"
import type { ThemedStyle } from "@/theme"
import { spacing } from "@/theme"
import { useThemedStyles } from "@/theme/useThemedStyles"
import { useEffect} from "react"
import { View, ViewStyle } from "react-native"
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated"

/** Trailing space so ingredient lines end at different lengths without overflowing. */
const INGREDIENT_TRAILING = [spacing.xl, spacing.xxl, spacing.md, spacing.xxxl] as const
const DIRECTION_WIDTHS = ["92%", "80%", "68%"] as const

export interface RecipeDetailsSkeletonProps {
  /** Title already known from the cookbook list. Omitted for a cold open. */
  title?: string
  /**
   * Whether the recipe has photos. True keeps the title under the hero.
   * False places it where a photo-less recipe puts the title. Omitted when unknown.
   */
  hasImages?: boolean
  onBack: () => void
}

/**
 * Recipe-shaped placeholders for a short fetch. No status label: the page
 * itself is the waiting state.
 */
export function RecipeDetailsSkeleton({ title, hasImages, onBack }: RecipeDetailsSkeletonProps) {
  
  const opacity = useSharedValue(0.55)

  const $pulse = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }))

  useEffect(() => {
    opacity.set(withRepeat(withTiming(1, { duration: 900 }), -1, true))
    return () => {
      cancelAnimation(opacity)
    }
  }, [opacity])

  const $hero = useThemedStyles($heroStyle)
  const $rule = useThemedStyles($ruleStyle)
  const $bar = useThemedStyles($barStyle)
  const $titleBar = useThemedStyles($titleBarStyle)
  const $authorBar = useThemedStyles($authorBarStyle)
  const $metaCard = useThemedStyles($metaCardStyle)
  const $metaBlock = useThemedStyles($metaBlockStyle)
  const $summary = useThemedStyles($summaryStyle)
  const $summaryWithoutImage = useThemedStyles($summaryWithoutImageStyle)
  const $section = useThemedStyles($sectionStyle)
  const $group = useThemedStyles($groupStyle)
  const $line = useThemedStyles($lineStyle)
  const $dividedLine = useThemedStyles($dividedLineStyle)
  const $mark = useThemedStyles($markStyle)
  const $action = useThemedStyles($actionStyle)

  const knownTitle = title?.trim() ? title : undefined
  const showHero = hasImages !== false

  return (
    <Screen preset="scroll" safeAreaEdges={showHero ? [] : ["top"]}>
      {showHero ? <Animated.View style={[$hero, $pulse]} /> : null}
      <CustomBackButton onPress={onBack} top={showHero ? spacing.xl : spacing.sm} />
      {showHero ? <View style={$rule} /> : null}

      <View style={showHero ? $summary : $summaryWithoutImage}>
        {knownTitle ? (
          <Text preset="heading" weight="normal" text={knownTitle} />
        ) : (
          <Animated.View style={[$titleBar, $pulse]} />
        )}
        <Animated.View style={[$authorBar, $pulse]} />
        <View style={$metaCard}>
          <Animated.View style={[$metaBlock, $pulse]} />
          <Animated.View style={[$metaBlock, $pulse]} />
          <Animated.View style={[$metaBlock, $pulse]} />
        </View>
        <Animated.View style={[$bar, $pulse, { width: "100%" }]} />
        <Animated.View style={[$bar, $pulse, { width: "84%" }]} />
      </View>

      <View style={$section}>
        <Text preset="subheading" tx="recipeDetailsScreen:ingredients" />
        <View style={$group}>
          {INGREDIENT_TRAILING.map((trailing, index) => (
            <View
              key={trailing}
              style={index < INGREDIENT_TRAILING.length - 1 ? $dividedLine : $line}
            >
              <Animated.View style={[$mark, $pulse]} />
              <Animated.View style={[$bar, $pulse, $lineBar, { marginRight: trailing }]} />
            </View>
          ))}
        </View>
      </View>

      <View style={$section}>
        <Text preset="subheading" tx="recipeDetailsScreen:directions" />
        <View style={$group}>
          {DIRECTION_WIDTHS.map((width, index) => (
            <View key={width} style={index < DIRECTION_WIDTHS.length - 1 ? $dividedLine : $line}>
              <Animated.View style={[$bar, $pulse, { width }]} />
            </View>
          ))}
        </View>
      </View>

      <View style={$section}>
        <Animated.View style={[$action, $pulse]} />
      </View>
    </Screen>
  )
}

const $lineBar: ViewStyle = {
  flex: 1,
}

// #region Styles

const $heroStyle: ThemedStyle<ViewStyle> = (theme) => ({
  width: "100%",
  aspectRatio: 4 / 3,
  backgroundColor: theme.colors.border,
})

const $ruleStyle: ThemedStyle<ViewStyle> = (theme) => ({
  height: 1,
  backgroundColor: theme.colors.separator,
  marginHorizontal: theme.spacing.sm,
  marginTop: theme.spacing.xs,
})

const $barStyle: ThemedStyle<ViewStyle> = (theme) => ({
  height: theme.spacing.md,
  borderRadius: theme.spacing.xs,
  backgroundColor: theme.colors.border,
})

const $titleBarStyle: ThemedStyle<ViewStyle> = (theme) => ({
  height: theme.spacing.lg,
  width: "72%",
  borderRadius: theme.spacing.xs,
  backgroundColor: theme.colors.border,
})

const $authorBarStyle: ThemedStyle<ViewStyle> = (theme) => ({
  height: theme.spacing.sm,
  width: "36%",
  borderRadius: theme.spacing.xs,
  backgroundColor: theme.colors.border,
})

const $summaryStyle: ThemedStyle<ViewStyle> = (theme) => ({
  paddingHorizontal: theme.spacing.sm,
  paddingTop: theme.spacing.sm,
  gap: theme.spacing.sm,
})

/** Matches a photo-less recipe: the title sits `xxxl` below the safe area. */
const $summaryWithoutImageStyle: ThemedStyle<ViewStyle> = (theme) => ({
  paddingHorizontal: theme.spacing.sm,
  paddingTop: theme.spacing.xxxl,
  gap: theme.spacing.sm,
})

const $metaCardStyle: ThemedStyle<ViewStyle> = (theme) => ({
  flexDirection: "row",
  justifyContent: "space-evenly",
  alignItems: "center",
  backgroundColor: theme.colors.tintInactive,
  borderRadius: theme.spacing.md,
  borderColor: theme.colors.border,
  borderWidth: theme.spacing.xxxs,
  paddingVertical: theme.spacing.md,
})

const $metaBlockStyle: ThemedStyle<ViewStyle> = (theme) => ({
  width: theme.spacing.xxl,
  height: theme.spacing.xl,
  borderRadius: theme.spacing.xs,
  backgroundColor: theme.colors.border,
})

const $sectionStyle: ThemedStyle<ViewStyle> = (theme) => ({
  padding: theme.spacing.md,
  gap: theme.spacing.md,
})

const $groupStyle: ThemedStyle<ViewStyle> = (theme) => ({
  backgroundColor: theme.colors.backgroundDim,
  borderRadius: theme.spacing.xs,
  overflow: "hidden",
})

const $lineStyle: ThemedStyle<ViewStyle> = (theme) => ({
  flexDirection: "row",
  alignItems: "center",
  gap: theme.spacing.sm,
  paddingHorizontal: theme.spacing.md,
  paddingVertical: theme.spacing.sm,
})

const $dividedLineStyle: ThemedStyle<ViewStyle> = (theme) => ({
  ...$lineStyle(theme),
  borderBottomWidth: 1,
  borderBottomColor: theme.colors.separator,
})

const $markStyle: ThemedStyle<ViewStyle> = (theme) => ({
  width: theme.spacing.lg,
  height: theme.spacing.lg,
  borderRadius: theme.spacing.xxs,
  backgroundColor: theme.colors.border,
})

const $actionStyle: ThemedStyle<ViewStyle> = (theme) => ({
  height: 56,
  borderRadius: 4,
  backgroundColor: theme.colors.border,
})

// #endregion
