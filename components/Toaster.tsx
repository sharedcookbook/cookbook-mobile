import { Image } from "expo-image"
import { useEffect } from "react"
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
import { View } from "react-native"

const toaster = require("../assets/images/toaster.png")
const squiggle = require("../assets/images/heat-squiggle.png")

/** Width / height of the toaster illustration. */
const IMAGE_ASPECT = 982 / 808
/** Width / height of one heat squiggle. */
const SQUIGGLE_ASPECT = 426 / 878

const WISPS = [
  { x: 0.28, delay: 0 },
  { x: 0.46, delay: 380 },
  { x: 0.62, delay: 760 },
]

export interface ToasterProps {
  /** Edge length of the square this illustration sits in. @default 250 */
  size?: number
}

/**
 * A toaster. The body stays still. Red squiggles rise off the slots and fade.
 */
export function Toaster({ size = 250 }: ToasterProps) {
  const reduceMotion = useReducedMotion()
  const imageWidth = size * 0.86
  const imageHeight = imageWidth / IMAGE_ASPECT
  const imageLeft = (size - imageWidth) / 2
  const imageTop = size - imageHeight
  const squiggleHeight = imageTop * 0.9
  const squiggleWidth = squiggleHeight * SQUIGGLE_ASPECT

  return (
    <View style={{ width: size, height: size }}>
      <Image
        source={toaster}
        style={{
          position: "absolute",
          top: imageTop,
          left: imageLeft,
          width: imageWidth,
          height: imageHeight,
        }}
        contentFit="fill"
      />
      {WISPS.map((wisp) => (
        <HeatWisp
          key={wisp.x}
          left={imageLeft + imageWidth * wisp.x - squiggleWidth / 2}
          top={imageTop - squiggleHeight * 0.25}
          width={squiggleWidth}
          height={squiggleHeight}
          delay={wisp.delay}
          travel={imageTop * 0.55}
          reduceMotion={!!reduceMotion}
        />
      ))}
    </View>
  )
}

function HeatWisp({
  left,
  top,
  width,
  height,
  delay,
  travel,
  reduceMotion,
}: {
  left: number
  top: number
  width: number
  height: number
  delay: number
  travel: number
  reduceMotion: boolean
}) {
  const progress = useSharedValue(reduceMotion ? 0.35 : 0)

  useEffect(() => {
    if (reduceMotion) return
    progress.value = withDelay(
      delay,
      withRepeat(withTiming(1, { duration: 1500, easing: Easing.linear }), -1, false),
    )
    return () => {
      cancelAnimation(progress)
    }
  }, [delay, progress, reduceMotion])

  const $wisp = useAnimatedStyle(() => {
    const risen = progress.value
    const fadeIn = Math.min(1, risen / 0.18)
    const fadeOut = risen > 0.62 ? (1 - risen) / 0.38 : 1
    return {
      opacity: fadeIn * fadeOut,
      transform: [{ translateY: -risen * travel }],
    }
  })

  return (
    <Animated.View style={[{ position: "absolute", left, top, width, height }, $wisp]}>
      <Image source={squiggle} style={{ width, height }} contentFit="contain" />
    </Animated.View>
  )
}
