import { CircularProgress } from "@/components/CircularProgress"
import { Button, ButtonAccessoryProps } from "@/components/Button"
import { Card } from "@/components/Card"
import { EmptyState } from "@/components/EmptyState"
import { Icon } from "@/components/Icon"
import { Screen } from "@/components/Screen"
import { Text } from "@/components/Text"
import { useInvitationsQuery, useRespondToInvitation } from "@/hooks/queries/useInvitationsQuery"
import { useManualRefresh } from "@/hooks/useManualRefresh"
import { isRTL, translate } from "@/i18n"
import type { Invitation } from "@/types/invitation"
import {
  getInvitationSenderInfo,
  getInvitationTimeAgo,
  getParsedInvitationMessage,
} from "@/utils/invitationFormat"
import { colors, spacing } from "@/theme"
import React, { ComponentType, useCallback, useMemo } from "react"
import { Image, type ImageSource } from "expo-image"
import {
  AccessibilityProps,
  FlatList,
  ImageStyle,
  LayoutAnimation,
  Platform,
  StyleSheet,
  TextStyle,
  View,
  ViewStyle,
} from "react-native"
import Animated, {
  Extrapolate,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated"

import type { ThemedStyle } from "@/theme"
import { useThemedStyles } from "@/theme/useThemedStyles"
import { useAppTheme } from "@/theme/context"
import { getCookbookImage } from "@/utils/cookbookImages"
import { useHeader } from "@/utils/useHeader"
import { router } from "expo-router"

const ICON_SIZE = 14

export default function Invitations() {
  const { data, isPending, refetch } = useInvitationsQuery()
  const invitationItems = data?.items ?? []

  const { refreshing, onRefresh } = useManualRefresh(useCallback(() => refetch(), [refetch]))

  useHeader({
    leftIcon: "back",
    titleTx: "invitationScreen:title",
    onLeftPress: () => router.replace("/(logged-in)/(tabs)/cookbooks"),
  })

  return (
    <Screen preset="fixed" style={$root}>
      <FlatList<Invitation>
        ListHeaderComponent={
          <Text
            tx="invitationScreen:subtitle"
            style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.lg }}
          />
        }
        contentContainerStyle={[
          $listContentContainer,
          isPending ? $listContentPending : undefined,
        ]}
        data={invitationItems.slice()}
        keyExtractor={(item) => item.id.toString()}
        extraData={invitationItems.length}
        refreshing={refreshing && !isPending}
        onRefresh={onRefresh}
        ListEmptyComponent={
          isPending ? (
            <View style={$pending}>
              <CircularProgress accessibilityLabel={translate("invitationScreen:loading")} />
            </View>
          ) : (
            <EmptyState
              preset="generic"
              style={$emptyState}
              headingTx={
                invitationItems.length === 0
                  ? "cookbooksScreen:cookbookListScreen.noFavoritesEmptyState.heading"
                  : undefined
              }
              contentTx={
                invitationItems.length === 0 ? "pendingInvitationScreen:emptyState" : undefined
              }
              button={invitationItems.length === 0 ? "" : undefined}
              buttonOnPress={onRefresh}
              imageStyle={$emptyStateImage}
              ImageProps={{ resizeMode: "contain" }}
            />
          )
        }
        renderItem={({ item }) => (
          <InvitationCard
            invitation={item}
            isFavorite={false}
            onPressFavorite={() => {}}
            isDark={false}
          />
        )}
      />
    </Screen>
  )
}

