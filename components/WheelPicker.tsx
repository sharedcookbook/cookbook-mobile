import { Text } from "@/components/Text"
import { translate, type TxKeyPath } from "@/i18n"
import type { ThemedStyle } from "@/theme"
import { useThemedStyles } from "@/theme/useThemedStyles"
import { useRef, useState } from "react"
import {
  Pressable,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  ScrollView,
  TextStyle,
  View,
  ViewStyle,
} from "react-native"

const ITEM_HEIGHT = 44
const VISIBLE_ITEMS = 5
const WHEEL_HEIGHT = ITEM_HEIGHT * VISIBLE_ITEMS
const SIDE_PADDING = ITEM_HEIGHT * Math.floor(VISIBLE_ITEMS / 2)

export type WheelOption<T extends string | number> = {
  value: T
  /** Shown on the row. Prefer this over `label`. */
  tx?: TxKeyPath
  /** Numeric labels that are the same in every language, such as "1/2". */
  label?: string
  a11y?: TxKeyPath
}

export interface WheelPickerProps<T extends string | number> {
  options: readonly WheelOption<T>[]
  value: T
  onChange: (value: T) => void
  accessibilityLabel: string
}

function optionLabel<T extends string | number>(option: WheelOption<T>): string {
  if (option.a11y) return translate(option.a11y)
  if (option.tx) return translate(option.tx)
  return option.label ?? ""
}

export function WheelPicker<T extends string | number>({
  options,
  value,
  onChange,
  accessibilityLabel,
}: WheelPickerProps<T>) {
  const initialIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  )
  const scrollRef = useRef<ScrollView>(null)
  const aligned = useRef(false)
  const [offset, setOffset] = useState(initialIndex * ITEM_HEIGHT)
  const $wheel = useThemedStyles($wheelStyle)
  const $selection = useThemedStyles($selectionStyle)

  const selected = options[initialIndex]

  const scrollToIndex = (index: number, animated: boolean) => {
    scrollRef.current?.scrollTo({ y: index * ITEM_HEIGHT, animated })
  }

  const commitOffset = (y: number) => {
    const index = Math.min(options.length - 1, Math.max(0, Math.round(y / ITEM_HEIGHT)))
    const next = options[index]
    if (!next || next.value === value) return
    onChange(next.value)
  }

  const onLayout = (event: LayoutChangeEvent) => {
    if (aligned.current || event.nativeEvent.layout.height <= 0) return
    aligned.current = true
    scrollToIndex(initialIndex, false)
  }

  const onScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    commitOffset(event.nativeEvent.contentOffset.y)
  }

  return (
    <View
      style={$wheel}
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ text: selected ? optionLabel(selected) : "" }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(event) => {
        const nextIndex =
          event.nativeEvent.actionName === "increment" ? initialIndex + 1 : initialIndex - 1
        const next = options[nextIndex]
        if (!next) return
        scrollToIndex(nextIndex, true)
        onChange(next.value)
      }}
    >
      <View pointerEvents="none" style={$selection} />
      <ScrollView
        ref={scrollRef}
        style={$scroller}
        contentContainerStyle={$content}
        showsVerticalScrollIndicator={false}
        snapToInterval={ITEM_HEIGHT}
        decelerationRate="fast"
        nestedScrollEnabled
        scrollEventThrottle={16}
        contentOffset={{ x: 0, y: initialIndex * ITEM_HEIGHT }}
        onLayout={onLayout}
        onScroll={(event) => setOffset(event.nativeEvent.contentOffset.y)}
        onMomentumScrollEnd={onScrollEnd}
        onScrollEndDrag={(event) => {
          if (event.nativeEvent.velocity?.y) return
          onScrollEnd(event)
        }}
      >
        {options.map((option, index) => {
          const distance = Math.abs(index * ITEM_HEIGHT - offset) / ITEM_HEIGHT
          const opacity = Math.max(0.35, 1 - distance * 0.65)
          return (
            <Pressable
              key={String(option.value)}
              accessible={false}
              onPress={() => {
                scrollToIndex(index, true)
                if (option.value !== value) onChange(option.value)
              }}
            >
              <View style={[$row, { opacity }]}>
                <Text
                  tx={option.tx}
                  text={option.tx ? undefined : option.label}
                  numberOfLines={1}
                  size="md"
                  style={$rowLabel}
                />
              </View>
            </Pressable>
          )
        })}
      </ScrollView>
    </View>
  )
}

const $wheelStyle: ThemedStyle<ViewStyle> = () => ({
  height: WHEEL_HEIGHT,
  overflow: "hidden",
})

const $selectionStyle: ThemedStyle<ViewStyle> = (theme) => ({
  position: "absolute",
  left: theme.spacing.xxs,
  right: theme.spacing.xxs,
  top: SIDE_PADDING,
  height: ITEM_HEIGHT,
  borderTopWidth: 1,
  borderBottomWidth: 1,
  borderColor: theme.colors.border,
  backgroundColor: theme.colors.backgroundDim,
  borderRadius: theme.spacing.xxs,
})

const $scroller: ViewStyle = {
  position: "absolute",
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
}

const $content: ViewStyle = {
  paddingVertical: SIDE_PADDING,
}

const $row: ViewStyle = {
  height: ITEM_HEIGHT,
  justifyContent: "center",
}

const $rowLabel: TextStyle = {
  textAlign: "center",
}
