import { CircularProgress } from "@/components/CircularProgress"
import { CircularProgressScreen } from "@/components/CircularProgressScreen"
import { Popover, type PopoverOption } from "@/components/Popover"
import { Divider } from "@/components/Divider"
import { EmptyState } from "@/components/EmptyState"
import { FloatingActionButton } from "@/components/FloatingActionButton"
import { GettingStartedGuide } from "@/components/cookbooks/GettingStartedGuide"
import { RecipeIndexRail } from "@/components/cookbooks/RecipeIndexRail"
import { RecipeTagFilters, type RecipeTagKey } from "@/components/cookbooks/RecipeTagFilters"
import { PressableIcon } from "@/components/Icon"
import { ItemNotFound } from "@/components/ItemNotFound"
import { Screen } from "@/components/Screen"
import { SearchBar } from "@/components/SearchBar"
import { Text } from "@/components/Text"
import { useCookbookById } from "@/hooks/queries/useCookbooksQuery"
import { useRecipesList } from "@/hooks/queries/useRecipesQuery"
import { useInFlightAction } from "@/hooks/useInFlightAction"
import { useSelectedCookbook } from "@/hooks/useSelectedCookbook"
import { useManualRefresh } from "@/hooks/useManualRefresh"
import { isRTL } from "@/i18n"
import { normalizeLanguageCode } from "@/i18n/language"
import { getRecipe } from "@/services/api/wrappers/recipes"
import { invalidateCookbookLists } from "@/services/query/invalidateQueries"
import { canAddRecipe, canSendInvite, isOwnerTier } from "@/utils/membershipTier"
import { useCookbookDetailTour } from "@/hooks/useGettingStartedScreenTour"
import { useMembershipStore } from "@/stores/membershipStore"
import { useUiStore } from "@/stores/uiStore"
import type { RecipeBriefItem } from "@/types/recipe"
import type { ThemedStyle } from "@/theme"
import { spacing } from "@/theme"
import { useThemedStyles } from "@/theme/useThemedStyles"
import { useAppTheme } from "@/theme/context"
import { groupRecipesBySection, type RecipeIndexSection } from "@/utils/recipeIndex"
import { getCookbookImage } from "@/utils/cookbookImages"
import { recipeDetailToRecipeToAdd } from "@/utils/recipeFormMappers"
import { normalizeRouteParam } from "@/utils/routeParams"
import { useHeader } from "@/utils/useHeader"
import { useQueryClient } from "@tanstack/react-query"
import { router, useLocalSearchParams } from "expo-router"
import { useTranslation } from "react-i18next"
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react"
import {
  ActivityIndicator,
  Alert,
  ImageStyle,
  SectionList,
  TextStyle,
  TouchableOpacity,
  View,
  ViewStyle,
  type ViewToken,
} from "react-native"

