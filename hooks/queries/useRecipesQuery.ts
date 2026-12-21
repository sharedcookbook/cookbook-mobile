import type { RecipeBriefItem, RecipeDetail, RecipeListPage, RecipeToAdd } from "@/types/recipe"
import { api } from "@/services/api"
import { getRecipe, getRecipes, recordRecipeMade } from "@/services/api/wrappers/recipes"
import { invalidateCookbookLists, invalidateRecipeLists } from "@/services/query/invalidateQueries"
import { queryKeys } from "@/services/query/queryKeys"
import { ApiQueryError, unwrapApiResult } from "@/services/query/unwrapApiResult"
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
} from "@tanstack/react-query"

export const RECIPE_LIST_PAGE_SIZE = 50

function normalizeRecipeList(page: RecipeListPage) {
  return {
    items: (page.items ?? []) as RecipeBriefItem[],
    pageNumber: page.pageNumber ?? 1,
    totalPages: page.totalPages ?? 1,
    totalCount: page.totalCount ?? 0,
    hasNextPage: page.hasNextPage ?? false,
  }
}

async function fetchRecipesPage(cookbookId: string, search: string, pageNumber: number) {
  const result = await getRecipes(cookbookId, search, pageNumber, RECIPE_LIST_PAGE_SIZE)
  const data = unwrapApiResult(result)
  return normalizeRecipeList(data.recipes)
}

export function useRecipesInfiniteQuery(cookbookId: string, search = "") {
  return useInfiniteQuery({
    queryKey: queryKeys.recipes.list(cookbookId, search),
    queryFn: ({ pageParam }) => fetchRecipesPage(cookbookId, search, pageParam),
    initialPageParam: 1,
    enabled: !!cookbookId,
    getNextPageParam: (lastPage, _allPages, lastPageParam) => {
      if (lastPage.pageNumber >= lastPage.totalPages) return undefined
      return lastPageParam + 1
    },
  })
}

export function useRecipesList(cookbookId: string, search = "") {
  const query = useRecipesInfiniteQuery(cookbookId, search)
  const recipes = query.data?.pages.flatMap((p) => p.items) ?? []
  const lastPage = query.data?.pages.at(-1)
  return {
    ...query,
    recipes,
    listHasNextPage: (lastPage?.pageNumber ?? 1) < (lastPage?.totalPages ?? 1),
    isListPending: query.isPending && recipes.length === 0,
    isListEmpty: query.isSuccess && recipes.length === 0,
    isLoadingMore: query.isFetchingNextPage,
  }
}

/** Brief already loaded in a cookbook list, when this recipe was opened from one. */
export function findCachedRecipeBrief(queryClient: QueryClient, recipeId: string) {
  if (!recipeId) return undefined

  const lists = queryClient.getQueriesData<InfiniteData<{ items?: RecipeBriefItem[] }>>({
    queryKey: [...queryKeys.recipes.all, "list"],
  })

  for (const [, data] of lists) {
    for (const page of data?.pages ?? []) {
      const match = page.items?.find((item) => item.id === recipeId)
      if (match) return match
    }
  }

  return undefined
}

export function useRecipeQuery(recipeId: string, cookbookId: string | null) {
  return useQuery({
    queryKey: queryKeys.recipes.detail(recipeId, cookbookId ?? undefined),
    queryFn: async () => {
      const result = await getRecipe(recipeId, cookbookId ?? "")
      const data = unwrapApiResult(result)
      return data.recipe as RecipeDetail
    },
    enabled: !!recipeId && !!cookbookId,
    retry: (failureCount, error) => {
      if (error instanceof ApiQueryError && error.problem.kind === "not-found") return false
      return failureCount < 1
    },
  })
}

export function useCreateRecipeMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ recipe, cookbookId }: { recipe: RecipeToAdd; cookbookId: string }) => {
      const result = await api.createRecipe(cookbookId, recipe)
      return unwrapApiResult(result)
    },
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.recipes.list(variables.cookbookId, ""),
      })
      void invalidateCookbookLists(queryClient)
      void queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all })
    },
  })
}

export function useUpdateRecipeMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ recipe, cookbookId }: { recipe: RecipeDetail; cookbookId: string }) => {
      const result = await api.updateRecipe(recipe, cookbookId)
      if (result.kind !== "ok") throw new Error(result.kind)
      return { recipe, cookbookId }
    },
    onSuccess: ({ recipe, cookbookId }) => {
      queryClient.setQueryData(
        queryKeys.recipes.detail(recipe.id, cookbookId),
        recipe as RecipeDetail,
      )
      void invalidateRecipeLists(queryClient)
    },
  })
}

export function useRecordRecipeMadeMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ recipeId, cookbookId }: { recipeId: string; cookbookId: string }) => {
      const result = await recordRecipeMade(recipeId, cookbookId)
      unwrapApiResult(result)
      return { recipeId, cookbookId }
    },
    onSuccess: async ({ recipeId, cookbookId }) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.recipes.detail(recipeId, cookbookId) })
      queryClient.setQueryData<RecipeDetail>(
        queryKeys.recipes.detail(recipeId, cookbookId),
        (current) => {
          if (!current) return current
          return { ...current, madeCount: (current.madeCount ?? 0) + 1 }
        },
      )
      void queryClient.invalidateQueries({ queryKey: queryKeys.recipes.detail(recipeId) })
      void queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all })
    },
  })
}

export function useDeleteRecipeMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ recipeId, cookbookId }: { recipeId: string; cookbookId: string }) => {
      const result = await api.deleteRecipe(recipeId, cookbookId)
      if (result.kind !== "ok") throw new Error(result.kind)
      return { recipeId, cookbookId }
    },
    onMutate: ({ recipeId, cookbookId }) => {
      void queryClient.cancelQueries({ queryKey: queryKeys.recipes.detail(recipeId, cookbookId) })
    },
    onSuccess: ({ recipeId, cookbookId }) => {
      queryClient.removeQueries({ queryKey: queryKeys.recipes.detail(recipeId, cookbookId) })
      void invalidateRecipeLists(queryClient)
      void invalidateCookbookLists(queryClient)
    },
  })
}

export function useImportRecipeFromUrlMutation() {
  return useMutation({ mutationFn: (url: string) => api.extractRecipeFromUrl(url) })
}

export function useImportRecipeFromSocialUrlMutation() {
  return useMutation({ mutationFn: (url: string) => api.extractRecipeFromSocialUrl(url) })
}

export function useImportRecipeFromImageMutation() {
  return useMutation({
    mutationFn: (image: import("expo-image-picker").ImagePickerAsset) =>
      api.extractRecipeFromImage(image),
  })
}

export function useApplyRecipeEditFromPromptMutation() {
  return useMutation({
    mutationFn: ({
      prompt,
      recipe,
    }: {
      prompt: string
      recipe: import("@/services/api/generated/schema").components["schemas"]["RecipeDto"]
    }) => api.applyRecipeEditFromPrompt(prompt, recipe),
  })
}
