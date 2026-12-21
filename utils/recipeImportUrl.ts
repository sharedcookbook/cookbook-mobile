const VIDEO_RECIPE_HOSTS = ["tiktok.com", "instagram.com", "pinterest.com", "pin.it"]

const YOUTUBE_HOSTS = ["youtube.com", "youtube-nocookie.com", "youtu.be"]

/** TikTok, Instagram, Pinterest, and YouTube Shorts need Spoonacular's video extraction. */
export function recipeUrlUsesVideoExtraction(url: string): boolean {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return false
  }

  const host = parsed.hostname.toLowerCase().replace(/\.$/, "")
  if (isYouTubeShort(host, parsed.pathname)) return true

  return VIDEO_RECIPE_HOSTS.some((suffix) => host === suffix || host.endsWith(`.${suffix}`))
}

/** A YouTube link that is not a Short. Reject these before calling Spoonacular. */
export function recipeUrlIsLongFormYouTube(url: string): boolean {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return false
  }

  const host = parsed.hostname.toLowerCase().replace(/\.$/, "")
  if (!isYouTubeHost(host)) return false
  return !isYouTubeShort(host, parsed.pathname)
}

/** Full YouTube videos are rejected. Only /shorts/ links are videos we import. */
function isYouTubeShort(host: string, pathname: string): boolean {
  if (!isYouTubeHost(host)) return false
  const path = pathname.toLowerCase().replace(/\/+$/, "")
  return path === "/shorts" || path.startsWith("/shorts/")
}

function isYouTubeHost(host: string): boolean {
  return YOUTUBE_HOSTS.some((suffix) => host === suffix || host.endsWith(`.${suffix}`))
}

export function findRecipeLinks(input: string) {
  const seen = new Set<string>()
  const matches = [
    ...input.matchAll(
      /\b(?:https?:[/]*|[a-z][a-z0-9+.-]*:\/\/)[^\s<>"“”]+|\bhttps?:\/\/?(?=\s|$)/gi,
    ),
  ]
  const links = matches.flatMap(([token]) => {
    let url = token
    while (url.endsWith(")") && url.split(")").length > url.split("(").length) {
      url = url.slice(0, -1)
    }
    if (!/[?#]/.test(url)) url = url.replace(/[.,;!?]+$/, "")

    const web = /^https?:\/\/[^/]/i.test(url)
    let parsed: URL | undefined
    try {
      if (web) parsed = new URL(url)
    } catch {
      // Keep malformed links visible instead of falling through to Apply.
    }
    const identity = parsed?.href ?? url
    if (seen.has(identity)) return []
    seen.add(identity)
    const host = parsed?.hostname ?? ""
    const service = ["instagram", "pinterest", "tiktok"].find(
      (name) => host === name + ".com" || host.endsWith("." + name + ".com"),
    )
    const source = isYouTubeHost(host)
      ? "youtube"
      : host === "pin.it"
        ? "pinterest"
        : (service ?? "website")
    return [
      {
        url,
        identity,
        source,
        status: !/^https?:/i.test(url)
          ? ("unsupported" as const)
          : !parsed
            ? ("invalid" as const)
            : recipeUrlIsLongFormYouTube(url)
              ? ("shortsOnly" as const)
              : ("supported" as const),
      },
    ]
  })
  return {
    links,
    hasInstructions: /[\p{L}\p{N}]/u.test(
      input.replaceAll(
        /\b(?:https?:[/]*|[a-z][a-z0-9+.-]*:\/\/)[^\s<>"“”]+|\bhttps?:\/\/?(?=\s|$)/gi,
        "",
      ),
    ),
  }
}
