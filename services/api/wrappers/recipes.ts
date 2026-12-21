import Config from "@/config"
import type { components } from "@/services/api/generated/schema"
import type { RecipeList, RecipeDetail, RecipeToAdd } from "@/types/recipe"
import { GeneralApiProblem } from "@/services/api/apiProblem"
import { apiClientInstance } from "@/services/api/client"
import {
  ApiResult,
  toOkResult,
  toProblemFromError,
  toProblemFromResponse,
} from "@/services/api/toApiResult"
import { File } from "expo-file-system"
import { SaveFormat, manipulateAsync } from "expo-image-manipulator"
import { ImagePickerAsset } from "expo-image-picker"
import { toUploadPart } from "@/services/api/wrappers/images"
import * as SecureStore from "expo-secure-store"
import { Platform } from "react-native"

/** AI / video recipe imports often exceed the default 10s API client timeout. */
const RECIPE_AI_IMPORT_TIMEOUT_MS = 35_000

/** A full-recipe rewrite is still in flight past 10s and can include one OpenAI retry. */
const RECIPE_AI_APPLY_TIMEOUT_MS = 45_000

const { client } = apiClientInstance

export async function getRecipes(
  cookbookId: string,
  search: string,
  pageNumber: number,
  pageSize: number,
): Promise<ApiResult<{ recipes: RecipeList }>> {
  try {
    const { data, error, response } = await client.GET("/api/Cookbooks/{cookbookId}/Recipes", {
      params: {
        path: { cookbookId },
        query: {
          Search: search || undefined,
          PageNumber: pageNumber,
          PageSize: pageSize,
        },
      },
    })
    if (!response.ok)
      return toProblemFromResponse(response, (error ?? null) as { detail?: string } | null)
    if (!data) return { kind: "not-found" }
    return toOkResult({ recipes: data as RecipeList })
  } catch (e) {
    return toProblemFromError(e)
  }
}

export async function getRecipe(
  recipeId: string,
  cookbookId: string,
): Promise<ApiResult<{ recipe: RecipeDetail }>> {
  try {
    const { data, error, response } = await client.GET("/api/Cookbooks/{cookbookId}/Recipes/{id}", {
      params: { path: { cookbookId, id: recipeId } },
    })
    if (!response.ok)
      return toProblemFromResponse(response, (error ?? null) as { detail?: string } | null)
    if (!data) return { kind: "not-found" }
    return toOkResult({ recipe: data as RecipeDetail })
  } catch (e) {
    return toProblemFromError(e)
  }
}

export async function createRecipe(
  cookbookId: string,
  recipe: RecipeToAdd,
): Promise<ApiResult<{ recipeId: string }>> {
  try {
    const { data, error, response } = await client.POST("/api/Cookbooks/{cookbookId}/Recipes", {
      params: { path: { cookbookId } },
      body: recipe as unknown as components["schemas"]["CreateRecipeDto"],
    })
    if (!response.ok)
      return toProblemFromResponse(response, (error ?? null) as { detail?: string } | null)
    if (data === undefined || data === null) return { kind: "not-found" }
    return toOkResult({ recipeId: data })
  } catch (e) {
    return toProblemFromError(e)
  }
}

export async function updateRecipe(
  recipe: RecipeDetail,
  cookbookId: string,
): Promise<ApiResult<{ recipeId: string }>> {
  try {
    const { error, response } = await client.PUT("/api/Cookbooks/{cookbookId}/Recipes/{id}", {
      params: { path: { cookbookId, id: recipe.id } },
      body: recipe as unknown as components["schemas"]["UpdateRecipeDto"],
    })
    if (!response.ok)
      return toProblemFromResponse(response, (error ?? null) as { detail?: string } | null)
    return toOkResult({ recipeId: recipe.id })
  } catch (e) {
    return toProblemFromError(e)
  }
}

export async function recordRecipeMade(
  recipeId: string,
  cookbookId: string,
): Promise<{ kind: "ok" } | GeneralApiProblem> {
  try {
    const { error, response } = await client.POST("/api/Cookbooks/{cookbookId}/Recipes/{id}/made", {
      params: { path: { cookbookId, id: recipeId } },
    })
    if (!response.ok)
      return toProblemFromResponse(response, (error ?? null) as { detail?: string } | null)
    return { kind: "ok" }
  } catch (e) {
    return toProblemFromError(e)
  }
}

export async function deleteRecipe(
  recipeId: string,
  cookbookId: string,
): Promise<{ kind: "ok" } | GeneralApiProblem> {
  try {
    const { error, response } = await client.DELETE("/api/Cookbooks/{cookbookId}/Recipes/{id}", {
      params: { path: { cookbookId, id: recipeId } },
    })
    if (!response.ok)
      return toProblemFromResponse(response, (error ?? null) as { detail?: string } | null)
    return { kind: "ok" }
  } catch (e) {
    return toProblemFromError(e)
  }
}

