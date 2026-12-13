export const BRANDING_CHANGED_EVENT = 'smartinvoice:branding-changed';
export function brandingKey(userId?: string) {
  return `smartinvoice-business-branding:${userId || 'guest'}`;
}
export function readBusinessLogo(userId?: string): string | undefined {
  try {
    const raw = localStorage.getItem(brandingKey(userId));
    if (!raw) return undefined;
    const parsed = JSON.parse(raw);
    return typeof parsed.logo === 'string' ? parsed.logo : undefined;
  } catch { return undefined; }
}
export function saveBusinessLogo(logo: string, userId?: string) {
  localStorage.setItem(brandingKey(userId), JSON.stringify({ logo }));
  window.dispatchEvent(new CustomEvent(BRANDING_CHANGED_EVENT, { detail: { userId } }));
}
