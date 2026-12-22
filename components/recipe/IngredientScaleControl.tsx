import { Text } from "@/components/Text"
import { formatMeasurementAmount } from "@/utils/measurementConvert"
import { PickerSheet } from "@/components/PickerSheet"
import { WheelPicker } from "@/components/WheelPicker"
import type { TxKeyPath } from "@/i18n"
import { useAppTheme } from "@/theme/context"
import { Ionicons } from "@expo/vector-icons"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { Pressable, View, type ViewStyle } from "react-native"

export type IngredientScale = 0.5 | 1 | 2 | 3 | 4

const OPTIONS: readonly { value: IngredientScale; tx: TxKeyPath; a11y: TxKeyPath }[] = [
  { value: 0.5, tx: "recipeDetailsScreen:scaleHalf", a11y: "recipeDetailsScreen:scaleHalfA11y" },
  {
    value: 1,
    tx: "recipeDetailsScreen:scaleOriginal",
    a11y: "recipeDetailsScreen:scaleOriginalA11y",
  },
  {
    value: 2,
    tx: "recipeDetailsScreen:scaleDouble",
    a11y: "recipeDetailsScreen:scaleDoubleA11y",
  },
  {
    value: 3,
    tx: "recipeDetailsScreen:scaleTriple",
    a11y: "recipeDetailsScreen:scaleTripleA11y",
  },
  {
    value: 4,
    tx: "recipeDetailsScreen:scaleQuadruple",
    a11y: "recipeDetailsScreen:scaleQuadrupleA11y",
  },
]

export interface IngredientScaleControlProps {
  value: IngredientScale
  servings?: number | null
  onChange: (value: IngredientScale) => void
}

export function IngredientScaleControl({ value, servings, onChange }: IngredientScaleControlProps) {
  const { theme } = useAppTheme()
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const selected = OPTIONS.find((option) => option.value === value) ?? OPTIONS[1]

  const label = servings ? "recipeDetailsScreen:servings" : "recipeDetailsScreen:scaleTitle"
  const amount = servings ? formatMeasurementAmount(servings * value) : t(selected.tx)

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${t(label)}, ${amount}`}
        accessibilityHint={t("recipeDetailsScreen:scaleTitle")}
        onPress={() => setOpen(true)}
        hitSlop={theme.spacing.xs}
        style={({ pressed }) => [$trigger, pressed && $pressed]}
      >
        <Text tx={label} size="xs" weight="medium" />
        <View style={$amount}>
          <Text size="lg" weight="semiBold" text={amount} style={{ color: theme.colors.tint }} />
          <Ionicons name="chevron-down" size={14} color={theme.colors.tint} />
        </View>
      </Pressable>
      <PickerSheet
        visible={open}
        titleTx="recipeDetailsScreen:scaleTitle"
        closeTx="recipeDetailsScreen:scaleDone"
        onDismiss={() => setOpen(false)}
      >
        {open ? (
          <WheelPicker
            options={OPTIONS}
            value={value}
            onChange={onChange}
            accessibilityLabel={t("recipeDetailsScreen:scaleTitle")}
          />
        ) : null}
      </PickerSheet>
    </>
  )
}

const $trigger: ViewStyle = {
  minHeight: 44,
  alignItems: "center",
  justifyContent: "center",
}

const $amount: ViewStyle = {
  flexDirection: "row",
  alignItems: "center",
  gap: 4,
}

const $pressed: ViewStyle = {
  opacity: 0.65,
}
