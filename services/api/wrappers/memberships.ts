import type { MembershipList, MembershipTier } from "@/types/membership"
import { GeneralApiProblem } from "@/services/api/apiProblem"
import { apiClientInstance } from "@/services/api/client"
import {
  ApiResult,
  toOkResult,
  toProblemFromError,
  toProblemFromResponse,
} from "@/services/api/toApiResult"

const { client } = apiClientInstance

export async function getMemberships(
  cookbookId: string,
  pageNumber: number,
  pageSize: number,
): Promise<ApiResult<{ memberships: MembershipList }>> {
  try {
    const { data, error, response } = await client.GET("/api/Cookbooks/{cookbookId}/Memberships", {
      params: {
        path: { cookbookId },
        query: {
          PageNumber: pageNumber,
          PageSize: pageSize,
        },
      },
    })
    if (!response.ok)
      return toProblemFromResponse(response, (error ?? null) as { detail?: string } | null)
    if (!data) return { kind: "not-found" }
    return toOkResult({ memberships: data as MembershipList })
  } catch (e) {
    return toProblemFromError(e)
  }
}

export async function getMembership(
  cookbookId: string,
): Promise<ApiResult<{ membership: import("@/types/membership").Membership }>> {
  try {
    const { data, error, response } = await client.GET(
      "/api/Cookbooks/{cookbookId}/Memberships/me",
      {
        params: { path: { cookbookId } },
      },
    )
    if (!response.ok)
      return toProblemFromResponse(response, (error ?? null) as { detail?: string } | null)
    if (!data) return { kind: "not-found" }
    return toOkResult({ membership: data as import("@/types/membership").Membership })
  } catch (e) {
    return toProblemFromError(e)
  }
}

export async function updateMembership(
  membershipId: string,
  tier: MembershipTier,
  cookbookId: string,
): Promise<{ kind: "ok" } | GeneralApiProblem> {
  try {
    const { error, response } = await client.PUT("/api/Cookbooks/{cookbookId}/Memberships/{id}", {
      params: { path: { cookbookId, id: membershipId } },
      body: { tier },
    })
    if (!response.ok)
      return toProblemFromResponse(response, (error ?? null) as { detail?: string } | null)
    return { kind: "ok" }
  } catch (e) {
    return toProblemFromError(e)
  }
}

export async function deleteMembership(
  membershipId: string,
  cookbookId: string,
): Promise<{ kind: "ok" } | GeneralApiProblem> {
  try {
    const { error, response } = await client.DELETE(
      "/api/Cookbooks/{cookbookId}/Memberships/{id}",
      {
        params: { path: { cookbookId, id: membershipId } },
      },
    )
    if (!response.ok)
      return toProblemFromResponse(response, (error ?? null) as { detail?: string } | null)
    return { kind: "ok" }
  } catch (e) {
    return toProblemFromError(e)
  }
}