export default function CookbookScreen() {
  const queryClient = useQueryClient()
  const ownMembership = useMembershipStore((s) => s.ownMembership)
  const loadedMembershipCookbookId = useMembershipStore((s) => s.loadedCookbookId)
  const singleByCookbookId = useMembershipStore((s) => s.singleByCookbookId)
  const deleteMembership = useMembershipStore((s) => s.delete)
  const setSelectedCookbookId = useUiStore((s) => s.setSelectedCookbookId)
  const setRecipeToAdd = useUiStore((s) => s.setRecipeToAdd)
  const { selected, setSelectedById } = useSelectedCookbook()
  const { id, copyInto: rawCopyInto } = useLocalSearchParams<{ id: string; copyInto?: string }>()
  const copyIntoId = normalizeRouteParam(rawCopyInto)
  const isCopying = !!copyIntoId && copyIntoId !== (id ?? "")
  const { themed, theme } = useAppTheme()
  const { t, i18n } = useTranslation()

  const isAuthor = isOwnerTier(ownMembership?.tier)

  const [popoverVisible, setPopoverVisible] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const cookbookId = id ?? ""
  const { cookbook: routeCookbook, isLoading: isRouteCookbookLoading } = useCookbookById(
    isCopying ? cookbookId : null,
  )
  const shownCookbook = isCopying ? routeCookbook : selected
  const { isInFlight, run } = useInFlightAction()
  const {
    recipes,
    isListPending,
    listHasNextPage,
    isLoadingMore,
    refetch,
    fetchNextPage,
    data: recipesQueryData,
  } = useRecipesList(cookbookId)
  const recipeListTotalCount = recipesQueryData?.pages[0]?.totalCount ?? recipes.length
  const { refreshing, onRefresh } = useManualRefresh(useCallback(() => refetch(), [refetch]))
  const [selectedTags, setSelectedTags] = useState<Set<RecipeTagKey>>(new Set())
  const [filterExpanded, setFilterExpanded] = useState(false)
  const [activeSection, setActiveSection] = useState<string | null>(null)
  const listRef = useRef<SectionList<RecipeBriefItem, RecipeIndexSection<RecipeBriefItem>>>(null)
  const pendingSectionIndex = useRef<number | null>(null)

  const $themedEmptyState = useThemedStyles($emptyState)
  const $themedEmptyStateImage = useThemedStyles($emptyStateImage)
  const $themedRoot = useThemedStyles($root)
  const $themedListFooter = useThemedStyles($listFooter)
  const $themedSectionHeader = useThemedStyles($sectionHeader)
  const $themedSectionHeaderText = useThemedStyles($sectionHeaderText)
  const $themedRecipeRow = useThemedStyles($recipeRow)
  const $themedRecipeTitle = useThemedStyles($recipeTitle)
  const toggleTag = useCallback((tag: RecipeTagKey) => {
    setSelectedTags((prev) => {
      const next = new Set(prev)
      if (next.has(tag)) {
        next.delete(tag)
      } else {
        next.add(tag)
      }
      return next
    })
  }, [])

  const clearFilters = () => {
    setSearchQuery("")
    setSelectedTags(new Set())
  }

  const q = searchQuery.trim().toLowerCase()
  const hasActiveFilters = q.length > 0 || selectedTags.size > 0
  const showAddFirstRecipe = !isListPending && recipes.length === 0 && !hasActiveFilters
  const language = normalizeLanguageCode(i18n.language) ?? "en"
  const filteredItems = useMemo(() => {
    let items = recipes
    if (q) items = items.filter((recipe) => recipe.title.toLowerCase().includes(q))
    if (selectedTags.size > 0) {
      items = items.filter((recipe) =>
        Array.from(selectedTags).every((tag) => recipe[tag] === true),
      )
    }
    return items
  }, [recipes, q, selectedTags])
  const sections = useMemo(
    () => groupRecipesBySection(filteredItems, language),
    [filteredItems, language],
  )
  const highlightedSection = sections.some((section) => section.title === activeSection)
    ? activeSection
    : (sections[0]?.title ?? null)
  const showRail = sections.length > 1

  const onViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      const sectionTitle = viewableItems.find((token) => token.section)?.section?.title
      if (typeof sectionTitle !== "string") return
      setActiveSection((current) => (current === sectionTitle ? current : sectionTitle))
    },
    [],
  )

  const jumpToSection = useCallback((sectionIndex: number) => {
    pendingSectionIndex.current = sectionIndex
    listRef.current?.scrollToLocation({
      sectionIndex,
      itemIndex: 0,
      animated: false,
      viewOffset: spacing.xl,
    })
  }, [])

  const onScrollToIndexFailed = useCallback(() => {
    const sectionIndex = pendingSectionIndex.current
    if (sectionIndex == null) return
    setTimeout(() => {
      listRef.current?.scrollToLocation({
        sectionIndex,
        itemIndex: 0,
        animated: false,
        viewOffset: spacing.xl,
      })
    }, 80)
  }, [])

  const handleLoadMore = useCallback(() => {
    if (!listHasNextPage || isLoadingMore) return
    void fetchNextPage()
  }, [listHasNextPage, isLoadingMore, fetchNextPage])

  const handlePressEdit = useCallback(() => {
    if (!isAuthor) return
    router.push(`./${id}/edit`)
  }, [isAuthor, id])

  const handlePressLeave = useCallback(async () => {
    // TODO should refresh currentCookbook here to ensure membersCount is up to date.
    if (isAuthor && selected?.membersCount !== 1) {
      Alert.alert(
        t("cookbookDetailScreen:leaveConfirmTitle"),
        t("cookbookDetailScreen:leaveTransferOwnershipFirst"),
        [
          {
            text: t("common:ok"),
            style: "cancel",
          },
        ],
      )
      return
    }

    Alert.alert(
      t("cookbookDetailScreen:leaveConfirmTitle"),
      t("cookbookDetailScreen:leaveConfirmMessage"),
      [
        {
          text: t("common:cancel"),
          style: "cancel",
        },
        {
          text: t("cookbookDetailScreen:leaveButton"),
          style: "destructive",
          onPress: async () => {
            if (!ownMembership?.id) return
            const result = await deleteMembership(ownMembership.id, cookbookId)
            if (result) {
              setSelectedCookbookId(null)
              void invalidateCookbookLists(queryClient)
              router.dismissTo("/(logged-in)/(tabs)/cookbooks")
            } else {
              Alert.alert(t("common:error"), t("cookbookDetailScreen:leaveError"))
            }
          },
        },
      ],
    )
  }, [
    cookbookId,
    isAuthor,
    selected,
    ownMembership,
    deleteMembership,
    setSelectedCookbookId,
    queryClient,
    t,
  ])

  const handlePressMore = () => setPopoverVisible(true)

  const openAddRecipeOptions = useCallback(() => {
    router.push("/(logged-in)/recipe/add-options")
  }, [])

  const openSendInvite = useCallback(() => {
    router.push("/(logged-in)/invitation/add-link")
  }, [])

  // Until this cookbook's membership loads, assume the person can act; the API still enforces it.
  const membershipLoaded = loadedMembershipCookbookId === cookbookId && ownMembership != null
  const canContribute = !membershipLoaded || canAddRecipe(ownMembership?.tier)
  const canInvite = !membershipLoaded || canSendInvite(ownMembership?.tier)

  const popoverOptions = useMemo<PopoverOption[]>(
    () => [
      ...(canInvite
        ? [
            {
              key: SEND_INVITE_KEY,
              tx: "cookbookDetailScreen:sendInvite" as const,
              leftIcon: "mail" as const,
              onPress: openSendInvite,
            },
          ]
        : []),
      {
        key: "viewMembers",
        tx: "cookbookDetailScreen:viewMembers" as const,
        leftIcon: "membership" as const,
        onPress: () => router.push("/(logged-in)/membership/list"),
      },
      ...(isAuthor
        ? [
            {
              key: "editCookbook",
              tx: "cookbookDetailScreen:editCookbook" as const,
              leftIcon: "settings" as const,
              onPress: handlePressEdit,
            },
          ]
        : []),
      {
        key: "leaveCookbook",
        tx: "cookbookDetailScreen:leaveCookbook" as const,
        leftIcon: "x" as const,
        destructive: true,
        onPress: handlePressLeave,
      },
    ],
    [canInvite, isAuthor, handlePressEdit, handlePressLeave, openSendInvite],
  )

  const fabRef = useRef<View>(null)
  const menuRef = useRef<View>(null)
  const { showFabGuide, showMenuGuide, fabAnchor, menuAnchor, leaveTour } = useCookbookDetailTour(
    canContribute && !isCopying,
    canInvite && !isCopying,
    fabRef,
    menuRef,
    !isCopying,
  )

  // Stale-while-revalidate: keep list when revisiting same cookbook; refresh in background.
  useLayoutEffect(() => {
    if (isCopying) return
    setSelectedById(cookbookId)
    void singleByCookbookId(cookbookId)
  }, [cookbookId, isCopying, singleByCookbookId, setSelectedById])

  const headerImageSource = useMemo(() => {
    if (!shownCookbook) return undefined
    if (shownCookbook.image) return { uri: shownCookbook.image }
    return getCookbookImage(shownCookbook.id)
  }, [shownCookbook])

  useHeader(
    {
      title: shownCookbook?.title ?? "",
      titleMode: "left",
      titleImageSource: headerImageSource,
      leftIcon: "back",
      onLeftPress: () =>
        router.canGoBack() ? router.back() : router.replace("/(logged-in)/(tabs)/cookbooks"),
      rightIcon: isCopying ? undefined : "more",
      onRightPress: !isCopying && shownCookbook ? () => handlePressMore() : undefined,
      RightActionComponent:
        !isCopying && showMenuGuide ? (
          <View
            ref={menuRef}
            onLayout={menuAnchor.onLayout}
            collapsable={false}
            style={$headerActionGuide}
          >
            <PressableIcon
              icon="more"
              size={24}
              color={theme.colors.tint}
              onPress={handlePressMore}
              accessibilityLabel={t("cookbookDetailScreen:moreOptionsA11y")}
              containerStyle={themed($headerActionRing)}
            />
          </View>
        ) : undefined,
    },
    [
      shownCookbook?.title,
      shownCookbook?.image,
      shownCookbook?.id,
      id,
      isCopying,
      showMenuGuide,
      theme.colors.tint,
    ],
  )

  const handlePressRecipe = (recipeId: string) => {
    if (!isCopying) {
      router.push(`/(logged-in)/recipe/${recipeId}`)
      return
    }
    void run(async () => {
      const result = await getRecipe(recipeId, cookbookId)
      if (result.kind !== "ok") {
        Alert.alert(t("common:error"), t("recipeCopyFromCookbook:loadFailed"))
        return
      }
      setRecipeToAdd(recipeDetailToRecipeToAdd(result.recipe))
      router.push("/(logged-in)/recipe/add")
    })
  }

  if (!shownCookbook) {
    if (isCopying && isRouteCookbookLoading) {
      return (
        <CircularProgressScreen accessibilityLabel={t("cookbookDetailScreen:loadingRecipes")} />
      )
    }
    return <ItemNotFound messageTx="itemNotFound:cookbook" />
  }

  return (
    <View style={$tourRoot}>
      <Popover
        visible={popoverVisible}
        onDismiss={() => setPopoverVisible(false)}
        options={popoverOptions}
        highlightKey={showMenuGuide ? SEND_INVITE_KEY : undefined}
      />
      <Screen preset="fixed" style={$themedRoot} contentContainerStyle={$screenBody}>
        {showAddFirstRecipe ? null : (
          <View>
            <SearchBar
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder={t("recipeListScreen:searchPlaceholder")}
              leftIcon={filterExpanded ? "filterFilled" : "filter"}
              leftIconColor={selectedTags.size > 0 ? theme.colors.tint : theme.colors.textDim}
              onLeftIconPress={() => setFilterExpanded((v) => !v)}
            />
            {(filterExpanded || selectedTags.size > 0) && (
              <RecipeTagFilters
                selectedTags={selectedTags}
                selectedOnly={!filterExpanded}
                onToggle={toggleTag}
              />
            )}
            <Divider size={spacing.xs} />
          </View>
        )}
        <View style={$listFrame}>
          <SectionList<RecipeBriefItem, RecipeIndexSection<RecipeBriefItem>>
            ref={listRef}
            style={$listFrame}
            sections={sections}
            keyExtractor={(item) => String(item.id)}
            stickySectionHeadersEnabled
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[
              canContribute ? $listContentWithFab : undefined,
              showRail ? $listContentWithRail : undefined,
              isListPending ? $listContentPending : undefined,
            ]}
            ListEmptyComponent={
              isListPending ? (
                <View style={$pendingRecipes}>
                  <CircularProgress accessibilityLabel={t("cookbookDetailScreen:loadingRecipes")} />
                </View>
              ) : hasActiveFilters ? (
                <EmptyState
                  preset="generic"
                  headingTx="cookbookDetailScreen:noMatchingRecipes"
                  content=""
                  buttonTx="cookbookDetailScreen:clearFilters"
                  buttonOnPress={clearFilters}
                  style={$themedEmptyState}
                  imageStyle={$themedEmptyStateImage}
                  ImageProps={{ resizeMode: "contain" }}
                />
              ) : showAddFirstRecipe ? (
                <EmptyState
                  preset="generic"
                  headingTx="cookbookDetailScreen:addFirstRecipeTitle"
                  contentTx={
                    canContribute && !isCopying
                      ? "cookbookDetailScreen:addFirstRecipeDescription"
                      : "cookbookDetailScreen:noRecipesEmpty"
                  }
                  button=""
                  buttonTx={
                    canContribute && !isCopying ? "cookbookDetailScreen:addRecipe" : undefined
                  }
                  buttonOnPress={openAddRecipeOptions}
                  style={$themedEmptyState}
                  imageStyle={$themedEmptyStateImage}
                  ImageProps={{ resizeMode: "contain" }}
                />
              ) : (
                <EmptyState
                  preset="generic"
                  contentTx="cookbookDetailScreen:noRecipesEmpty"
                  style={$themedEmptyState}
                  buttonOnPress={onRefresh}
                  imageStyle={$themedEmptyStateImage}
                  ImageProps={{ resizeMode: "contain" }}
                />
              )
            }
            onRefresh={onRefresh}
            refreshing={refreshing && !isListPending}
            onEndReached={handleLoadMore}
            onEndReachedThreshold={0.4}
            ListFooterComponent={
              showAddFirstRecipe ||
              isListPending ||
              (hasActiveFilters && filteredItems.length === 0) ? null : (
                <View style={$themedListFooter}>
                  {isLoadingMore && <ActivityIndicator />}
                  <Text
                    weight="light"
                    tx={
                      hasActiveFilters
                        ? "cookbookDetailScreen:recipeCount"
                        : recipeListTotalCount > recipes.length
                          ? "cookbookDetailScreen:recipeCountLoaded"
                          : "cookbookDetailScreen:recipeCount"
                    }
                    txOptions={
                      hasActiveFilters
                        ? { count: filteredItems.length }
                        : recipeListTotalCount > recipes.length
                          ? {
                              loaded: recipes.length,
                              total: recipeListTotalCount,
                            }
                          : { count: recipeListTotalCount }
                    }
                  />
                </View>
              )
            }
            renderSectionHeader={({ section }) => (
              <View style={$themedSectionHeader}>
                <Text
                  accessibilityRole="header"
                  text={section.title}
                  size="xs"
                  style={$themedSectionHeaderText}
                />
              </View>
            )}
            renderItem={({ item }) => (
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => handlePressRecipe(item.id)}
                style={$themedRecipeRow}
              >
                <Text numberOfLines={2} text={item.title} size="sm" style={$themedRecipeTitle} />
              </TouchableOpacity>
            )}
            onViewableItemsChanged={onViewableItemsChanged}
            viewabilityConfig={VIEWABILITY_CONFIG}
            onScrollToIndexFailed={onScrollToIndexFailed}
          />
          {showRail ? (
            <RecipeIndexRail
              sections={sections}
              highlightedSection={highlightedSection}
              onJump={jumpToSection}
            />
          ) : null}
        </View>
      </Screen>
      {isCopying && isInFlight ? (
        <View style={$copyOpening} pointerEvents="none">
          <CircularProgress accessibilityLabel={t("cookbookDetailScreen:loadingRecipes")} />
        </View>
      ) : null}
      {canContribute && !isCopying && (!showAddFirstRecipe || showFabGuide) ? (
        <FloatingActionButton
          onPress={openAddRecipeOptions}
          accessibilityLabel={t("cookbookDetailScreen:addRecipe")}
          anchorRef={fabRef}
          onAnchorLayout={fabAnchor.onLayout}
        />
      ) : null}
      {showFabGuide ? (
        <GettingStartedGuide
          messageTx={
            canContribute ? "gettingStarted:guideRecipeFab" : "gettingStarted:guideViewOnly"
          }
          target={canContribute ? fabAnchor.target : null}
          pinToBottom={!canContribute}
          placeAbove={canContribute}
          onClose={leaveTour}
        />
      ) : null}
      {showMenuGuide ? (
        <GettingStartedGuide
          messageTx={canInvite ? "gettingStarted:guideInviteMenu" : "gettingStarted:guideViewOnly"}
          target={canInvite ? menuAnchor.target : null}
          pinToBottom={!canInvite}
          onClose={leaveTour}
        />
      ) : null}
    </View>
  )
}

