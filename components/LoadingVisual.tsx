import { Image } from "expo-image"
import { useState } from "react"
import { ImageStyle, View, ViewStyle } from "react-native"
import { useReducedMotion } from "react-native-reanimated"

import { EggTimer } from "./EggTimer"
import { SimmerPot } from "./SimmerPot"
import { Toaster } from "./Toaster"

const loadingImage = require("../assets/images/loading.webp")

const DEFAULT_SIZE = 175

export const LOADING_VISUALS = ["cooking", "timer", "toaster", "simmer"] as const

export type LoadingVisualKind = (typeof LOADING_VISUALS)[number]

export function pickLoadingVisual(): LoadingVisualKind {
  return LOADING_VISUALS[Math.floor(Math.random() * LOADING_VISUALS.length)]
}

export interface LoadingVisualProps {
  /** Edge length of the illustration box. @default 175 */
  size?: number
  /** Which illustration to show. Chosen at random when omitted. */
  visual?: LoadingVisualKind
}

/**
 * One loading illustration, chosen once per wait: the oven, egg timer,
 * toaster, or simmering pot.
 */
export function LoadingVisual({ size = DEFAULT_SIZE, visual }: LoadingVisualProps) {
  const reduceMotion = useReducedMotion()
  const [picked] = useState(pickLoadingVisual)
  const shown = visual ?? picked

  const $frame: ViewStyle = {
    width: size,
    height: size,
    alignItems: "center",
    justifyContent: "center",
  }
  const $image: ImageStyle = { width: size, height: size }

  return (
    <View style={$frame}>
      {shown === "cooking" ? (
        <Image
          source={loadingImage}
          style={$image}
          contentFit="contain"
          autoplay={!reduceMotion}
        />
      ) : null}
      {shown === "timer" ? <EggTimer size={size} /> : null}
      {shown === "toaster" ? <Toaster size={size} /> : null}
      {shown === "simmer" ? <SimmerPot size={size} /> : null}
    </View>
  )
}