function InvitationCard({
  invitation,
  isFavorite,
  onPressFavorite,
  isDark,
}: {
  invitation: Invitation
  onPressFavorite: () => void
  isFavorite: boolean
  isDark: boolean
}) {
  const respond = useRespondToInvitation()
  const { themed } = useAppTheme()
  const acceptPressed = useSharedValue(0)
  const rejectPressed = useSharedValue(0)
  const cardOpacity = useSharedValue(1)
  const isRespondingRef = React.useRef(false)

  const handleRespond = (accepted: boolean) => {
    if (isRespondingRef.current) return
    isRespondingRef.current = true

    if (accepted) acceptPressed.value = withSpring(1)
    else rejectPressed.value = withSpring(1)
    cardOpacity.value = withSpring(0)

    setTimeout(() => {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut)
      respond(invitation.id, accepted)
    }, 500)
  }

  const animatedCardStyle = useAnimatedStyle(() => {
    return {
      opacity: cardOpacity.value,
    }
  })

  const imageUri = useMemo<ImageSource | number>(() => {
    if (invitation.cookbookImage) {
      return { uri: invitation.cookbookImage }
    }
    return getCookbookImage(invitation.cookbookId ?? invitation.id)
  }, [invitation.cookbookImage, invitation.cookbookId, invitation.id])

  const handlePressFavorite = useCallback(() => {
    onPressFavorite()
  }, [onPressFavorite])

  /**
   * Android has a "longpress" accessibility action. iOS does not, so we just have to use a hint.
   * @see https://reactnative.dev/docs/accessibility#accessibilityactions
   */
  const accessibilityHintProps = useMemo(
    () =>
      Platform.select<AccessibilityProps>({
        ios: {
          accessibilityLabel: invitation.cookbookTitle,
          accessibilityHint: translate(
            "cookbooksScreen:cookbookListScreen.accessibility.cardHint",
            {
              action: isFavorite ? "unfavorite" : "favorite",
            },
          ),
        },
        android: {
          accessibilityLabel: invitation.cookbookTitle,
          accessibilityActions: [
            {
              name: "longpress",
              label: translate("cookbooksScreen:cookbookListScreen.accessibility.favoriteAction"),
            },
          ],
          onAccessibilityAction: ({ nativeEvent }) => {
            if (nativeEvent.actionName === "longpress") {
              handlePressFavorite()
            }
          },
        },
      }),
    [invitation, isFavorite, handlePressFavorite],
  )

  // Grey checkmark
  const animatedAcceptButtonStyles = useAnimatedStyle(() => {
    return {
      transform: [
        {
          scale: interpolate(acceptPressed.value, [0, 1], [1, 0], Extrapolate.EXTEND),
        },
      ],
      opacity: interpolate(acceptPressed.value, [0, 1], [1, 0], Extrapolate.CLAMP),
    }
  })

  // Green checkmark
  const animatedAcceptPressedStyles = useAnimatedStyle(() => {
    return {
      transform: [
        {
          scale: acceptPressed.value,
        },
      ],
      opacity: acceptPressed.value,
    }
  })

  // Grey X
  const animatedRejectButtonStyles = useAnimatedStyle(() => {
    return {
      transform: [
        {
          scale: interpolate(rejectPressed.value, [0, 1], [1, 0], Extrapolate.EXTEND),
        },
      ],
      opacity: interpolate(rejectPressed.value, [0, 1], [1, 0], Extrapolate.CLAMP),
    }
  })

  // Red X
  const animatedRejectPressedStyles = useAnimatedStyle(() => {
    return {
      transform: [
        {
          scale: rejectPressed.value,
        },
      ],
      opacity: rejectPressed.value,
    }
  })

  const AcceptButtonLeftAccessory: ComponentType<ButtonAccessoryProps> = useMemo(
    () =>
      function AcceptButtonLeftAccessory() {
        return (
          <View>
            <Animated.View
              style={[themed($iconContainer), StyleSheet.absoluteFill, animatedAcceptButtonStyles]}
            >
              <Icon icon="check" size={ICON_SIZE} color={isDark ? colors.textDim : colors.text} />
            </Animated.View>
            <Animated.View style={[themed($iconContainer), animatedAcceptPressedStyles]}>
              <Icon icon="check" size={ICON_SIZE} color={colors.tint} />
            </Animated.View>
          </View>
        )
      },
    [isDark, animatedAcceptButtonStyles, animatedAcceptPressedStyles, themed],
  )

  const RejectButtonLeftAccessory: ComponentType<ButtonAccessoryProps> = useMemo(
    () =>
      function RejectButtonLeftAccessory() {
        return (
          <View>
            <Animated.View
              style={[themed($iconContainer), StyleSheet.absoluteFill, animatedRejectButtonStyles]}
            >
              <Icon icon="x" size={ICON_SIZE} color={isDark ? colors.textDim : colors.text} />
            </Animated.View>
            <Animated.View style={[themed($iconContainer), animatedRejectPressedStyles]}>
              <Icon icon="x" size={ICON_SIZE} color={colors.error} />
            </Animated.View>
          </View>
        )
      },
    [isDark, animatedRejectButtonStyles, animatedRejectPressedStyles, themed],
  )

  const $themedItem = useThemedStyles($item)
  const $themedItemThumbnail = useThemedStyles($itemThumbnail)
  const $themedCardCopy = useThemedStyles($cardCopy)
  const $themedMetadata = useThemedStyles($metadata)
  const $themedMetadataText = useThemedStyles($metadataText)
  const $themedActionButton = useThemedStyles($actionButton)
  const $themedActionButtonText = useThemedStyles($actionButtonText)
  const $themedAcceptButton = useThemedStyles($acceptButton)
  const $themedRejectButton = useThemedStyles($rejectButton)

  return (
    <Animated.View style={animatedCardStyle}>
      <Card
        style={[
          $themedItem,
          isDark && {
            shadowOpacity: 0,
            elevation: 0,
          },
        ]}
        verticalAlignment="force-footer-bottom"
        {...accessibilityHintProps}
        HeadingComponent={
          <View style={$cardBody}>
            <View style={$themedCardCopy}>
              <View style={$themedMetadata}>
                <Text
                  style={$themedMetadataText}
                  size="xxs"
                  accessibilityLabel={getInvitationSenderInfo(invitation)}
                >
                  {getInvitationSenderInfo(invitation)}
                </Text>
                <Text
                  style={$themedMetadataText}
                  size="xxs"
                  accessibilityLabel={getInvitationTimeAgo(invitation)}
                >
                  {getInvitationTimeAgo(invitation)}
                </Text>
              </View>
              <Text text={getParsedInvitationMessage(invitation)} />
            </View>
            <Image source={imageUri} style={$themedItemThumbnail} contentFit="cover" />
          </View>
        }
        FooterComponent={
          <View style={$buttonContainer}>
            <Button
              tx="pendingInvitationScreen:accept"
              onPress={() => handleRespond(true)}
              style={[$themedActionButton, $themedAcceptButton]}
              textStyle={$themedActionButtonText}
              numberOfLines={1}
              accessibilityLabel={translate("pendingInvitationScreen:accept")}
              LeftAccessory={AcceptButtonLeftAccessory}
            />
            <Button
              tx="pendingInvitationScreen:reject"
              onPress={() => handleRespond(false)}
              style={[$themedActionButton, $themedRejectButton]}
              textStyle={$themedActionButtonText}
              numberOfLines={1}
              accessibilityLabel={translate("pendingInvitationScreen:reject")}
              LeftAccessory={RejectButtonLeftAccessory}
            />
          </View>
        }
      />
    </Animated.View>
  )
}