const SEND_INVITE_KEY = "sendInvite"
const VIEWABILITY_CONFIG = { itemVisiblePercentThreshold: 30 }
const FAB_CLEARANCE = 56 + spacing.xl

const $tourRoot: ViewStyle = {
  flex: 1,
}

const $copyOpening: ViewStyle = {
  position: "absolute",
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
  alignItems: "center",
  justifyContent: "center",
}

const $listContentWithFab: ViewStyle = {
  paddingBottom: FAB_CLEARANCE,
}

const $listContentPending: ViewStyle = {
  flexGrow: 1,
}

const $pendingRecipes: ViewStyle = {
  flexGrow: 1,
  alignItems: "center",
  justifyContent: "center",
}

const $screenBody: ViewStyle = {
  flex: 1,
}

const $listFrame: ViewStyle = {
  flex: 1,
}

const $listContentWithRail: ViewStyle = {
  paddingEnd: spacing.xl,
}

const $headerActionGuide: ViewStyle = {
  height: "100%",
  justifyContent: "center",
  paddingHorizontal: spacing.xs,
  zIndex: 2,
}

const $headerActionRing: ThemedStyle<ViewStyle> = (theme) => ({
  padding: theme.spacing.xxs,
  borderWidth: 2,
  borderColor: theme.colors.tint,
  borderRadius: theme.spacing.sm,
})

