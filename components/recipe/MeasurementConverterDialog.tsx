import { PickerSheet } from "@/components/PickerSheet"
import { Text } from "@/components/Text"
import { WheelPicker, type WheelOption } from "@/components/WheelPicker"
import type { TxKeyPath } from "@/i18n"
import type { ThemedStyle } from "@/theme"
import { useThemedStyles } from "@/theme/useThemedStyles"
import {
  convertMeasurement,
  formatMeasurementAmount,
  measurementFamily,
  type MeasurementUnit,
} from "@/utils/measurementConvert"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { View, ViewStyle, TextStyle } from "react-native"

const AMOUNTS = [
  1 / 8,
  1 / 4,
  1 / 3,
  1 / 2,
  2 / 3,
  3 / 4,
  1,
  1.5,
  2,
  3,
  4,
  5,
  6,
  8,
  12,
  16,
] as const

const VOLUME_CHOICES: readonly MeasurementUnit[] = ["tsp", "tbsp", "cup", "ml"]
const WEIGHT_CHOICES: readonly MeasurementUnit[] = ["oz", "lb", "g"]

const UNIT_ONE: Record<MeasurementUnit, TxKeyPath> = {
  tsp: "measurementConverter:unit.tsp",
  tbsp: "measurementConverter:unit.tbsp",
  flOz: "measurementConverter:unit.flOz",
  stick: "measurementConverter:unit.stick",
  cup: "measurementConverter:unit.cup",
  pint: "measurementConverter:unit.pint",
  quart: "measurementConverter:unit.quart",
  ml: "measurementConverter:unit.ml",
  l: "measurementConverter:unit.l",
  oz: "measurementConverter:unit.oz",
  lb: "measurementConverter:unit.lb",
  g: "measurementConverter:unit.g",
  kg: "measurementConverter:unit.kg",
}

const UNIT_OTHER: Record<MeasurementUnit, TxKeyPath> = {
  tsp: "measurementConverter:unit.tsp_plural",
  tbsp: "measurementConverter:unit.tbsp_plural",
  flOz: "measurementConverter:unit.flOz_plural",
  stick: "measurementConverter:unit.stick_plural",
  cup: "measurementConverter:unit.cup_plural",
  pint: "measurementConverter:unit.pint_plural",
  quart: "measurementConverter:unit.quart_plural",
  ml: "measurementConverter:unit.ml_plural",
  l: "measurementConverter:unit.l_plural",
  oz: "measurementConverter:unit.oz_plural",
  lb: "measurementConverter:unit.lb_plural",
  g: "measurementConverter:unit.g_plural",
  kg: "measurementConverter:unit.kg_plural",
}

function choicesFor(unit: MeasurementUnit): readonly MeasurementUnit[] {
  return measurementFamily(unit) === "volume" ? VOLUME_CHOICES : WEIGHT_CHOICES
}

/** A sensible other unit in the same family, so the result is a real conversion. */
function partnerUnit(unit: MeasurementUnit): MeasurementUnit {
  if (measurementFamily(unit) === "volume") return unit === "ml" ? "cup" : "ml"
  return unit === "g" ? "oz" : "g"
}

function unitOptions(units: readonly MeasurementUnit[]): WheelOption<MeasurementUnit>[] {
  return units.map((unit) => ({ value: unit, tx: UNIT_ONE[unit] }))
}

export interface MeasurementConverterDialogProps {
  visible: boolean
  onDismiss: () => void
}

export function MeasurementConverterDialog({
  visible,
  onDismiss,
}: MeasurementConverterDialogProps) {
  const { t } = useTranslation()
  const [amount, setAmount] = useState<number>(1)
  const [fromUnit, setFromUnit] = useState<MeasurementUnit>("cup")
  const [toUnit, setToUnit] = useState<MeasurementUnit>("ml")
  const $columns = useThemedStyles($columnsStyle)
  const $column = useThemedStyles($columnStyle)
  const $columnLabel = useThemedStyles($columnLabelStyle)
  const $result = useThemedStyles($resultStyle)

  const toChoices = choicesFor(fromUnit).filter((unit) => unit !== fromUnit)
  const converted = convertMeasurement(amount, fromUnit, toUnit)
  const formatted = converted == null ? "" : formatMeasurementAmount(converted)
  const useSingularUnit =
    formatted === "1" || (converted != null && converted > 0 && converted <= 1)
  const resultUnit = useSingularUnit ? UNIT_ONE[toUnit] : UNIT_OTHER[toUnit]

  const selectFrom = (unit: MeasurementUnit) => {
    setFromUnit(unit)
    if (measurementFamily(unit) !== measurementFamily(toUnit) || unit === toUnit) {
      setToUnit(partnerUnit(unit))
    }
  }

  const amountOptions: WheelOption<number>[] = AMOUNTS.map((value) => ({
    value,
    label: formatMeasurementAmount(value),
  }))

  return (
    <PickerSheet
      visible={visible}
      titleTx="measurementConverter:title"
      closeTx="measurementConverter:close"
      onDismiss={onDismiss}
    >
      {visible ? (
        <View style={$columns}>
          <View style={$column}>
            <Text tx="measurementConverter:amountLabel" size="xs" style={$columnLabel} />
            <WheelPicker
              options={amountOptions}
              value={amount}
              onChange={setAmount}
              accessibilityLabel={t("measurementConverter:amountLabel")}
            />
          </View>
          <View style={$column}>
            <Text tx="measurementConverter:fromLabel" size="xs" style={$columnLabel} />
            <WheelPicker
              options={unitOptions(VOLUME_CHOICES.concat(WEIGHT_CHOICES))}
              value={fromUnit}
              onChange={selectFrom}
              accessibilityLabel={t("measurementConverter:fromLabel")}
            />
          </View>
          <View style={$column}>
            <Text tx="measurementConverter:toLabel" size="xs" style={$columnLabel} />
            <WheelPicker
              key={toChoices.join("-")}
              options={unitOptions(toChoices)}
              value={toUnit}
              onChange={setToUnit}
              accessibilityLabel={t("measurementConverter:toLabel")}
            />
          </View>
        </View>
      ) : null}
      {formatted.length > 0 ? (
        <Text
          tx="measurementConverter:resultValue"
          txOptions={{ amount: formatted, unit: t(resultUnit) }}
          preset="subheading"
          style={$result}
        />
      ) : (
        <Text tx="measurementConverter:emptyResult" preset="subheading" style={$result} />
      )}
    </PickerSheet>
  )
}

const $columnsStyle: ThemedStyle<ViewStyle> = (theme) => ({
  flexDirection: "row",
  gap: theme.spacing.xs,
})

const $columnStyle: ThemedStyle<ViewStyle> = () => ({
  flex: 1,
  minWidth: 0,
})

const $columnLabelStyle: ThemedStyle<TextStyle> = (theme) => ({
  textAlign: "center",
  color: theme.colors.textDim,
})

const $resultStyle: ThemedStyle<TextStyle> = () => ({
  textAlign: "center",
})