export async function extractRecipeFromUrl(
  url: string,
): Promise<ApiResult<{ recipe: RecipeToAdd }>> {
  try {
    const { data, error, response } = await client.POST("/api/Recipes/parse-from-url", {
      body: { url },
      timeout: RECIPE_AI_IMPORT_TIMEOUT_MS,
    })
    if (!response.ok)
      return toProblemFromResponse(response, (error ?? null) as { detail?: string } | null)
    if (!data) return { kind: "not-found" }
    return toOkResult({ recipe: data as unknown as RecipeToAdd })
  } catch (e) {
    return toProblemFromError(e)
  }
}

export async function extractRecipeFromVoice(
  transcript: string,
): Promise<ApiResult<{ recipe: RecipeToAdd }>> {
  try {
    const { data, error, response } = await client.POST("/api/Recipes/parse-from-voice", {
      body: { transcript },
      timeout: RECIPE_AI_IMPORT_TIMEOUT_MS,
    })
    if (!response.ok)
      return toProblemFromResponse(response, (error ?? null) as { detail?: string } | null)
    if (!data) return { kind: "not-found" }
    return toOkResult({ recipe: data as unknown as RecipeToAdd })
  } catch (e) {
    return toProblemFromError(e)
  }
}

export async function applyRecipeEditFromPrompt(
  prompt: string,
  recipe: components["schemas"]["RecipeDto"],
): Promise<ApiResult<{ recipe: components["schemas"]["RecipeDto"] }>> {
  try {
    const { data, error, response } = await client.POST("/api/Recipes/apply-prompt", {
      body: { prompt, recipe },
      timeout: RECIPE_AI_APPLY_TIMEOUT_MS,
    })
    if (!response.ok)
      return toProblemFromResponse(response, (error ?? null) as { detail?: string } | null)
    if (!data) return { kind: "not-found" }
    return toOkResult({ recipe: data as components["schemas"]["RecipeDto"] })
  } catch (e) {
    return toProblemFromError(e)
  }
}

export async function extractRecipeFromSocialUrl(
  url: string,
): Promise<ApiResult<{ recipe: RecipeToAdd }>> {
  const baseUrl = Config.API_URL.replace(/\/api\/?$/, "")
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), RECIPE_AI_IMPORT_TIMEOUT_MS)

  try {
    const accessToken = await SecureStore.getItemAsync("accessToken")
    const response = await fetch(`${baseUrl}/api/Recipes/parse-from-url`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json",
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: JSON.stringify({ url, extractFromVideo: true }),
      signal: controller.signal,
    })
    clearTimeout(timeoutId)

    if (!response.ok) return toProblemFromResponse(response, null)
    const data = await response.json()
    if (!data) return { kind: "not-found" }
    return toOkResult({ recipe: data as RecipeToAdd })
  } catch (e) {
    clearTimeout(timeoutId)
    return toProblemFromError(e)
  }
}

export async function extractRecipeFromImage(
  image: ImagePickerAsset,
): Promise<ApiResult<{ recipe: RecipeToAdd }>> {
  const baseUrl = Config.API_URL.replace(/\/api\/?$/, "")
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), RECIPE_AI_IMPORT_TIMEOUT_MS)

  try {
    const isWeb = Platform.OS === "web"
    const jpeg = await manipulateAsync(image.uri, [], {
      compress: 0.8,
      format: SaveFormat.JPEG,
      base64: isWeb,
    })
    const formData = new FormData()
    if (isWeb) {
      const part = await toUploadPart({
        ...image,
        uri: jpeg.uri,
        base64: jpeg.base64 ?? undefined,
        mimeType: "image/jpeg",
        fileName: "image.jpg",
      })
      formData.append("file", part.blob, part.filename)
    } else {
      // Native fetch can read the JPEG file directly. Android cannot fetch a data URI.
      const file = new File(jpeg.uri)
      formData.append("file", file, "image.jpg")
    }

    const accessToken = await SecureStore.getItemAsync("accessToken")
    const response = await fetch(`${baseUrl}/api/Recipes/parse-from-image`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: formData,
      signal: controller.signal,
    })
    clearTimeout(timeoutId)

    if (!response.ok) return toProblemFromResponse(response, null)
    const data = await response.json()
    if (!data) return { kind: "not-found" }
    return toOkResult({ recipe: data as unknown as RecipeToAdd })
  } catch (e) {
    clearTimeout(timeoutId)
    return toProblemFromError(e)
  }
}
