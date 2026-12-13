import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { TextStyle, View, ViewStyle } from "react-native"
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated"

import type { TxKeyPath } from "@/i18n"
import { spacing } from "@/theme"

import { LoadingVisual, pickLoadingVisual, type LoadingVisualKind } from "./LoadingVisual"
import { Screen } from "./Screen"
import { Text } from "./Text"

const MESSAGE_DURATION_MS = 5_000
const MESSAGE_FADE_MS = 250
const DOT_INTERVAL_MS = 450
const MAX_DOTS = 3

const VISUAL_COPY: Record<LoadingVisualKind, { active: TxKeyPath; hangTight: TxKeyPath }> = {
  cooking: {
    active: "loadingScreen:stillCooking",
    hangTight: "loadingScreen:stillCookingHangTight",
  },
  timer: {
    active: "loadingScreen:countingDown",
    hangTight: "loadingScreen:countingDownHangTight",
  },
  toaster: {
    active: "loadingScreen:stillToasting",
    hangTight: "loadingScreen:stillToastingHangTight",
  },
  simmer: {
    active: "loadingScreen:stillSimmering",
    hangTight: "loadingScreen:stillSimmeringHangTight",
  },
}

/**
 * A full-screen loading indicator. One illustration is chosen at random, with
 * a matching line and typing dots. After a short wait the line adds "hang tight".
 */
export function LoadingScreen() {
  const { t } = useTranslation()
  const reduceMotion = useReducedMotion()
  const [visual] = useState(pickLoadingVisual)
  const [hangTight, setHangTight] = useState(false)
  const [dotCount, setDotCount] = useState(1)

  const copy = VISUAL_COPY[visual]
  const targetText = t(hangTight ? copy.hangTight : copy.active)
  const [displayedText, setDisplayedText] = useState(targetText)

  const textOpacity = useSharedValue(1)
  const $textRowAnimated = useAnimatedStyle(() => ({ opacity: textOpacity.value }))

  useEffect(() => {
    const timer = setTimeout(() => setHangTight(true), MESSAGE_DURATION_MS)
    return () => clearTimeout(timer)
  }, [])

  if (reduceMotion && displayedText !== targetText) {
    setDisplayedText(targetText)
  }

  useEffect(() => {
    if (targetText === displayedText || reduceMotion) return
    textOpacity.set(withTiming(0, { duration: MESSAGE_FADE_MS }))
    const timer = setTimeout(() => {
      setDisplayedText(targetText)
      textOpacity.set(withTiming(1, { duration: MESSAGE_FADE_MS }))
    }, MESSAGE_FADE_MS)
    return () => clearTimeout(timer)
  }, [targetText, displayedText, reduceMotion, textOpacity])

  useEffect(() => {
    const timer = setInterval(() => setDotCount((c) => (c % MAX_DOTS) + 1), DOT_INTERVAL_MS)
    return () => clearInterval(timer)
  }, [])

  return (
    <Screen style={$root} preset="fixed" contentContainerStyle={$container}>
      <View style={$visual}>
        <LoadingVisual visual={visual} />
      </View>
      <Animated.View style={[$textRow, $textRowAnimated]}>
        <Text preset="subheading" text={displayedText} />
        {Array.from({ length: MAX_DOTS }, (_, i) => (
          <Text
            key={i}
            preset="subheading"
            text="."
            style={i < dotCount ? undefined : $hiddenDot}
          />
        ))}
      </Animated.View>
    </Screen>
  )
}

const $root: ViewStyle = {
  flex: 1,
}

const $container: ViewStyle = {
  flex: 1,
  justifyContent: "center",
  alignItems: "center",
}

const $visual: ViewStyle = {
  marginBottom: spacing.lg,
}

const $textRow: ViewStyle = {
  flexDirection: "row",
  alignItems: "center",
}

const $hiddenDot: TextStyle = {
  opacity: 0,
}
