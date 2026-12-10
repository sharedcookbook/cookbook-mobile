import { CookbookInvitationStatus, type InvitationList, type Invitation } from "@/types/invitation"
import { apiClientInstance } from "@/services/api/client"
import {
  ApiResult,
  toOkResult,
  toProblemFromError,
  toProblemFromResponse,
} from "@/services/api/toApiResult"

const { client } = apiClientInstance

export async function getInvitationToken(
  token: string,
): Promise<ApiResult<{ invitation: Invitation }>> {
  try {
    const { data, error, response } = await client.GET("/api/InvitationTokens/{token}", {
      params: { path: { token } },
    })
    if (!response.ok)
      return toProblemFromResponse(response, (error ?? null) as { detail?: string } | null)
    if (!data) return { kind: "not-found" }
    return toOkResult({ invitation: data as Invitation })
  } catch (e) {
    return toProblemFromError(e)
  }
}

export async function getInvitations(
  pageNumber: number,
  pageSize: number,
  status: string | number = "Active",
): Promise<ApiResult<{ invitations: InvitationList }>> {
  try {
    const statusNum =
      typeof status === "string"
        ? status === "Active"
          ? CookbookInvitationStatus.Active
          : CookbookInvitationStatus.Active
        : status
    const { data, error, response } = await client.GET("/api/Invitations", {
      params: {
        query: {
          PageNumber: pageNumber,
          PageSize: pageSize,
          Status: statusNum as 0 | 1 | 2 | 3 | 4 | 5,
        },
      },
    })
    if (!response.ok)
      return toProblemFromResponse(response, (error ?? null) as { detail?: string } | null)
    if (!data) return { kind: "not-found" }
    return toOkResult({ invitations: data as InvitationList })
  } catch (e) {
    return toProblemFromError(e)
  }
}

export async function getInvitationCount(
  status: number = CookbookInvitationStatus.Active,
): Promise<ApiResult<{ count: number }>> {
  try {
    const { data, error, response } = await client.GET("/api/Invitations/count", {
      params: { query: { Status: status as 0 | 1 | 2 | 3 | 4 | 5 } },
    })
    if (!response.ok)
      return toProblemFromResponse(response, (error ?? null) as { detail?: string } | null)
    return toOkResult({ count: data ?? 0 })
  } catch (e) {
    return toProblemFromError(e)
  }
}

export async function createInvite(
  cookbookId: string,
  email: string,
): Promise<ApiResult<{ token: string }>> {
  try {
    const { data, error, response } = await client.POST("/api/Cookbooks/{cookbookId}/Invitations", {
      params: { path: { cookbookId } },
      body: { email },
    })
    if (!response.ok)
      return toProblemFromResponse(response, (error ?? null) as { detail?: string } | null)
    return toOkResult({ token: data !== undefined && data !== null ? String(data) : "" })
  } catch (e) {
    return toProblemFromError(e)
  }
}

export async function createInviteToken(cookbookId: string): Promise<ApiResult<{ token: string }>> {
  try {
    const { data, error, response } = await client.POST(
      "/api/Cookbooks/{cookbookId}/InvitationTokens",
      {
        params: { path: { cookbookId } },
      },
    )
    if (!response.ok)
      return toProblemFromResponse(response, (error ?? null) as { detail?: string } | null)
    const { token } = data as { token: string }
    return toOkResult({ token })
  } catch (e) {
    return toProblemFromError(e)
  }
}

export async function updateInvite(
  id: string,
  accepted: boolean,
): Promise<ApiResult<{ invitationId: string }>> {
  try {
    const newStatus = accepted
      ? CookbookInvitationStatus.Accepted
      : CookbookInvitationStatus.Rejected
    const { data, error, response } = await client.PUT("/api/Invitations/{id}", {
      params: { path: { id } },
      body: { id, newStatus },
    })
    if (!response.ok)
      return toProblemFromResponse(response, (error ?? null) as { detail?: string } | null)
    return toOkResult({ invitationId: data ?? (id as string) })
  } catch (e) {
    return toProblemFromError(e)
  }
}

export async function updateInvitationToken(
  token: string,
  accepted: boolean,
): Promise<ApiResult<{ invitationId: string }>> {
  try {
    const newStatus = accepted
      ? CookbookInvitationStatus.Accepted
      : CookbookInvitationStatus.Rejected
    const { data, error, response } = await client.PUT("/api/InvitationTokens/{token}", {
      params: { path: { token } },
      body: { token, newStatus },
    })
    if (!response.ok)
      return toProblemFromResponse(response, (error ?? null) as { detail?: string } | null)
    return toOkResult({ invitationId: data ?? "" })
  } catch (e) {
    return toProblemFromError(e)
  }
}
