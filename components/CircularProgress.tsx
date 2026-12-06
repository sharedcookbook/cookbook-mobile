import type { ThemedStyle } from "@/theme"
import { useThemedStyles } from "@/theme/useThemedStyles"
import { useEffect} from "react"
import { View, ViewStyle } from "react-native"
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated"

/** Stop short of a closed ring so a finished cycle doesn't look like the work is done. */
const CYCLE_FILL = 0.95

export interface CircularProgressProps {
  /**
   * Time for one fill. The ring then clears and starts again, so a long wait
   * keeps moving instead of sitting near full.
   * @default 2500
   */
  durationMs?: number
  /** @default 56 */
  size?: number
  /** @default 5 */
  strokeWidth?: number
  /** Read by screen readers. Pass a translated string. */
  accessibilityLabel?: string
}

/**
 * A ring that fills clockwise from the top, then resets and fills again until
 * it unmounts. Drawn with two clipped, rotating half rings so it needs no SVG.
 */
export function CircularProgress({
  durationMs = 2_500,
  size = 56,
  strokeWidth = 5,
  accessibilityLabel,
}: CircularProgressProps) {
  
  const progress = useSharedValue(0)

  useEffect(() => {
    progress.value = 0
    progress.value = withRepeat(
      withSequence(
        withTiming(CYCLE_FILL, { duration: durationMs, easing: Easing.linear }),
        // Snap empty. A timed return would play the ring backward between cycles.
        withTiming(0, { duration: 0 }),
      ),
      -1,
      false,
    )
    return () => {
      cancelAnimation(progress)
    }
  }, [durationMs, progress])

  const $rightHalfRotation = useAnimatedStyle(() => ({
    transform: [{ rotate: `${Math.min(progress.value, 0.5) * 360}deg` }],
  }))
  const $leftHalfRotation = useAnimatedStyle(() => ({
    transform: [{ rotate: `${Math.max(progress.value - 0.5, 0) * 360}deg` }],
  }))

  const half = size / 2
  const $box: ViewStyle = { width: size, height: size }
  const $halfBox: ViewStyle = {
    position: "absolute",
    top: 0,
    width: half,
    height: size,
    overflow: "hidden",
  }
  const $frame: ViewStyle = { position: "absolute", top: 0, width: size, height: size }
  const $ringShape: ViewStyle = {
    width: size,
    height: size,
    borderRadius: half,
    borderWidth: strokeWidth,
  }

  const $themedTrack = useThemedStyles($track)
  const $themedFill = useThemedStyles($fill)

  return (
    <View
      style={$box}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
    >
      <View style={[$ringShape, $themedTrack]} />
      <View style={[$halfBox, { left: half }]}>
        <Animated.View style={[$frame, { left: -half }, $rightHalfRotation]}>
          <View style={[$halfBox, { left: 0 }]}>
            <View style={[$ringShape, $themedFill]} />
          </View>
        </Animated.View>
      </View>
      <View style={[$halfBox, { left: 0 }]}>
        <Animated.View style={[$frame, { left: 0 }, $leftHalfRotation]}>
          <View style={[$halfBox, { left: half }]}>
            <View style={[$ringShape, $themedFill, { marginLeft: -half }]} />
          </View>
        </Animated.View>
      </View>
    </View>
  )
}

// #region Styles

const $track: ThemedStyle<ViewStyle> = (theme) => ({
  position: "absolute",
  borderColor: theme.colors.tintInactive,
})

const $fill: ThemedStyle<ViewStyle> = (theme) => ({
  borderColor: theme.colors.tint,
})

// #endregion
