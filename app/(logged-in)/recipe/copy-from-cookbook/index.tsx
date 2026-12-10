import { CircularProgressScreen } from "@/components/CircularProgressScreen"
import { CookbookCard } from "@/components/cookbooks/CookbookCard"
import { EmptyState } from "@/components/EmptyState"
import { Screen } from "@/components/Screen"
import { useCookbooksList } from "@/hooks/queries/useCookbooksQuery"
import { useManualRefresh } from "@/hooks/useManualRefresh"
import { useUiStore } from "@/stores/uiStore"
import { spacing } from "@/theme"
import { useAppTheme } from "@/theme/context"
import type { CookbookItem } from "@/types/cookbook"
import { getCookbooksForList } from "@/utils/cookbookList"
import { useHeader } from "@/utils/useHeader"
import { router } from "expo-router"
import { useCallback, useEffect, useMemo } from "react"
import { useTranslation } from "react-i18next"
import { ActivityIndicator, FlatList, View, ViewStyle } from "react-native"

export default function CopyFromCookbookScreen() {
  const { themeContext } = useAppTheme()
  const { t } = useTranslation()
  const isDark = themeContext === "dark"
  const selectedCookbookId = useUiStore((s) => s.selectedCookbookId)
  const { cookbooks, isListPending, listHasNextPage, isLoadingMore, refetch, fetchNextPage } =
    useCookbooksList()
  const { refreshing, onRefresh } = useManualRefresh(useCallback(() => refetch(), [refetch]))

  const others = useMemo(
    () => getCookbooksForList(cookbooks).filter((cookbook) => cookbook.id !== selectedCookbookId),
    [cookbooks, selectedCookbookId],
  )

  useHeader({
    leftIcon: "back",
    titleTx: "recipeCopyFromCookbook:cookbooksTitle",
    onLeftPress: () => router.back(),
  })

  useEffect(() => {
    if (isListPending || isLoadingMore || others.length > 0 || !listHasNextPage) return
    void fetchNextPage()
  }, [fetchNextPage, isListPending, isLoadingMore, listHasNextPage, others.length])

  const handleLoadMore = useCallback(() => {
    if (!listHasNextPage || isLoadingMore) return
    void fetchNextPage()
  }, [listHasNextPage, isLoadingMore, fetchNextPage])

  const openCookbook = useCallback(
    (cookbookId: string) => {
      if (!selectedCookbookId) return
      router.push({
        pathname: "/(logged-in)/cookbook/[id]",
        params: { id: cookbookId, copyInto: selectedCookbookId },
      })
    },
    [selectedCookbookId],
  )

  if (isListPending || (others.length === 0 && (isLoadingMore || listHasNextPage))) {
    return <CircularProgressScreen accessibilityLabel={t("cookbooksScreen:loadingCookbooks")} />
  }

  return (
    <Screen preset="fixed" contentContainerStyle={$screen}>
      <FlatList<CookbookItem>
        data={others}
        keyExtractor={(item) => item.id}
        contentContainerStyle={$listContent}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.4}
        onRefresh={onRefresh}
        refreshing={refreshing}
        ListEmptyComponent={
          <EmptyState
            preset="generic"
            style={$emptyState}
            headingTx="recipeCopyFromCookbook:emptyCookbooksHeading"
            contentTx="recipeCopyFromCookbook:emptyCookbooksContent"
          />
        }
        ListFooterComponent={
          isLoadingMore ? (
            <View style={$footer}>
              <ActivityIndicator />
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <CookbookCard cookbook={item} isDark={isDark} onPress={() => openCookbook(item.id)} />
        )}
      />
    </Screen>
  )
}

const $screen: ViewStyle = {
  flex: 1,
}

const $listContent: ViewStyle = {
  paddingHorizontal: spacing.lg,
  paddingBottom: spacing.lg,
}

const $emptyState: ViewStyle = {
  marginTop: spacing.xxl,
}

const $footer: ViewStyle = {
  paddingVertical: spacing.md,
  alignItems: "center",
}
