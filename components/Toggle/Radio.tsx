import { useAppTheme } from "@/theme/context"
import { useEffect, useState } from "react"
import { Animated, StyleProp, View, ViewStyle } from "react-native"
import { $styles } from "../../theme"
import { $inputOuterBase, BaseToggleInputProps, Toggle, ToggleProps } from "./Toggle"

export interface RadioToggleProps extends Omit<ToggleProps<RadioInputProps>, "ToggleInput"> {
  /**
   * Optional style prop that affects the dot View.
   */
  inputDetailStyle?: ViewStyle
}

type RadioInputProps = BaseToggleInputProps<RadioToggleProps>

/**
 * @param {RadioToggleProps} props - The props for the `Radio` component.
 * @returns {JSX.Element} The rendered `Radio` component.
 */
export function Radio(props: RadioToggleProps) {
  return <Toggle accessibilityRole="radio" {...props} ToggleInput={RadioInput} />
}

function RadioInput(props: RadioInputProps) {
  const {
    on,
    status,
    disabled,
    outerStyle: $outerStyleOverride,
    innerStyle: $innerStyleOverride,
    detailStyle: $detailStyleOverride,
  } = props

  const {
    theme: { colors },
  } = useAppTheme()

  const [opacity] = useState(() => new Animated.Value(0))

  useEffect(() => {
    Animated.timing(opacity, {
      toValue: on ? 1 : 0,
      duration: 300,
      useNativeDriver: true,
    }).start()
  }, [on, opacity])

  const offBackgroundColor =
    (disabled && colors.border) ||
    (status === "error" && colors.errorBackground) ||
    colors.background

  const outerBorderColor =
    (disabled && colors.border) ||
    (status === "error" && colors.error) ||
    (!on && colors.text) ||
    colors.palette.secondary500

  const onBackgroundColor =
    (disabled && colors.transparent) ||
    (status === "error" && colors.errorBackground) ||
    colors.backgroundDim

  const dotBackgroundColor =
    (disabled && colors.textDim) ||
    (status === "error" && colors.error) ||
    colors.palette.secondary500

  return (
    <View
      style={[
        $inputOuter,
        { backgroundColor: offBackgroundColor, borderColor: outerBorderColor },
        $outerStyleOverride,
      ]}
    >
      <Animated.View
        style={[
          $styles.toggleInner,
          { backgroundColor: onBackgroundColor },
          $innerStyleOverride,
          { opacity },
        ]}
      >
        <View
          style={[$radioDetail, { backgroundColor: dotBackgroundColor }, $detailStyleOverride]}
        />
      </Animated.View>
    </View>
  )
}

const $radioDetail: ViewStyle = {
  width: 12,
  height: 12,
  borderRadius: 6,
}

const $inputOuter: StyleProp<ViewStyle> = [$inputOuterBase, { borderRadius: 12 }]
