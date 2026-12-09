import { Button } from "@/components/Button"
import { Text } from "@/components/Text"
import type { TxKeyPath } from "@/i18n"
import type { ThemedStyle } from "@/theme"
import { useAppTheme } from "@/theme/context"
import { useThemedStyles } from "@/theme/useThemedStyles"
import type { ReactNode } from "react"
import { Modal, Pressable, ViewStyle, TextStyle } from "react-native"
import { useSafeAreaInsets } from "react-native-safe-area-context"

export interface PickerSheetProps {
  visible: boolean
  titleTx: TxKeyPath
  closeTx: TxKeyPath
  onDismiss: () => void
  children: ReactNode
}

export function PickerSheet({ visible, titleTx, closeTx, onDismiss, children }: PickerSheetProps) {
  const { theme } = useAppTheme()
  const insets = useSafeAreaInsets()
  const $overlay = useThemedStyles($overlayStyle)
  const $dialog = useThemedStyles($dialogStyle)
  const $title = useThemedStyles($titleStyle)

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onDismiss}>
      <Pressable style={$overlay} onPress={onDismiss}>
        <Pressable
          style={[$dialog, { marginBottom: insets.bottom + theme.spacing.md }]}
          onPress={(event) => event.stopPropagation()}
        >
          <Text tx={titleTx} preset="subheading" style={$title} />
          {children}
          <Button tx={closeTx} preset="reversed" onPress={onDismiss} />
        </Pressable>
      </Pressable>
    </Modal>
  )
}

const $overlayStyle: ThemedStyle<ViewStyle> = (theme) => ({
  flex: 1,
  backgroundColor: theme.colors.palette.overlay50,
  justifyContent: "flex-end",
  paddingHorizontal: theme.spacing.md,
})

const $dialogStyle: ThemedStyle<ViewStyle> = (theme) => ({
  backgroundColor: theme.colors.background,
  borderRadius: theme.spacing.md,
  paddingHorizontal: theme.spacing.md,
  paddingVertical: theme.spacing.md,
  gap: theme.spacing.sm,
})

const $titleStyle: ThemedStyle<TextStyle> = () => ({
  textAlign: "center",
})
