import { typography } from "@/theme"
import { Image } from "expo-image"
import { useEffect } from "react"
import { Text, TextStyle, View, ViewStyle } from "react-native"
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated"

const eggTimer = require("../assets/images/egg-timer.png")

/** Width / height of the egg illustration. */
const IMAGE_ASPECT = 768 / 977
/** The dial is printed for this many minutes. */
const DIAL_MINUTES = 30
/** How much of the scale is visible across the front at once. */
const VISIBLE_MINUTES = 18
const LABELS = new Set([0, 10, 15, 20, 25, 30])

export interface EggTimerProps {
  /**
   * How long the dial takes to turn from the start back to 0.
   * @default 5000
   */
  durationMs?: number
  /** Height of the egg. @default 240 */
  size?: number
  /** Read by screen readers. Pass a translated string. */
  accessibilityLabel?: string
}

/**
 * A kitchen egg timer. The bottom stays still, red marker included. The top
 * dial turns toward 0, then starts the countdown again.
 */
export function EggTimer({ durationMs = 5_000, size = 240, accessibilityLabel }: EggTimerProps) {
  const reduceMotion = useReducedMotion()
  const progress = useSharedValue(0)
  const height = size
  const width = size * IMAGE_ASPECT
  const dialWidth = width * 0.72
  const pxPerMinute = dialWidth / VISIBLE_MINUTES

  useEffect(() => {
    if (reduceMotion) {
      progress.value = 10 / DIAL_MINUTES
      return
    }
    progress.value = 0
    progress.value = withRepeat(
      withSequence(
        withTiming(1, { duration: durationMs, easing: Easing.linear }),
        withTiming(0, { duration: 0 }),
      ),
      -1,
      false,
    )
    return () => {
      cancelAnimation(progress)
    }
  }, [durationMs, progress, reduceMotion])

  const $dial = useAnimatedStyle(() => {
    const minute = DIAL_MINUTES * (1 - progress.value)
    return {
      transform: [{ translateX: dialWidth / 2 - minute * pxPerMinute }],
    }
  })

  const dialTop = height * 0.5
  const dialHeight = height * 0.12

  return (
    <View
      style={{ width, height }}
      accessible={accessibilityLabel != null}
      accessibilityRole={accessibilityLabel != null ? "progressbar" : undefined}
      accessibilityLabel={accessibilityLabel}
    >
      <Image source={eggTimer} style={{ width, height }} contentFit="fill" />
      <View
        style={[
          $dialWindow,
          {
            top: dialTop,
            height: dialHeight,
            width: dialWidth,
            left: (width - dialWidth) / 2,
          },
        ]}
      >
        <Animated.View style={[{ height: dialHeight }, $dial]}>
          {Array.from({ length: DIAL_MINUTES + 1 }, (_, minute) => (
            <DialMark
              key={minute}
              minute={minute}
              pxPerMinute={pxPerMinute}
              dialHeight={dialHeight}
            />
          ))}
        </Animated.View>
      </View>
    </View>
  )
}

function DialMark({
  minute,
  pxPerMinute,
  dialHeight,
}: {
  minute: number
  pxPerMinute: number
  dialHeight: number
}) {
  const labeled = LABELS.has(minute)
  const major = minute % 5 === 0
  const tickHeight = dialHeight * (labeled ? 0.28 : major ? 0.2 : 0.12)

  return (
    <View style={[$mark, { left: minute * pxPerMinute }]}>
      {labeled ? (
        <Text
          allowFontScaling={false}
          style={[$markLabel, { fontSize: dialHeight * 0.42, lineHeight: dialHeight * 0.46 }]}
        >
          {minute}
        </Text>
      ) : (
        <View style={{ height: dialHeight * 0.46 }} />
      )}
      <View
        style={[
          $tick,
          {
            height: tickHeight,
            width: labeled ? 2 : 1.5,
          },
        ]}
      />
    </View>
  )
}

const $dialWindow: ViewStyle = {
  position: "absolute",
  overflow: "hidden",
}

const $mark: ViewStyle = {
  position: "absolute",
  bottom: 0,
  alignItems: "center",
  width: 36,
  marginLeft: -18,
}

const $markLabel: TextStyle = {
  fontFamily: typography.primary.bold,
  color: "#1C1916",
  textAlign: "center",
}

const $tick: ViewStyle = {
  backgroundColor: "#1C1916",
  borderRadius: 1,
}
