/** Formats supported by the invoice renderer and saved invoice presentation. */
export function invoiceLogo(value?: string | null): string {
  if (!value || value.length > 3_000_000) return '';
  return /^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=\s]+$/i.test(value) ||
    /^\/(invoice-covers|landing|brand)\/[a-z0-9/_.-]+$/i.test(value) ? value : '';
}
