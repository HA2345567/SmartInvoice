'use client';

import { invoicePageSlices } from './invoice-pagination';

const PAPER_WIDTH = 760;
const MIN_FIT_SCALE = 0.78;
const MAX_CANVAS_PIXELS = 16_000_000;
const EXPORT_TIMEOUT_MS = 30_000;

const WHITELISTED_STYLES = [
  'font-family',
  'font-size',
  'font-weight',
  'font-style',
  'color',
  'text-align',
  'line-height',
  'letter-spacing',
  'padding-top',
  'padding-right',
  'padding-bottom',
  'padding-left',
  'border-top-width',
  'border-top-style',
  'border-top-color',
  'border-right-width',
  'border-right-style',
  'border-right-color',
  'border-bottom-width',
  'border-bottom-style',
  'border-bottom-color',
  'border-left-width',
  'border-left-style',
  'border-left-color',
  'border-radius',
  'background-color',
  'position',
  'top',
  'right',
  'bottom',
  'left',
  'width',
  'margin-top',
  'margin-right',
  'margin-bottom',
  'margin-left',
];

function copyPresentation(source: HTMLElement, target: HTMLElement, view: Window) {
  const style = view.getComputedStyle(source);
  for (const property of WHITELISTED_STYLES) {
    const value = style.getPropertyValue(property);
    if (value) target.style.setProperty(property, value);
  }
  target.style.setProperty('box-shadow', 'none', 'important');
  target.style.setProperty('outline', 'none', 'important');
  target.style.setProperty('overflow', 'visible', 'important');
}

/** Normalize any CSS color (including transparent, rgba, oklch, lab) to [r, g, b]. */
export function normalizeCssColor(cssColor: string): [number, number, number] {
  if (typeof document === 'undefined') return [255, 255, 255];
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext('2d');
  if (!ctx) return [255, 255, 255];
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 1, 1);
  try {
    ctx.fillStyle = '#ffffff';
    ctx.fillStyle = cssColor;
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillRect(0, 0, 1, 1);
    const data = ctx.getImageData(0, 0, 1, 1).data;
    if (data[3] === 0) return [255, 255, 255];
    return [data[0], data[1], data[2]];
  } catch {
    return [255, 255, 255];
  }
}

function syncLiveFormValues(sourceRoot: HTMLElement, cloneRoot: HTMLElement) {
  const srcInputs = sourceRoot.querySelectorAll<HTMLInputElement>('input');
  const dstInputs = cloneRoot.querySelectorAll<HTMLInputElement>('input');
  srcInputs.forEach((src, i) => {
    const dst = dstInputs[i];
    if (!dst) return;
    dst.value = src.value;
    dst.checked = src.checked;
  });

  const srcAreas = sourceRoot.querySelectorAll<HTMLTextAreaElement>('textarea');
  const dstAreas = cloneRoot.querySelectorAll<HTMLTextAreaElement>('textarea');
  srcAreas.forEach((src, i) => {
    const dst = dstAreas[i];
    if (!dst) return;
    dst.value = src.value;
    dst.textContent = src.value;
  });

  const srcSelects = sourceRoot.querySelectorAll<HTMLSelectElement>('select');
  const dstSelects = cloneRoot.querySelectorAll<HTMLSelectElement>('select');
  srcSelects.forEach((src, i) => {
    const dst = dstSelects[i];
    if (!dst) return;
    dst.selectedIndex = src.selectedIndex;
  });
}

function isSvgSource(src: string): boolean {
  return /\.svg(?:\?|$)/i.test(src) || /^data:image\/svg\+xml/i.test(src);
}

