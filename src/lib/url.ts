const SAFE_PROTOCOLS = new Set(['http:', 'https:']);

/**
 * Validates that an image URL is either a relative path starting with "/"
 * (excluding protocol-relative "//") or an explicit http/https URL.
 * Blocks javascript:, data:, vbscript:, and malformed schemes.
 */
export function isSafeImageUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;

  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//') && !trimmed.includes('\\');
  }

  try {
    const parsed = new URL(trimmed);
    return SAFE_PROTOCOLS.has(parsed.protocol);
  } catch {
    return false;
  }
}

export function sanitizeImageUrl(raw: string, fallback: string): string {
  return isSafeImageUrl(raw) ? raw.trim() : fallback;
}