const $emptyState: ThemedStyle<ViewStyle> = (theme) => ({
  marginTop: theme.spacing.xxl,
  paddingHorizontal: theme.spacing.md,
})

const $emptyStateImage: ThemedStyle<ImageStyle> = (theme) => ({
  transform: [{ scaleX: isRTL ? -1 : 1 }],
})

const $sectionHeader: ThemedStyle<ViewStyle> = (theme) => ({
  backgroundColor: theme.colors.background,
  paddingHorizontal: theme.spacing.md,
  paddingTop: theme.spacing.sm,
  paddingBottom: theme.spacing.xxs,
})

const $sectionHeaderText: ThemedStyle<TextStyle> = (theme) => ({
  color: theme.colors.tint,
  fontFamily: theme.typography.secondary.medium,
})

const $recipeRow: ThemedStyle<ViewStyle> = (theme) => ({
  paddingVertical: theme.spacing.sm,
  paddingHorizontal: theme.spacing.md,
  borderTopWidth: 1,
  borderTopColor: theme.colors.separator,
})

const $recipeTitle: ThemedStyle<TextStyle> = (theme) => ({
  color: theme.colors.text,
  fontFamily: theme.typography.secondary.normal,
})

const $root: ThemedStyle<ViewStyle> = (theme) => ({
  flex: 1,
})

const $listFooter: ThemedStyle<ViewStyle> = (theme) => ({
  height: theme.spacing.xxxl,
  alignItems: "center",
  justifyContent: "center",
})