/** Prepare only the cloned paper. Live form values, saved data and the editor stay untouched. */
export function prepareInvoicePaperForExport(paper: HTMLElement) {
  const doc = paper.ownerDocument;
  const view = doc.defaultView;
  if (!view) throw new Error('Invoice preview window is unavailable');
  paper.style.width = `${PAPER_WIDTH}px`;
  paper.style.maxWidth = 'none';
  paper.style.minHeight = '0';
  paper.style.margin = '0';
  paper.style.boxShadow = 'none';
  const innerDesigned = paper.querySelector<HTMLElement>('.designed-invoice, .classic-invoice-frame');
  if (innerDesigned) innerDesigned.style.minHeight = '0';
  if (paper.dataset.template === 'classic') {
    paper.style.padding = '10px';
  }
  const runeyContent = paper.querySelector<HTMLElement>('.invoice-paper-content');
  if (runeyContent) {
    runeyContent.style.paddingLeft = '18px';
    runeyContent.style.paddingRight = '18px';
  }
  paper.querySelectorAll<HTMLElement>('*').forEach((element) => {
    element.scrollLeft = 0;
    element.scrollTop = 0;
  });
  paper
    .querySelectorAll('[data-invoice-ui],[data-pdf-hide],.design-upload-error,datalist,input[type=file]')
    .forEach((element) => element.remove());

  paper.querySelectorAll<HTMLButtonElement>('button').forEach((button) => {
    if (
      button.classList.contains('invoice-payment-trigger') ||
      button.getAttribute('aria-label') === 'Payment method' ||
      (button.classList.contains('invoice-business-logo') && button.querySelector('img,.invoice-business-initial'))
    ) {
      const display = doc.createElement('div');
      display.className = button.className;
      copyPresentation(button, display, view);
      const btnStyle = view.getComputedStyle(button);
      for (const prop of ['display', 'align-items', 'justify-content', 'gap']) {
        const val = btnStyle.getPropertyValue(prop);
        if (val) display.style.setProperty(prop, val);
      }
      display.innerHTML = button.innerHTML;
      display.querySelectorAll('.lucide-chevron-down,.lucide-pencil').forEach((element) => element.remove());
      if (button.classList.contains('invoice-payment-trigger') || button.getAttribute('aria-label') === 'Payment method') {
        display.style.display = 'inline-flex';
        display.style.alignItems = 'center';
        display.style.gap = '7px';
        display.style.minHeight = '0';
        display.style.padding = '2px 0';
        display.style.lineHeight = '18px';
        const mark = display.querySelector<HTMLElement>('.invoice-payment-mark');
        if (mark) {
          mark.style.display = 'inline-flex';
          mark.style.alignItems = 'center';
          mark.style.justifyContent = 'center';
          mark.style.width = '18px';
          mark.style.height = '18px';
          mark.style.lineHeight = '1';
          mark.style.flexShrink = '0';
          mark.style.position = 'relative';
          mark.style.top = '2.5px';
          const svg = mark.querySelector<SVGElement>('svg');
          if (svg) {
            svg.style.display = 'block';
            svg.style.margin = '0';
          }
        }
        display.querySelectorAll<HTMLElement>(':scope > span:not(.invoice-payment-mark)').forEach((label) => {
          label.style.display = 'inline-block';
          label.style.lineHeight = '18px';
          label.style.verticalAlign = 'middle';
          label.style.margin = '0';
        });
      }
      button.replaceWith(display);
    } else {
      button.remove();
    }
  });

  paper.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>('input,textarea,select').forEach((control) => {
    if (control.tagName === 'INPUT' && control.type === 'date' && control.closest('.invoice-date-value')) {
      control.remove();
      return;
    }
    let value = control.value;
    if (control.tagName === 'SELECT') {
      value = (control as HTMLSelectElement).selectedOptions[0]?.textContent || value;
    }
    if (control.tagName === 'INPUT' && control.type === 'date' && value) {
      const date = new Date(`${value}T12:00:00`);
      if (!Number.isNaN(date.getTime())) {
        value = date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
      }
    }
    if (!value.trim()) {
      control.remove();
      return;
    }
    const display = doc.createElement('div');
    display.className = control.className;
    copyPresentation(control, display, view);
    display.textContent = value;
    display.style.setProperty('white-space', 'pre-wrap', 'important');
    display.style.setProperty('overflow-wrap', 'anywhere', 'important');
    display.style.setProperty('height', 'auto', 'important');
    display.style.setProperty('min-height', '0', 'important');
    display.style.setProperty('max-height', 'none', 'important');
    display.style.setProperty('resize', 'none', 'important');
    display.style.setProperty('background', 'transparent', 'important');
    display.style.setProperty('text-indent', '0', 'important');
    if (paper.dataset.template === 'midnight' && control.closest('.invoice-party-column')) {
      display.style.setProperty('padding', '0', 'important');
      display.style.setProperty('border', '0', 'important');
      display.style.setProperty('margin', '0', 'important');
      display.style.setProperty('line-height', '18px', 'important');
      display.style.setProperty('font-size', '12px', 'important');
    }
    if (control.type === 'number') {
      display.style.setProperty('white-space', 'nowrap', 'important');
      const aria = control.getAttribute('aria-label') || '';
      if (/\b(?:price|rate)\b/i.test(aria) && value.trim()) {
        const numeric = Number(value);
        if (Number.isFinite(numeric)) {
          const currency = paper.dataset.currency || 'USD';
          const locale = currency === 'INR' ? 'en-IN' : 'en-US';
          try {
            display.textContent = new Intl.NumberFormat(locale, {
              style: 'currency',
              currency,
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            }).format(numeric);
          } catch {
            display.textContent = value;
          }
        }
      }
    }
    if (control.getAttribute('aria-label') === 'Document title') {
      display.textContent = value.toUpperCase();
    }
    control.replaceWith(display);
  });

  // Hide empty footer/party sections that have no rendered content left
  paper.querySelectorAll<HTMLElement>('.design-document-footer > section').forEach((section) => {
    const bodyText = Array.from(section.children)
      .filter((child) => !child.classList.contains('design-label'))
      .map((child) => child.textContent?.trim() || '')
      .join('');
    if (!bodyText) section.remove();
  });

  paper.querySelectorAll<HTMLElement>('.classic-items-scroll,.design-item-scroll').forEach((element) => {
    element.style.overflow = 'visible';
  });
  paper.querySelectorAll<HTMLElement>('.truncate').forEach((element) => {
    element.style.setProperty('overflow', 'visible', 'important');
    element.style.setProperty('text-overflow', 'clip', 'important');
  });

  paper.querySelectorAll<HTMLElement>('.invoice-total-row').forEach((row) => {
    const label = row.firstElementChild as HTMLElement | null;
    const amount = row.lastElementChild as HTMLElement | null;
    if (!label || !amount || label === amount) return;
    const available =
      row.clientWidth - label.getBoundingClientRect().width - (parseFloat(view.getComputedStyle(row).columnGap) || 12);
    const measured = amount.getBoundingClientRect().width;
    if (available > 0 && measured > available) {
      amount.style.fontSize = `${(parseFloat(view.getComputedStyle(amount).fontSize) * available) / measured}px`;
      amount.style.minWidth = '0';
    }
  });
  return paper;
}

