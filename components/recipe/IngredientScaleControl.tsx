import { PickerSheet } from "@/components/PickerSheet"
import { WheelPicker } from "@/components/WheelPicker"
import type { TxKeyPath } from "@/i18n"
import { useAppTheme } from "@/theme/context"
import { Ionicons } from "@expo/vector-icons"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { Pressable } from "react-native"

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
  onChange: (value: IngredientScale) => void
}

export function IngredientScaleControl({ value, onChange }: IngredientScaleControlProps) {
  const { theme } = useAppTheme()
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const selected = OPTIONS.find((option) => option.value === value) ?? OPTIONS[1]

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("recipeDetailsScreen:scaleOpenA11y", { amount: t(selected.tx) })}
        onPress={() => setOpen(true)}
        hitSlop={theme.spacing.sm}
      >
        <Ionicons
          name="resize-outline"
          size={18}
          color={value === 1 ? theme.colors.text : theme.colors.tint}
        />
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
