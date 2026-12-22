import { Image } from "expo-image"
import { useIsFocused } from "expo-router/react-navigation"
import { useEffect } from "react"
import { StyleSheet, View, type ViewStyle } from "react-native"
import Animated, {
  cancelAnimation,
  Easing,
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated"

const idleImage = require("@/assets/images/recipe-assistant.png")
const thinkingImage = require("@/assets/images/recipe-assistant-thinking.png")
const writingImage = require("@/assets/images/recipe-assistant-writing.png")
const yawningImage = require("@/assets/images/recipe-assistant-yawning.png")
const liftingPencilImage = require("@/assets/images/recipe-assistant-lifting-pencil.png")
const scratchingHeadImage = require("@/assets/images/recipe-assistant-scratching-head.png")
const ticks = Array.from({ length: 21 }, (_, index) => index)
const ticksPerRepeat = 4
const blinkCrop = { left: 62, top: 149, width: 114, height: 34 }
const yawnCrop = { left: 58, top: 145, width: 124, height: 65 }
const scratchCrop = { left: 173, top: 113, width: 93, height: 100 }

export interface RecipeAssistantProps {
  size: number
  pose?: "resting" | "writing" | "thinking" | "greeting"
  animate?: boolean
}

export function RecipeAssistant({ size, pose = "resting", animate = true }: RecipeAssistantProps) {
  const working = pose === "thinking"
  const writing = pose === "writing"
  const greeting = pose === "greeting"
  const resting = pose === "resting"
  const scale = size / 384
  const coreWidth = scale * 288
  const width = writing || greeting ? scale * 331 : coreWidth
  const tickSpacing = coreWidth * 0.092
  const focused = useIsFocused()
  const reduceMotion = useReducedMotion()
  const moving = focused && animate && !reduceMotion
  const rotation = useSharedValue(0)
  const blink = useSharedValue(0)
  const action = useSharedValue(0)

  useEffect(() => {
    rotation.value = 0
    if (!working || !moving) return
    rotation.value = withRepeat(withTiming(1, { duration: 1650, easing: Easing.linear }), -1)
    return () => cancelAnimation(rotation)
  }, [moving, rotation, working])

  useEffect(() => {
    blink.value = 0
    if (!moving || !resting) return
    blink.value = withRepeat(
      withSequence(
        withDelay(4700, withTiming(1, { duration: 65 })),
        withDelay(85, withTiming(0, { duration: 85 })),
      ),
      -1,
    )
    return () => cancelAnimation(blink)
  }, [blink, moving, resting])

  useEffect(() => {
    action.value = 0
    if (!moving) return

    const play = () => {
      const enter = withTiming(1, { duration: 135 })
      const leave = withTiming(0, { duration: 150 })
      if (working) {
        return withSequence(
          enter,
          withTiming(1.35, { duration: 145 }),
          withTiming(1, { duration: 145 }),
          withTiming(1.35, { duration: 145 }),
          withTiming(1, { duration: 145 }),
          leave,
        )
      }
      return withSequence(enter, withDelay(resting ? 625 : 300, leave))
    }
    if (greeting) {
      action.value = withDelay(220, play())
      return () => cancelAnimation(action)
    }

    const firstPause = resting ? 16500 : writing ? 1250 : 2400
    const repeatPause = resting ? 24000 : writing ? 9500 : 8000
    action.value = withSequence(
      withDelay(firstPause, play()),
      withRepeat(withDelay(repeatPause, play()), -1),
    )
    return () => cancelAnimation(action)
  }, [action, greeting, moving, resting, working, writing])

  const $baseFrame = useAnimatedStyle(() => ({
    opacity: writing || greeting ? 1 - action.value : 1,
  }))
  const $liftFrame = useAnimatedStyle(() => ({ opacity: action.value }))

  // The markings repeat every four ticks, so wrapping the strip looks like a continuous turn.
  const $turn = useAnimatedStyle(() => ({
    transform: [{ translateX: -rotation.value * tickSpacing * ticksPerRepeat }],
  }))

  return (
    <View
      style={{ width, height: size }}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Animated.View style={[StyleSheet.absoluteFill, $baseFrame]}>
        <Image
          source={writing ? writingImage : working ? thinkingImage : idleImage}
          style={[
            StyleSheet.absoluteFill,
            greeting && { left: (width - coreWidth) / 2, width: coreWidth },
          ]}
          contentFit="fill"
        />
      </Animated.View>
      {writing || greeting ? (
        <Animated.View style={[StyleSheet.absoluteFill, $liftFrame]}>
          <Image source={liftingPencilImage} style={StyleSheet.absoluteFill} contentFit="fill" />
        </Animated.View>
      ) : null}
      {resting ? (
        <>
          <AssistantDetail source={yawningImage} crop={blinkCrop} scale={scale} frame={blink} />
          <AssistantDetail source={yawningImage} crop={yawnCrop} scale={scale} frame={action} />
        </>
      ) : null}
      {working ? (
        <AssistantDetail
          source={scratchingHeadImage}
          crop={scratchCrop}
          scale={scale}
          frame={action}
        />
      ) : null}
      {!writing ? (
        <Animated.View style={[$dial, $baseFrame, { top: size * 0.734, height: size * 0.073 }]}>
          <Animated.View style={[$ticks, $turn]}>
            {ticks.map((tick) => (
              <View
                key={tick}
                style={[
                  $tick,
                  {
                    left: tick * tickSpacing,
                    width: Math.max(1, size * 0.024),
                    height: size * (tick % ticksPerRepeat === 0 ? 0.073 : 0.042),
                  },
                ]}
              />
            ))}
          </Animated.View>
        </Animated.View>
      ) : null}
      {working ? (
        <View
          style={[
            $marker,
            {
              top: size * 0.676,
              left: width / 2 - size * 0.031,
              width: size * 0.062,
              height: size * 0.039,
            },
          ]}
        />
      ) : null}
    </View>
  )
}

// Keep the shell fixed and reveal only the part of the drawing that changes.
function AssistantDetail({
  source,
  crop,
  scale,
  frame,
}: {
  source: number
  crop: typeof blinkCrop
  scale: number
  frame: SharedValue<number>
}) {
  const $frame = useAnimatedStyle(() => ({
    opacity: Math.min(1, frame.value),
    transform: [{ rotate: `${Math.max(0, frame.value - 1) * 12}deg` }],
  }))

  return (
    <Animated.View
      style={[
        $detail,
        {
          left: crop.left * scale,
          top: crop.top * scale,
          width: crop.width * scale,
          height: crop.height * scale,
        },
        $frame,
      ]}
    >
      <Image
        source={source}
        style={{
          position: "absolute",
          left: -crop.left * scale,
          top: -crop.top * scale,
          width: 288 * scale,
          height: 384 * scale,
        }}
        contentFit="fill"
      />
    </Animated.View>
  )
}

const $detail: ViewStyle = {
  position: "absolute",
  overflow: "hidden",
  transformOrigin: "right bottom",
}
const $dial: ViewStyle = { position: "absolute", left: "13%", right: "13%", overflow: "hidden" }
const $ticks: ViewStyle = { flex: 1 }
const $tick: ViewStyle = {
  position: "absolute",
  top: 0,
  borderRadius: 2,
  backgroundColor: "#332C24",
}
const $marker: ViewStyle = { position: "absolute", borderRadius: 2, backgroundColor: "#A3493E" }