export type PdfExportOptions = {
  paperSize?: 'a4' | 'letter';
  signal?: AbortSignal;
};

function defaultPaperSize(): 'a4' | 'letter' {
  if (typeof navigator !== 'undefined' && /^en-US$/i.test(navigator.language || '')) return 'letter';
  return 'a4';
}

export async function createSelectedInvoicePdf(paper: HTMLElement, options: PdfExportOptions = {}): Promise<Blob> {
  if (options.signal?.aborted) throw new DOMException('PDF generation cancelled', 'AbortError');
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas'), import('jspdf')]);
  await document.fonts.ready;

  const host = document.createElement('div');
  if (paper.closest('.dashboard-dark')) {
    host.className = 'dashboard-dark';
  }
  host.dataset.invoiceExportHost = 'true';
  host.style.cssText = 'position:absolute;left:-20000px;top:0;width:760px;pointer-events:none;';
  const copy = paper.cloneNode(true) as HTMLElement;
  syncLiveFormValues(paper, copy);

  copy.dataset.invoiceExportPaper = 'true';
  copy.style.width = `${PAPER_WIDTH}px`;
  copy.style.maxWidth = 'none';
  host.append(copy);
  document.body.append(host);

  const originalImages = Array.from(paper.querySelectorAll('img'));
  const copiedImages = Array.from(copy.querySelectorAll('img'));
  for (let index = 0; index < copiedImages.length; index++) {
    const img = copiedImages[index];
    const orig = originalImages[index];
    img.loading = 'eager';
    img.decoding = 'sync';
    const src = orig?.currentSrc || img.src || '';
    if (/^https?:\/\//i.test(src) && !src.startsWith(window.location.origin)) {
      img.crossOrigin = 'anonymous';
    }
    try {
      await img.decode();
    } catch {
      host.remove();
      throw new Error('An invoice image could not be loaded. Re-upload the logo or cover and try again.');
    }
    const natW = orig?.naturalWidth || img.naturalWidth || 0;
    const natH = orig?.naturalHeight || img.naturalHeight || 0;
    const boxW = img.clientWidth || orig?.clientWidth || natW;
    const boxH = img.clientHeight || orig?.clientHeight || natH;
    const svg = isSvgSource(src);
    const objectFit = window.getComputedStyle(img).objectFit;
    const needsCoverCrop = objectFit === 'cover' || Boolean(img.closest('.design-cover'));
    const needsContainPad = !svg && objectFit === 'contain' && natW > 0 && natH > 0 && boxW > 0 && boxH > 0 && Math.abs(natW / natH - boxW / boxH) > 0.02;

    if ((svg || needsCoverCrop || needsContainPad) && natW > 0 && natH > 0 && boxW > 0 && boxH > 0) {
      const targetScale = 3;
      const raster = document.createElement('canvas');
      raster.width = Math.max(1, Math.round(boxW * targetScale));
      raster.height = Math.max(1, Math.round(boxH * targetScale));
      const context = raster.getContext('2d');
      if (!context) {
        host.remove();
        throw new Error('Invoice image conversion is unavailable');
      }
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = 'high';
      try {
        let source: CanvasImageSource = img;
        let sourceWidth = natW;
        let sourceHeight = natH;
        if (svg && needsCoverCrop) {
          // Chromium can draw an SVG black when the source-rectangle overload
          // uses its default intrinsic dimensions. Rasterize the whole vector
          // first, then crop that bitmap using ordinary pixel coordinates.
          const vectorRaster = document.createElement('canvas');
          const vectorScale = Math.max(boxW / natW, boxH / natH) * targetScale;
          vectorRaster.width = Math.max(1, Math.round(natW * vectorScale));
          vectorRaster.height = Math.max(1, Math.round(natH * vectorScale));
          const vectorContext = vectorRaster.getContext('2d');
          if (!vectorContext) throw new Error('Invoice cover conversion is unavailable');
          vectorContext.drawImage(img, 0, 0, vectorRaster.width, vectorRaster.height);
          source = vectorRaster;
          sourceWidth = vectorRaster.width;
          sourceHeight = vectorRaster.height;
        }
        if (needsCoverCrop) {
          const boxAspect = boxW / boxH;
          const natAspect = sourceWidth / sourceHeight;
          let sx = 0;
          let sy = 0;
          let sw = sourceWidth;
          let sh = sourceHeight;
          if (natAspect > boxAspect) {
            sw = sourceHeight * boxAspect;
            sx = (sourceWidth - sw) / 2;
          } else if (natAspect < boxAspect) {
            sh = sourceWidth / boxAspect;
            sy = (sourceHeight - sh) / 2;
          }
          context.drawImage(source, sx, sy, sw, sh, 0, 0, raster.width, raster.height);
        } else if (needsContainPad) {
          const scale = Math.min(raster.width / natW, raster.height / natH);
          const dw = natW * scale;
          const dh = natH * scale;
          const dx = (raster.width - dw) / 2;
          const dy = (raster.height - dh) / 2;
          context.drawImage(img, dx, dy, dw, dh);
        } else {
          context.drawImage(img, 0, 0, raster.width, raster.height);
        }
        img.removeAttribute('srcset');
        img.src = raster.toDataURL('image/png');
        await img.decode();
      } catch {
        // Cross-origin tainted canvas fallback: keep original src if export is blocked
      }
    }
  }
  copy.querySelectorAll<HTMLElement>('*').forEach((element) => {
    element.scrollLeft = 0;
    element.scrollTop = 0;
  });

  const estHeight = Math.max(copy.scrollHeight, 1000);
  const maxSafeScale = Math.sqrt(MAX_CANVAS_PIXELS / (PAPER_WIDTH * estHeight));
  const captureScale = Math.min(2, Math.max(1, Math.floor(maxSafeScale * 100) / 100));
  if (PAPER_WIDTH * estHeight > MAX_CANVAS_PIXELS) {
    host.remove();
    throw new Error('Invoice is too tall to render in a single browser canvas. Reduce line items or use server PDF.');
  }

  let blocks: Array<{ top: number; bottom: number }> = [];
  let bgRgb: [number, number, number] = [255, 255, 255];
  const hasRasterCover = Boolean(copy.querySelector('.design-cover img'));

  try {
    const capturePromise = html2canvas(copy, {
      scale: captureScale,
      useCORS: true,
      allowTaint: false,
      backgroundColor: null,
      logging: false,
      windowWidth: 1280,
      windowHeight: 1000,
      scrollX: 0,
      scrollY: 0,
      onclone: async (clonedDocument) => {
        await clonedDocument.fonts.ready;
        const clonedPaper = clonedDocument.querySelector<HTMLElement>('[data-invoice-export-paper]');
        if (!clonedPaper) throw new Error('Selected invoice paper was not found');
        const clonedHost = clonedPaper.parentElement!;
        clonedHost.style.left = '0';
        clonedHost.style.zIndex = '2147483647';
        prepareInvoicePaperForExport(clonedPaper);
        const rect = clonedPaper.getBoundingClientRect();
        const view = clonedDocument.defaultView!;
        bgRgb = normalizeCssColor(view.getComputedStyle(clonedPaper).backgroundColor || '#ffffff');
        blocks = Array.from(
          clonedPaper.querySelectorAll<HTMLElement>(
            'tr,.design-totals,.classic-invoice-totals,.invoice-signature-section,.design-signature,.design-heading,.company-invoice-summary,.editorial-recipient > *,.editorial-info > *,.invoice-parties > section,.design-parties > section,.classic-invoice-parties > section,.design-document-footer > section,.classic-invoice-notes,.invoice-paper-content > section,.invoice-paper-content .group.grid'
          )
        ).map((element) => {
          const block = element.getBoundingClientRect();
          return { top: Math.max(0, block.top - rect.top), bottom: block.bottom - rect.top };
        });
      },
    });

    const canvas = await Promise.race([
      capturePromise,
      new Promise<never>((_, reject) =>
        window.setTimeout(() => reject(new Error('PDF generation timed out. Please try again.')), EXPORT_TIMEOUT_MS)
      ),
    ]);

    if (options.signal?.aborted) throw new DOMException('PDF generation cancelled', 'AbortError');
    if (!canvas.width || !canvas.height) throw new Error('Invoice capture was empty');

    const format = options.paperSize || defaultPaperSize();
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format, compress: true });
    const width = pdf.internal.pageSize.getWidth();
    const height = pdf.internal.pageSize.getHeight();
    const cssHeight = canvas.height / (canvas.width / PAPER_WIDTH);
    const pageHeight = (PAPER_WIDTH * height) / width;
    const requiredScale = Math.min(1, pageHeight / cssHeight);
    const fitScale = requiredScale >= MIN_FIT_SCALE ? requiredScale : 1;
    const pages = invoicePageSlices(cssHeight, pageHeight / fitScale, blocks);
    const scale = canvas.width / PAPER_WIDTH;
    const [r, g, b] = bgRgb;

    for (let index = 0; index < pages.length; index++) {
      const page = pages[index];
      if (index) pdf.addPage();
      const topPx = Math.round(page.top * scale);
      const bottomPx = Math.min(canvas.height, Math.round((page.top + page.height) * scale));
      const segHeight = Math.max(1, bottomPx - topPx);

      const segment = document.createElement('canvas');
      segment.width = canvas.width;
      segment.height = segHeight;
      const context = segment.getContext('2d');
      if (!context) throw new Error('PDF drawing context is unavailable');
      context.fillStyle = `rgb(${r},${g},${b})`;
      context.fillRect(0, 0, segment.width, segment.height);
      context.drawImage(canvas, 0, topPx, canvas.width, segHeight, 0, 0, segment.width, segHeight);

      pdf.setFillColor(r, g, b);
      pdf.rect(0, 0, width, height, 'F');
      const imageWidth = width * fitScale;
      const dataUrl = segment.toDataURL('image/png');
      pdf.addImage(dataUrl, 'PNG', (width - imageWidth) / 2, 0, imageWidth, (segHeight / canvas.width) * imageWidth, undefined, 'FAST');

      if (pages.length > 1) {
        pdf.setFontSize(8);
        pdf.setTextColor(r < 128 ? 180 : 110);
        pdf.text(`Page ${index + 1} of ${pages.length}`, width / 2, height - 6, { align: 'center' });
      }
      segment.width = 0;
      segment.height = 0;
    }
    canvas.width = 0;
    canvas.height = 0;
    return pdf.output('blob');
  } finally {
    host.remove();
  }
}

export function sanitizePdfFilename(filename: string): string {
  const cleaned = String(filename || 'invoice.pdf')
    .replace(/[\\/:*?"<>|\r\n]+/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return cleaned.toLowerCase().endsWith('.pdf') ? cleaned : `${cleaned || 'invoice'}.pdf`;
}

export async function downloadInvoicePdf(blob: Blob, filename: string) {
  const safeName = sanitizePdfFilename(filename);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = safeName;

  if (typeof link.download === 'string') {
    document.body.append(link);
    link.click();
    link.remove();
    void import('./product-tracking').then(({trackProductEvent})=>trackProductEvent('pdf_download','editor')).catch(()=>{});
  } else if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      const file = new File([blob], safeName, { type: 'application/pdf' });
      await navigator.share({ files: [file], title: safeName });
    } catch {
      window.open(url, '_blank', 'noopener');
    }
  } else {
    window.open(url, '_blank', 'noopener');
  }
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
