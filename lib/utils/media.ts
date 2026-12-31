/**
 * Utility to convert various YouTube URL formats to an embeddable URL.
 * Supports:
 * - youtube.com/watch?v=VIDEO_ID
 * - youtu.be/VIDEO_ID
 * - youtube.com/embed/VIDEO_ID (returns as-is)
 *
 * Returns null if the URL is not a recognized YouTube format or is empty.
 */
export function getYouTubeEmbedUrl(
  url: string | null | undefined,
): string | null {
  if (!url) return null;

  // If it's already an embed URL, return as-is
  if (url.includes("youtube.com/embed/")) {
    return url;
  }

  let videoId: string | null = null;

  // Match youtube.com/watch?v=VIDEO_ID
  const watchMatch = url.match(/[?&]v=([^&]+)/);
  if (watchMatch) {
    videoId = watchMatch[1];
  } else {
    // Match youtu.be/VIDEO_ID
    const shortMatch = url.match(/youtu\.be\/([^?#]+)/);
    if (shortMatch) {
      videoId = shortMatch[1];
    }
  }

  if (videoId) {
    return `https://www.youtube.com/embed/${videoId}`;
  }

  return null;
}

function getApiOrigin() {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;

  if (!apiUrl) return "";

  try {
    return new URL(apiUrl).origin;
  } catch {
    return "";
  }
}

const LOCAL_PUBLIC_PREFIXES = [
  "/avatars/",
  "/_static/",
  "/sounds/",
  "/lesson-csv-files/",
];

export function resolveMediaUrl(path?: string | null) {
  const value = path?.trim();
  if (!value) return null;

  if (value.startsWith("data:") || value.startsWith("blob:")) return value;
  if (value.startsWith("http://") || value.startsWith("https://")) return value;
  if (value.startsWith("//")) return `https:${value}`;

  const apiOrigin = getApiOrigin();

  if (value.startsWith("/")) {
    const isLocalStatic = LOCAL_PUBLIC_PREFIXES.some((prefix) =>
      value.startsWith(prefix),
    );
    if (isLocalStatic || !apiOrigin) {
      return value;
    }
    return `${apiOrigin}${value}`;
  }

  const normalizedPath = value.replace(/^\.\//, "");
  const cleanPath = normalizedPath.replace(/^\/+/, "");
  return apiOrigin ? `${apiOrigin}/${cleanPath}` : `/${cleanPath}`;
}

export function getMediaSrc(
  item?: {
    image_path?: string | null;
    image_url?: string | null;
    image?: string | null;
    diagram_path?: string | null;
  } | null,
): string | null {
  if (!item) return null;
  return resolveMediaUrl(
    item.image_path ?? item.image_url ?? item.image ?? item.diagram_path,
  );
}
