// lib/seoUtils.ts

export const DEFAULT_SITE_DOMAIN = 'https://evergreenpharma.us';

/**
 * Returns a clean, normalized, absolute canonical URL for any page route.
 * Strips tracking query parameters (?utm_*, ?gclid=, etc.) and hashes (#).
 */
export const getCanonicalUrl = (pathname: string, customCanonicalUrl?: string | null): string => {
  if (customCanonicalUrl && customCanonicalUrl.trim()) {
    const trimmed = customCanonicalUrl.trim();
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      return trimmed;
    }
    const cleanPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
    return `${DEFAULT_SITE_DOMAIN}${cleanPath}`;
  }

  // Fallback to site domain + clean normalized pathname
  const cleanPathname = (pathname || '/').split('?')[0].split('#')[0];
  const normalizedPath = cleanPathname.startsWith('/') ? cleanPathname : `/${cleanPathname}`;
  return `${DEFAULT_SITE_DOMAIN}${normalizedPath}`;
};
