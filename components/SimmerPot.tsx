import { Image } from "expo-image"
import { useEffect } from "react"
import { View, ViewStyle } from "react-native"
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from "react-native-reanimated"

const pot = require("../assets/images/simmer-pot.png")
const bubbleImage = require("../assets/images/crayon-bubble.png")

/** Width / height of the pot illustration. */
const IMAGE_ASPECT = 949 / 601

const BUBBLES = [
  { x: 0.18, delay: 0, scale: 1 },
  { x: 0.34, delay: 450, scale: 1.35 },
  { x: 0.5, delay: 900, scale: 0.8 },
  { x: 0.28, delay: 1300, scale: 1.1 },
  { x: 0.62, delay: 700, scale: 0.9 },
]

export interface SimmerPotProps {
  /** Edge length of the square this illustration sits in. @default 250 */
  size?: number
}

/**
 * A small pot of water. The pot stays still. A few bubbles rise through the
 * water and pop, then the simmer starts again.
 */
export function SimmerPot({ size = 250 }: SimmerPotProps) {
  const reduceMotion = useReducedMotion()
  const imageWidth = size
  const imageHeight = imageWidth / IMAGE_ASPECT
  const imageTop = (size - imageHeight) / 2

  const waterLeft = imageWidth * 0.08
  const waterWidth = imageWidth * 0.52
  const waterTop = imageTop + imageHeight * 0.2
  const waterHeight = imageHeight * 0.26
  const bubble = imageWidth * 0.07

  return (
    <View style={{ width: size, height: size }}>
      <Image
        source={pot}
        style={{
          position: "absolute",
          top: imageTop,
          left: 0,
          width: imageWidth,
          height: imageHeight,
        }}
        contentFit="fill"
      />
      <View
        style={[
          $water,
          { top: waterTop, left: waterLeft, width: waterWidth, height: waterHeight },
        ]}
      >
        {BUBBLES.map((item) => (
          <Bubble
            key={item.delay}
            delay={item.delay}
            left={waterWidth * item.x}
            diameter={bubble * item.scale}
            travel={waterHeight}
            reduceMotion={reduceMotion}
          />
        ))}
      </View>
    </View>
  )
}

function Bubble({
  delay,
  left,
  diameter,
  travel,
  reduceMotion,
}: {
  delay: number
  left: number
  diameter: number
  travel: number
  reduceMotion: boolean
}) {
  const progress = useSharedValue(reduceMotion ? 0.45 : 0)

  useEffect(() => {
    if (reduceMotion) return
    progress.value = withDelay(
      delay,
      withRepeat(withTiming(1, { duration: 1600, easing: Easing.out(Easing.quad) }), -1, false),
    )
    return () => {
      cancelAnimation(progress)
    }
  }, [delay, progress, reduceMotion])

  const $bubble = useAnimatedStyle(() => {
    const risen = progress.value
    const fadeIn = Math.min(1, risen / 0.2)
    const fadeOut = risen > 0.7 ? (1 - risen) / 0.3 : 1
    return {
      opacity: fadeIn * fadeOut,
      transform: [{ translateY: (1 - risen) * travel }],
    }
  })

  return (
    <Animated.View style={[{ position: "absolute", top: 0, left, width: diameter, height: diameter }, $bubble]}>
      <Image source={bubbleImage} style={{ width: diameter, height: diameter }} contentFit="contain" />
    </Animated.View>
  )
}

const $water: ViewStyle = {
  position: "absolute",
  overflow: "hidden",
}
