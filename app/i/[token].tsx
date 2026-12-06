import { Button } from "@/components/Button"
import { EmptyState } from "@/components/EmptyState"
import { Header } from "@/components/Header"
import { CircularProgress } from "@/components/CircularProgress"
import { CircularProgressScreen } from "@/components/CircularProgressScreen"
import { Screen } from "@/components/Screen"
import { Text } from "@/components/Text"
import { useInvitationTokenQuery, useRespondToInvitation } from "@/hooks/queries/useInvitationsQuery"
import { useInFlightAction } from "@/hooks/useInFlightAction"
import { isRTL, translate } from "@/i18n"
import { useIsAuthenticated } from "@/stores/authStore"
import type { ThemedStyle } from "@/theme"
import { spacing } from "@/theme"
import { useThemedStyles } from "@/theme/useThemedStyles"
import { useAppTheme } from "@/theme/context"
import { getCookbookImage } from "@/utils/cookbookImages"
import { Image } from "expo-image"
import { router, useLocalSearchParams } from "expo-router"
import React, { useCallback, useMemo, useState } from "react"
import { Alert, ImageStyle, TextStyle, View, ViewStyle } from "react-native"

export default function InvitationTokenScreen() {
  const { token } = useLocalSearchParams<{ token: string }>()
  const tokenValue = token ?? ""
  const isAuthenticated = useIsAuthenticated()
  const invitationQuery = useInvitationTokenQuery(tokenValue, isAuthenticated)
  const respondToInvitation = useRespondToInvitation()
  const { theme } = useAppTheme()

  const invitation = invitationQuery.data ?? null
  const isLoading = tokenValue.length > 0 && isAuthenticated && invitationQuery.isPending
  const error = !tokenValue
    ? translate("invitationLinkScreen:invalidLink")
    : !isAuthenticated || invitationQuery.isPending || invitation
      ? null
      : translate("invitationLinkScreen:vanished")
  const { isInFlight, run } = useInFlightAction()
  const [actionError, setActionError] = useState<string | null>(null)
  const [acceptedSuccessfully, setAcceptedSuccessfully] = useState(false)
  const [declinedSuccessfully, setDeclinedSuccessfully] = useState(false)

  const $themedEmptyState = useThemedStyles($emptyState)
  const $themedEmptyStateImage = useThemedStyles($emptyStateImage)
  const $themedCookbookImage = useThemedStyles($cookbookImage)
  const $themedCookbookTitle = useThemedStyles($cookbookTitle)

  const cookbookImageSource = useMemo(() => {
    if (invitation?.cookbookImage) {
      return { uri: invitation.cookbookImage }
    }
    if (invitation?.cookbookId) {
      return getCookbookImage(invitation.cookbookId)
    }
    return null
  }, [invitation])

  const handleAccept = useCallback(() => {
    run(async () => {
      if (!isAuthenticated) {
        Alert.alert(
          translate("invitationLinkScreen:loginRequiredTitle"),
          translate("invitationLinkScreen:loginRequiredMessage"),
          [
            { text: translate("common:cancel"), style: "cancel" },
            {
              text: translate("invitationLinkScreen:loginButton"),
              onPress: () => router.push("/login-options"),
            },
          ],
        )
        return
      }

      if (!token) return

      setActionError(null)
      const startTime = Date.now()
      const success = await respondToInvitation(token, true, true)
      const elapsedTime = Date.now() - startTime
      const minDelay = 1000
      if (elapsedTime < minDelay) {
        await new Promise((resolve) => setTimeout(resolve, minDelay - elapsedTime))
      }

      if (success === true) {
        setAcceptedSuccessfully(true)
      } else {
        const conflict = typeof success === "object" && success.conflict
        setActionError(
          conflict
            ? translate("invitationLinkScreen:alreadyRedeemed")
            : translate("invitationLinkScreen:acceptFailed"),
        )
      }
    })
  }, [isAuthenticated, token, respondToInvitation, run])

  const handleReject = useCallback(() => {
    run(async () => {
      if (!token) return

      setActionError(null)
      const startTime = Date.now()
      const success = await respondToInvitation(token, false, true)
      const elapsedTime = Date.now() - startTime
      const minDelay = 1000
      if (elapsedTime < minDelay) {
        await new Promise((resolve) => setTimeout(resolve, minDelay - elapsedTime))
      }
      if (success === true) {
        setDeclinedSuccessfully(true)
      } else {
        const conflict = typeof success === "object" && success.conflict
        setActionError(
          conflict
            ? translate("invitationLinkScreen:alreadyRedeemed")
            : translate("invitationLinkScreen:declineFailed"),
        )
      }
    })
  }, [token, respondToInvitation, run])

  if (isInFlight) {
    return (
      <CircularProgressScreen
        durationMs={1_000}
        accessibilityLabel={translate("invitationLinkScreen:loadingShort")}
      />
    )
  }

  if (acceptedSuccessfully && invitation) {
    return (
      <Screen style={$root} preset="scroll">
        <Header
          titleTx="invitationLinkScreen:title"
          leftIcon="back"
          onLeftPress={() => router.replace("../../(tabs)/cookbooks")}
        />
        <Text
          tx="invitationLinkScreen:successHeading"
          preset="heading"
          style={{ marginTop: spacing.lg, textAlign: "center", paddingHorizontal: spacing.md }}
        />
        <Text
          tx="invitationLinkScreen:successMessage"
          style={{ marginTop: spacing.sm, textAlign: "center", paddingHorizontal: spacing.md }}
        />
        <View style={$cookbookContainer}>
          {cookbookImageSource && (
            <Image source={cookbookImageSource} style={$themedCookbookImage} contentFit="cover" />
          )}
          {invitation.cookbookTitle && (
            <Text
              text={invitation.cookbookTitle}
              preset="subheading"
              style={$themedCookbookTitle}
            />
          )}
        </View>
        <Button
          tx="invitationLinkScreen:backToCookbooks"
          onPress={() => router.replace("../../(tabs)/cookbooks")}
          style={{ marginTop: spacing.xl, marginHorizontal: spacing.md }}
        />
      </Screen>
    )
  }

  if (declinedSuccessfully && invitation) {
    return (
      <Screen style={$root} preset="scroll">
        <Header
          titleTx="invitationLinkScreen:title"
          leftIcon="back"
          onLeftPress={() => router.replace("../../(tabs)/cookbooks")}
        />
        <Text
          tx="invitationLinkScreen:declinedHeading"
          preset="heading"
          style={{ marginTop: spacing.lg, textAlign: "center", paddingHorizontal: spacing.md }}
        />
        <Text
          tx="invitationLinkScreen:declinedMessage"
          style={{ marginTop: spacing.sm, textAlign: "center", paddingHorizontal: spacing.md }}
        />
        <View style={$cookbookContainer}>
          {cookbookImageSource && (
            <Image source={cookbookImageSource} style={$themedCookbookImage} contentFit="cover" />
          )}
          {invitation.cookbookTitle && (
            <Text
              text={invitation.cookbookTitle}
              preset="subheading"
              style={$themedCookbookTitle}
            />
          )}
        </View>
        <Button
          tx="invitationLinkScreen:backToCookbooks"
          onPress={() => router.replace("../../(tabs)/cookbooks")}
          style={{ marginTop: spacing.xl, marginHorizontal: spacing.md }}
        />
      </Screen>
    )
  }

  if (isLoading) {
    return (
      <Screen style={$root} preset="scroll">
        <Header
          titleTx="invitationLinkScreen:title"
          leftIcon="back"
          onLeftPress={() => router.back()}
        />
        <View style={$loadingIndicator}>
          <CircularProgress accessibilityLabel={translate("invitationLinkScreen:loading")} />
        </View>
        <Text
          tx="invitationLinkScreen:loading"
          style={{ marginTop: spacing.md, textAlign: "center", paddingHorizontal: spacing.md }}
        />
      </Screen>
    )
  }

  if (error) {
    return (
      <Screen style={$root} preset="scroll">
        <Header
          titleTx="invitationLinkScreen:title"
          leftIcon="back"
          onLeftPress={() => router.back()}
        />
        <View style={$centeredContent}>
          <EmptyState
            preset="generic"
            style={$themedEmptyState}
            contentTx="invitationLinkScreen:notFoundContent"
            imageStyle={$themedEmptyStateImage}
            ImageProps={{ resizeMode: "contain" }}
            button=""
          />
          <Button
            tx="invitationLinkScreen:goBack"
            onPress={() => router.back()}
            style={{ marginTop: spacing.lg, marginHorizontal: spacing.md }}
          />
        </View>
      </Screen>
    )
  }

  if (!invitation && !isAuthenticated) {
    return (
      <Screen style={$root} preset="scroll">
        <Header
          titleTx="invitationLinkScreen:title"
          leftIcon="back"
          onLeftPress={() => router.back()}
        />
        <Text
          tx="invitationLinkScreen:heading"
          preset="heading"
          style={{ marginTop: spacing.xxl, textAlign: "center", paddingHorizontal: spacing.md }}
        />
        <Text
          tx="invitationLinkScreen:loginToView"
          style={{ marginTop: spacing.md, paddingHorizontal: spacing.md, textAlign: "center" }}
        />
        <Button
          tx="invitationLinkScreen:loginButton"
          onPress={() => router.push("/login-options")}
          style={{ marginTop: spacing.xl, marginHorizontal: spacing.md }}
        />
        <Button
          tx="invitationLinkScreen:goBack"
          onPress={() => router.back()}
          style={{ marginTop: spacing.md, marginHorizontal: spacing.md }}
          preset="reversed"
        />
      </Screen>
    )
  }

  if (!invitation) {
    return (
      <Screen style={$root} preset="scroll">
        <Header
          titleTx="invitationLinkScreen:title"
          leftIcon="back"
          onLeftPress={() => router.back()}
        />
        <View style={$loadingIndicator}>
          <CircularProgress accessibilityLabel={translate("invitationLinkScreen:loading")} />
        </View>
        <Text
          tx="invitationLinkScreen:loading"
          style={{ marginTop: spacing.md, textAlign: "center", paddingHorizontal: spacing.md }}
        />
      </Screen>
    )
  }

  return (
    <Screen style={$root} preset="scroll">
      <Header
        titleTx="invitationLinkScreen:title"
        leftIcon="back"
        onLeftPress={() => router.back()}
      />
      <Text
        tx="invitationLinkScreen:invitedHeading"
        preset="heading"
        style={{ marginTop: spacing.lg, textAlign: "center", paddingHorizontal: spacing.md }}
      />

      <View style={$cookbookContainer}>
        {cookbookImageSource && (
          <Image source={cookbookImageSource} style={$themedCookbookImage} contentFit="cover" />
        )}
        {invitation.cookbookTitle && (
          <Text text={invitation.cookbookTitle} preset="subheading" style={$themedCookbookTitle} />
        )}
      </View>

      {!isAuthenticated && (
        <Text
          tx="invitationLinkScreen:loginToAccept"
          preset="formHelper"
          style={{ marginTop: spacing.md, paddingHorizontal: spacing.md, textAlign: "center" }}
        />
      )}

      <Button
        tx={
          isAuthenticated
            ? "invitationLinkScreen:acceptButton"
            : "invitationLinkScreen:loginToAcceptButton"
        }
        onPress={handleAccept}
        disabled={isInFlight}
        style={{ marginTop: spacing.xl, marginHorizontal: spacing.md }}
      />

      {isAuthenticated && (
        <Button
          tx="invitationLinkScreen:declineButton"
          onPress={handleReject}
          disabled={isInFlight}
          style={{ marginTop: spacing.md, marginHorizontal: spacing.md }}
          preset="reversed"
        />
      )}

      {actionError && (
        <Text
          text={actionError}
          style={{
            color: theme.colors.error,
            marginTop: spacing.md,
            textAlign: "center",
            paddingHorizontal: spacing.md,
          }}
        />
      )}
    </Screen>
  )
}

const $loadingIndicator: ViewStyle = {
  marginTop: spacing.xxl,
  alignItems: "center",
}

const $root: ViewStyle = {
  flex: 1,
}

const $centeredContent: ViewStyle = {
  flex: 1,
  justifyContent: "center",
}

const $emptyState: ThemedStyle<ViewStyle> = (theme) => ({
  paddingHorizontal: theme.spacing.md,
  marginTop: theme.spacing.xxxl,
})

const $emptyStateImage: ThemedStyle<ImageStyle> = () => ({
  transform: [{ scaleX: isRTL ? -1 : 1 }],
})

const $cookbookContainer: ViewStyle = {
  alignItems: "center",
  marginTop: spacing.lg,
  paddingHorizontal: spacing.md,
}

const $cookbookImage: ThemedStyle<ImageStyle> = (theme) => ({
  width: 120,
  height: 120,
  borderRadius: spacing.sm,
  marginBottom: spacing.md,
})

const $cookbookTitle: ThemedStyle<TextStyle> = () => ({
  textAlign: "center",
})
