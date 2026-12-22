import { Button } from "@/components/Button"
import { Icon } from "@/components/Icon"
import { Text } from "@/components/Text"
import { TextField } from "@/components/TextField"
import { RecipeAssistant } from "@/components/recipe/RecipeAssistant"
import type { RecipeAiTray } from "@/hooks/useRecipeAiTray"
import type { ThemedStyle } from "@/theme"
import { colors } from "@/theme"
import { useAppTheme } from "@/theme/context"
import { Ionicons } from "@expo/vector-icons"
import * as ImagePicker from "expo-image-picker"
import { useIsFocused } from "expo-router/react-navigation"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import {
  AccessibilityInfo,
  Image,
  type ImageStyle,
  Keyboard,
  KeyboardAvoidingView,
  type LayoutChangeEvent,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  type TextStyle,
  View,
  type ViewStyle,
} from "react-native"
import { Gesture, GestureDetector } from "react-native-gesture-handler"
import Animated, { runOnJS, useAnimatedStyle, useSharedValue } from "react-native-reanimated"
import { useSafeAreaInsets } from "react-native-safe-area-context"

const restingAssistantSize = 70
const assistantControlWidth = 56
const noticeGap = 6

export function RecipeAiEditDialog({ tray }: { tray: RecipeAiTray }) {
  const { themed, theme } = useAppTheme()
  const { t } = useTranslation()
  const { bottom } = useSafeAreaInsets()
  const focused = useIsFocused()
  const active = focused && tray.phase === "input"
  const session = useRef<symbol | null>(null)
  const pickerBusy = useRef(false)
  const [pickingPhoto, setPickingPhoto] = useState(false)
  const [photoError, setPhotoError] = useState("")
  const [menu, setMenu] = useState<"photo" | "links" | null>(null)
  const invalidate = useCallback(() => {
    session.current = null
    pickerBusy.current = false
    setPickingPhoto(false)
    setPhotoError("")
    setMenu(null)
  }, [])

  useEffect(() => {
    if (!active) return
    session.current = Symbol()
    return invalidate
  }, [active, invalidate])

  const pick = async (camera: boolean) => {
    setMenu(null)
    const token = session.current
    if (!token || pickerBusy.current) return
    pickerBusy.current = true
    setPickingPhoto(true)
    setPhotoError("")
    try {
      const permission = camera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync()
      if (token !== session.current || !tray.acceptsPhoto()) return
      if (!permission.granted) {
        setPhotoError(
          t(
            camera
              ? "recipeAddPhotoScreen:cameraPermissionDenied"
              : "recipeAddPhotoScreen:cameraRollPermissionDenied",
          ),
        )
        return
      }
      const result = await (camera
        ? ImagePicker.launchCameraAsync({ mediaTypes: ["images"] })
        : ImagePicker.launchImageLibraryAsync({
            mediaTypes: ["images"],
            allowsMultipleSelection: false,
          }))
      if (token === session.current && tray.acceptsPhoto() && !result.canceled && result.assets[0])
        tray.setPhoto(result.assets[0])
    } catch {
      if (token === session.current && tray.acceptsPhoto())
        setPhotoError(t("recipeAiEditDialog:parseFailed"))
    } finally {
      if (token === session.current && tray.acceptsPhoto()) {
        pickerBusy.current = false
        setPickingPhoto(false)
      }
    }
  }

  const submit = (asText = false) => {
    if (pickerBusy.current) return
    void tray.submit(asText)
  }
  const close = () => {
    invalidate()
    Keyboard.dismiss()
    tray.close()
  }
  const confirming = tray.phase === "confirm"
  const length = tray.prompt.trim().length
  const importLink = !tray.photo && tray.links.length > 0
  const visibleLink = importLink ? (tray.chosen ?? tray.links[0]) : undefined
  const showLinkMenu = tray.links.length > 1 || tray.hasInstructions
  const blocked =
    pickingPhoto ||
    (!tray.photo && (importLink ? tray.chosen?.status !== "supported" : !length || length > 2000))
  const actionLabel = tray.photo
    ? "recipeAiEditDialog:importPhoto"
    : importLink
      ? "recipeAiEditDialog:importLink"
      : "recipeAiEditDialog:applyButton"
  const invalidLink = tray.chosen && tray.chosen.status !== "supported" ? tray.chosen.status : null
  const greeting = !photoError && !tray.error

  return (
    <Modal
      visible={focused && (tray.phase === "input" || confirming)}
      transparent
      animationType="fade"
      onRequestClose={confirming ? tray.decline : close}
    >
      <KeyboardAvoidingView
        style={$overlay}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={confirming ? tray.decline : close}
          accessible={false}
        />
        <View
          style={[themed($sheet), { marginBottom: Math.max(bottom, 8) }]}
          accessibilityViewIsModal
          onAccessibilityEscape={confirming ? tray.decline : close}
        >
          <ScrollView
            keyboardShouldPersistTaps="handled"
            bounces={false}
            contentContainerStyle={themed($sheetContent)}
          >
            {confirming ? (
              <>
                <View style={themed($assistantLine)}>
                  <RecipeAssistant size={34} animate={false} />
                  <Text tx="recipeAiEditDialog:replaceTitle" style={$spacer} />
                </View>
                <Button tx="recipeAiEditDialog:keepRecipe" onPress={tray.decline} />
                <Button
                  tx="recipeAiEditDialog:replaceRecipe"
                  preset="filled"
                  onPress={tray.accept}
                />
              </>
            ) : (
              <>
                <View style={themed($assistantLine)}>
                  <RecipeAssistant
                    size={40}
                    pose={greeting ? "writing" : "resting"}
                    animate={greeting}
                  />
                  <Text
                    text={photoError || undefined}
                    tx={
                      photoError
                        ? undefined
                        : tray.error
                          ? `recipeAiEditDialog:${tray.error}`
                          : "recipeAiEditDialog:assistantGreeting"
                    }
                    size="sm"
                    style={[$spacer, (photoError || tray.error) && themed($errorText)]}
                    accessibilityLiveRegion="polite"
                  />
                </View>
                <View style={themed($composer)}>
                  <View>
                    <TextField
                      value={tray.prompt}
                      onChangeText={tray.setPrompt}
                      multiline
                      placeholderTx="recipeAiEditDialog:placeholder"
                      editable={!pickingPhoto}
                      accessibilityLabel={t("recipeAiEditDialog:placeholder")}
                      style={[$promptInput, visibleLink && $promptWithLink]}
                      inputWrapperStyle={$inputWrapper}
                    />
                    {visibleLink ? (
                      <Pressable
                        style={$sourceIndicator}
                        accessibilityRole={showLinkMenu ? "button" : "image"}
                        accessibilityLabel={
                          showLinkMenu
                            ? t("recipeAiEditDialog:linkOptions")
                            : t(
                                `recipeAiEditDialog:${visibleLink.status === "supported" ? visibleLink.source : visibleLink.status}`,
                              )
                        }
                        onPress={
                          showLinkMenu
                            ? () => setMenu(menu === "links" ? null : "links")
                            : undefined
                        }
                      >
                        <SourceGlyph source={visibleLink.source} />
                        {showLinkMenu ? (
                          <Ionicons name="chevron-down" size={10} color={theme.colors.textDim} />
                        ) : null}
                      </Pressable>
                    ) : null}
                  </View>

                  <View style={$toolbar}>
                    <Pressable
                      style={$tool}
                      accessibilityRole="button"
                      accessibilityLabel={t("recipeAiEditDialog:attachPhoto")}
                      accessibilityState={{
                        disabled: pickingPhoto,
                        expanded: menu === "photo",
                      }}
                      disabled={pickingPhoto}
                      onPress={() => setMenu(menu === "photo" ? null : "photo")}
                    >
                      <Icon icon="camera" size={19} color={theme.colors.textDim} />
                    </Pressable>
                    {tray.photo ? (
                      <Pressable
                        style={$tool}
                        accessibilityRole="button"
                        accessibilityLabel={t("recipeAiEditDialog:removePhoto")}
                        disabled={pickingPhoto}
                        onPress={() => tray.setPhoto(null)}
                      >
                        <Image source={{ uri: tray.photo.uri }} style={$thumbnail} />
                        <View style={themed($removeBadge)}>
                          <Ionicons name="close" size={10} color={theme.colors.text} />
                        </View>
                      </Pressable>
                    ) : null}
                    <View style={$spacer} />
                    <Pressable
                      style={[themed($send), blocked && $sendDisabled]}
                      accessibilityRole="button"
                      accessibilityLabel={t(actionLabel)}
                      accessibilityHint={
                        tray.photo && length
                          ? t("recipeAiEditDialog:photoOnly")
                          : importLink && tray.hasInstructions
                            ? t("recipeAiEditDialog:linkOnly")
                            : undefined
                      }
                      accessibilityState={{ disabled: blocked }}
                      hitSlop={5}
                      disabled={blocked}
                      onPress={() => submit()}
                    >
                      <Ionicons name="arrow-up" size={20} color={colors.palette.neutral100} />
                    </Pressable>
                  </View>
                </View>

                {menu === "photo" ? (
                  <View style={themed($menu)}>
                    <Pressable
                      style={$menuRow}
                      accessibilityRole="button"
                      onPress={() => pick(true)}
                    >
                      <Ionicons name="camera-outline" size={18} color={theme.colors.textDim} />
                      <Text tx="recipeAddPhotoScreen:takePhoto" size="sm" />
                    </Pressable>
                    <Pressable
                      style={$menuRow}
                      accessibilityRole="button"
                      onPress={() => pick(false)}
                    >
                      <Ionicons name="images-outline" size={18} color={theme.colors.textDim} />
                      <Text tx="recipeAddPhotoScreen:selectFromRoll" size="sm" />
                    </Pressable>
                  </View>
                ) : null}

                {menu === "links" && importLink ? (
                  <View style={themed($menu)}>
                    {tray.links.length > 1
                      ? tray.links.map((link) => (
                          <Pressable
                            key={link.identity}
                            style={$menuRow}
                            accessibilityRole="button"
                            accessibilityState={{
                              selected: tray.chosen?.identity === link.identity,
                              disabled: link.status !== "supported",
                            }}
                            disabled={link.status !== "supported"}
                            onPress={() => {
                              tray.select(link.identity)
                              setMenu(null)
                            }}
                          >
                            <SourceGlyph source={link.source} />
                            <Text
                              text={
                                link.status === "supported"
                                  ? link.url
                                  : t(`recipeAiEditDialog:${link.status}`)
                              }
                              size="xs"
                              numberOfLines={1}
                              style={$spacer}
                            />
                            {tray.chosen?.identity === link.identity ? (
                              <Ionicons name="checkmark" size={16} color={theme.colors.tint} />
                            ) : null}
                          </Pressable>
                        ))
                      : null}
                    {tray.hasInstructions ? (
                      <Pressable
                        style={$menuRow}
                        accessibilityRole="button"
                        accessibilityHint={t("recipeAiEditDialog:linkNotOpened")}
                        disabled={pickingPhoto || length > 2000}
                        onPress={() => submit(true)}
                      >
                        <Ionicons name="text-outline" size={18} color={theme.colors.textDim} />
                        <View style={$spacer}>
                          <Text tx="recipeAiEditDialog:sendAsText" size="sm" />
                          <Text
                            tx="recipeAiEditDialog:linkNotOpened"
                            size="xxs"
                            style={themed($hint)}
                          />
                        </View>
                      </Pressable>
                    ) : null}
                  </View>
                ) : null}

                {invalidLink ? (
                  <Text
                    tx={`recipeAiEditDialog:${invalidLink}`}
                    size="xs"
                    style={themed($errorText)}
                  />
                ) : null}
                {length > 2000 ? (
                  <Text
                    tx="recipeAiEditDialog:tooLong"
                    txOptions={{ count: length, excess: length - 2000 }}
                    size="xs"
                    style={themed($hint)}
                  />
                ) : null}
                {tray.photo && length ? (
                  <Text tx="recipeAiEditDialog:photoOnly" size="xxs" style={themed($hint)} />
                ) : null}
                {importLink && tray.hasInstructions && !invalidLink ? (
                  <Text tx="recipeAiEditDialog:linkOnly" size="xxs" style={themed($hint)} />
                ) : null}
                {tray.error === "spent" ? (
                  <Button tx="recipeAiEditDialog:upgrade" onPress={tray.upgrade} />
                ) : null}
              </>
            )}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}

const sourceImages = {
  instagram: require("@/assets/images/instagram.png"),
  pinterest: require("@/assets/images/pinterest.png"),
  tiktok: require("@/assets/images/tiktok.png"),
  youtube: require("@/assets/images/youtube-shorts.png"),
} as const

function SourceGlyph({ source }: { source: string }) {
  const image = sourceImages[source as keyof typeof sourceImages]
  const { theme } = useAppTheme()
  return image ? (
    <Image source={image} resizeMode="contain" style={$sourceGlyph} />
  ) : (
    <Icon icon="web" size={16} color={theme.colors.textDim} />
  )
}

export function RecipeAiEditFab({
  tray,
  greet = false,
  onDismissGreeting,
}: {
  tray: RecipeAiTray
  greet?: boolean
  onDismissGreeting?: () => void
}) {
  const { themed, theme } = useAppTheme()
  const insets = useSafeAreaInsets()
  const { t } = useTranslation()
  const [viewport, setViewport] = useState({ width: 0, height: 0 })
  const [restingPosition, setRestingPosition] = useState({ x: 0, y: 0 })
  const position = useSharedValue({ x: 0, y: 0 })
  const dragStart = useSharedValue({ x: 0, y: 0 })
  const margin = theme.spacing.lg
  const left = insets.left + margin
  const right = insets.right + margin
  const bottom = insets.bottom + margin
  const minX = Math.min(0, left + right + assistantControlWidth - viewport.width)
  const minY = Math.min(0, margin + bottom + restingAssistantSize - viewport.height)
  const noticeWidth = Math.min(96, Math.max(0, viewport.width - left - right))
  const measureViewport = useCallback(({ nativeEvent: { layout } }: LayoutChangeEvent) => {
    setViewport({ width: layout.width, height: layout.height })
  }, [])

  const drag = useMemo(
    () =>
      Gesture.Pan()
        .minDistance(6)
        .maxPointers(1)
        .cancelsTouchesInView(true)
        .onStart(() => {
          if (onDismissGreeting) runOnJS(onDismissGreeting)()
          dragStart.set({
            x: Math.max(minX, position.value.x),
            y: Math.max(minY, position.value.y),
          })
        })
        .onUpdate(({ translationX, translationY }) => {
          position.set({
            x: Math.min(0, Math.max(minX, dragStart.value.x + translationX)),
            y: Math.min(0, Math.max(minY, dragStart.value.y + translationY)),
          })
        })
        .onEnd(() => {
          runOnJS(setRestingPosition)(position.value)
        }),
    [dragStart, minX, minY, onDismissGreeting, position],
  )
  const $position = useAnimatedStyle(() => ({
    transform: [
      { translateX: Math.max(minX, position.value.x) },
      { translateY: Math.max(minY, position.value.y) },
    ],
  }))
  const assistantCenter =
    viewport.width - right - assistantControlWidth / 2 + Math.max(minX, restingPosition.x)
  const assistantBottom = bottom - Math.max(minY, restingPosition.y)
  const noticeLeft = Math.max(
    left,
    Math.min(viewport.width - right - noticeWidth, assistantCenter - noticeWidth / 2),
  )
  const noticeAbove = viewport.height - assistantBottom - restingAssistantSize > 58 + margin
  const working = tray.phase === "working"
  const review = tray.phase === "review"
  const greetingWidth = viewport.width - left - right
  const showGreeting = greet && tray.phase === "closed" && greetingWidth > 0
  const open = () => {
    onDismissGreeting?.()
    tray.open()
  }
  useEffect(() => {
    if (Platform.OS === "ios" && tray.justApplied) {
      AccessibilityInfo.announceForAccessibility(t("recipeAiEditDialog:assistantApplied"))
    }
  }, [t, tray.justApplied])
  const label = t(
    working
      ? "recipeAiEditDialog:processing"
      : review
        ? "recipeAiEditDialog:reviewResult"
        : "recipeAiEditDialog:fabAccessibilityLabel",
  )
  return (
    <View
      style={[$assistantOverlay, StyleSheet.absoluteFill]}
      pointerEvents="box-none"
      onLayout={measureViewport}
    >
      {!tray.formBlocked && tray.justApplied && noticeWidth > 0 ? (
        <View
          style={[
            $noticeDock,
            {
              left: noticeLeft,
              width: noticeWidth,
              ...(noticeAbove
                ? { bottom: assistantBottom + restingAssistantSize + noticeGap }
                : { top: viewport.height - assistantBottom + noticeGap }),
            },
          ]}
          pointerEvents="none"
        >
          <Text
            tx="recipeAiEditDialog:assistantApplied"
            size="sm"
            style={themed($assistantNotice)}
            accessibilityLiveRegion="polite"
          />
        </View>
      ) : null}
      {tray.formBlocked ? null : (
        <GestureDetector gesture={drag}>
          <Animated.View
            style={[$assistantCorner, { bottom, right }, $position]}
            collapsable={false}
            pointerEvents="box-none"
          >
            {showGreeting && (
              <Pressable
                onPress={open}
                accessibilityRole="button"
                accessibilityLabel={t("recipeAiEditDialog:welcomePrompt")}
                accessibilityHint={t("recipeAiEditDialog:fabAccessibilityLabel")}
                style={({ pressed }) => [
                  $greetingBubble,
                  { maxWidth: greetingWidth },
                  pressed && $greetingPressed,
                ]}
              >
                <Text
                  tx="recipeAiEditDialog:welcomePrompt"
                  size="sm"
                  weight="bold"
                  style={$greetingText}
                />
                <Ionicons name="chevron-forward" size={14} color={colors.palette.neutral100} />
                <View style={$greetingTail} pointerEvents="none" />
              </Pressable>
            )}
            {working ? (
              <View
                style={$assistantControl}
                accessible
                accessibilityLabel={label}
                accessibilityRole="progressbar"
                accessibilityState={{ busy: true }}
              >
                <RecipeAssistant size={68} pose="thinking" />
              </View>
            ) : (
              <Pressable
                style={$assistantControl}
                onPress={open}
                accessibilityRole="button"
                accessibilityLabel={label}
                accessible={!showGreeting}
                accessibilityElementsHidden={showGreeting}
                importantForAccessibility={showGreeting ? "no-hide-descendants" : "auto"}
                hitSlop={4}
              >
                <RecipeAssistant
                  size={restingAssistantSize}
                  pose={showGreeting ? "greeting" : "resting"}
                />
                {review ? <View style={themed($resultDot)} /> : null}
              </Pressable>
            )}
          </Animated.View>
        </GestureDetector>
      )}
    </View>
  )
}

const $overlay: ViewStyle = {
  flex: 1,
  justifyContent: "flex-end",
  backgroundColor: "rgba(0,0,0,0.18)",
}
const $sheet: ThemedStyle<ViewStyle> = (theme) => ({
  marginHorizontal: theme.spacing.sm,
  borderRadius: 22,
  maxHeight: "76%",
  backgroundColor: theme.colors.background,
})
const $sheetContent: ThemedStyle<ViewStyle> = (theme) => ({
  padding: theme.spacing.xs,
  gap: theme.spacing.xxs,
})
const $composer: ThemedStyle<ViewStyle> = (theme) => ({
  borderWidth: StyleSheet.hairlineWidth,
  borderColor: theme.colors.separator,
  backgroundColor: theme.colors.backgroundDim,
  borderRadius: 17,
})
const $inputWrapper: ViewStyle = { borderWidth: 0, backgroundColor: "transparent", minHeight: 100 }
const $promptInput: TextStyle = { minHeight: 100, maxHeight: 134, textAlignVertical: "top" }
const $promptWithLink: TextStyle = { paddingEnd: 38 }
const $sourceIndicator: ViewStyle = {
  position: "absolute",
  top: 3,
  end: 4,
  height: 40,
  minWidth: 36,
  alignItems: "center",
  justifyContent: "center",
  gap: 2,
  flexDirection: "row",
  opacity: 0.8,
}
const $sourceGlyph: ImageStyle = { width: 16, height: 16 }
const $toolbar: ViewStyle = {
  flexDirection: "row",
  alignItems: "center",
  paddingHorizontal: 6,
  paddingBottom: 4,
}
const $tool: ViewStyle = { width: 44, height: 44, alignItems: "center", justifyContent: "center" }
const $spacer: ViewStyle = { flex: 1 }
const $thumbnail: ImageStyle = { width: 28, height: 28, borderRadius: 6 }
const $removeBadge: ThemedStyle<ViewStyle> = (theme) => ({
  position: "absolute",
  top: 3,
  end: 3,
  borderRadius: 7,
  width: 14,
  height: 14,
  alignItems: "center",
  justifyContent: "center",
  backgroundColor: theme.colors.background,
})
const $send: ThemedStyle<ViewStyle> = (theme) => ({
  width: 36,
  height: 36,
  borderRadius: 18,
  backgroundColor: theme.colors.tint,
  justifyContent: "center",
  alignItems: "center",
})
const $sendDisabled: ViewStyle = { opacity: 0.35 }
const $menu: ThemedStyle<ViewStyle> = (theme) => ({
  backgroundColor: theme.colors.backgroundDim,
  borderRadius: 12,
  paddingHorizontal: theme.spacing.sm,
})
const $menuRow: ViewStyle = { minHeight: 44, alignItems: "center", flexDirection: "row", gap: 9 }
const $hint: ThemedStyle<TextStyle> = (theme) => ({ color: theme.colors.textDim })
const $errorText: ThemedStyle<TextStyle> = (theme) => ({ color: theme.colors.error })
const $assistantLine: ThemedStyle<ViewStyle> = ({ spacing }) => ({
  flexDirection: "row",
  alignItems: "center",
  gap: spacing.xs,
  paddingHorizontal: spacing.xs,
  paddingBottom: spacing.xxs,
})
const $assistantOverlay: ViewStyle = { zIndex: 10 }
const $assistantCorner: ViewStyle = { position: "absolute", alignItems: "flex-end" }
const $assistantControl: ViewStyle = {
  width: assistantControlWidth,
  height: restingAssistantSize,
  alignItems: "center",
  justifyContent: "flex-end",
}
const $greetingBubble: ViewStyle = {
  flexDirection: "row",
  alignItems: "center",
  gap: 6,
  minHeight: 44,
  paddingHorizontal: 14,
  paddingVertical: 8,
  marginBottom: 9,
  borderRadius: 15,
  backgroundColor: colors.palette.secondary500,
  boxShadow: "0px 3px 10px rgba(45, 41, 37, 0.22)",
}
const $greetingText: TextStyle = {
  color: colors.palette.neutral100,
  flexShrink: 1,
}
const $greetingTail: ViewStyle = {
  position: "absolute",
  width: 10,
  height: 10,
  right: assistantControlWidth / 2 - 5,
  bottom: -4,
  backgroundColor: colors.palette.secondary500,
  transform: [{ rotate: "45deg" }],
}
const $greetingPressed: ViewStyle = { opacity: 0.85 }
const $noticeDock: ViewStyle = { position: "absolute" }
const $assistantNotice: ThemedStyle<TextStyle> = ({ colors, spacing }) => ({
  color: colors.text,
  backgroundColor: colors.background,
  borderColor: colors.separator,
  borderWidth: StyleSheet.hairlineWidth,
  borderRadius: 12,
  paddingHorizontal: spacing.sm,
  paddingVertical: spacing.xs,
  textAlign: "center",
})
const $resultDot: ThemedStyle<ViewStyle> = (theme) => ({
  position: "absolute",
  top: 8,
  end: 8,
  width: 8,
  height: 8,
  borderRadius: 4,
  backgroundColor: theme.colors.tint,
  borderWidth: 1,
  borderColor: theme.colors.background,
})