const $root: ViewStyle = {
  flex: 1,
}

const $listContentContainer: ViewStyle = {
  paddingHorizontal: spacing.lg,
  paddingBottom: spacing.xxl,
}

const $listContentPending: ViewStyle = {
  flexGrow: 1,
}

const $pending: ViewStyle = {
  flexGrow: 1,
  alignItems: "center",
  justifyContent: "center",
}

const $item: ThemedStyle<ViewStyle> = (theme) => ({
  padding: theme.spacing.md,
  marginTop: theme.spacing.md,
  minHeight: 120,
  backgroundColor: theme.colors.backgroundDim,
})

const $cardBody: ViewStyle = {
  flexDirection: "row",
  alignItems: "flex-start",
}

const $cardCopy: ThemedStyle<ViewStyle> = (theme) => ({
  flex: 1,
  marginEnd: theme.spacing.md,
})

const $itemThumbnail: ThemedStyle<ImageStyle> = (theme) => ({
  marginTop: theme.spacing.sm,
  height: 90,
  width: 90,
  alignSelf: "flex-start",
})

const $iconContainer: ThemedStyle<ViewStyle> = (theme) => ({
  height: ICON_SIZE,
  width: ICON_SIZE,
  flexDirection: "row",
  marginEnd: theme.spacing.xs,
})

const $metadata: ThemedStyle<ViewStyle> = (theme) => ({
  color: theme.colors.textDim,
  marginTop: theme.spacing.xs,
  flexDirection: "column",
})

const $metadataText: ThemedStyle<TextStyle> = (theme) => ({
  color: theme.colors.textDim,
  marginBottom: theme.spacing.xs,
})

const $buttonContainer: ViewStyle = {
  flexDirection: "row",
  alignItems: "center",
  alignSelf: "stretch",
  marginTop: spacing.md,
  gap: spacing.sm,
}

const $actionButton: ThemedStyle<ViewStyle> = (theme) => ({
  flex: 1,
  borderRadius: 22,
  justifyContent: "center",
  alignItems: "center",
  paddingHorizontal: theme.spacing.sm,
  paddingVertical: theme.spacing.xs,
  minHeight: 44,
})

const $actionButtonText: ThemedStyle<TextStyle> = ({ typography }) => ({
  fontSize: 14,
  lineHeight: 18,
  fontFamily: typography.primary.medium,
  flexShrink: 0,
})

const $acceptButton: ThemedStyle<ViewStyle> = (theme) => ({
  backgroundColor: theme.colors.backgroundDim,
  borderColor: theme.colors.tint,
})

const $rejectButton: ThemedStyle<ViewStyle> = (theme) => ({
  backgroundColor: theme.colors.errorBackground,
  borderColor: theme.colors.error,
})

const $emptyState: ViewStyle = {
  marginTop: spacing.xxl,
}

const $emptyStateImage: ImageStyle = {
  transform: [{ scaleX: isRTL ? -1 : 1 }],
}
