import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';

async function waitForImages(container: HTMLElement): Promise<void> {
  const imgs = Array.from(container.querySelectorAll('img'));
  await Promise.all(
    imgs.map((img) => {
      if (img.complete && img.naturalWidth > 0) return Promise.resolve();
      return new Promise<void>((resolve) => {
        const done = () => resolve();
        img.addEventListener('load', done, { once: true });
        img.addEventListener('error', done, { once: true });
        window.setTimeout(done, 4000);
      });
    })
  );
}

/**
 * Converts same-origin image src URLs inside a rendered sheet to data URLs
 * so SVG foreignObject rendering inside html-to-image reliably embeds logos & portraits.
 */
async function inlineLocalImages(container: HTMLElement): Promise<() => void> {
  const imgs = Array.from(container.querySelectorAll('img'));
  const restoreFns: (() => void)[] = [];

  await Promise.all(
    imgs.map(async (img) => {
      const originalSrc = img.getAttribute('src') || '';
      if (!originalSrc || originalSrc.startsWith('data:')) return;
      try {
        const resolved = new URL(originalSrc, window.location.href);
        if (resolved.origin !== window.location.origin) return;
        const res = await fetch(resolved.href);
        if (!res.ok) return;
        const blob = await res.blob();
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () =>
            typeof reader.result === 'string'
              ? resolve(reader.result)
              : reject(new Error('Failed to read image'));
          reader.onerror = () => reject(new Error('Image read error'));
          reader.readAsDataURL(blob);
        });
        img.setAttribute('src', dataUrl);
        restoreFns.push(() => img.setAttribute('src', originalSrc));
      } catch {
        // Keep original src as fallback
      }
    })
  );

  return () => {
    for (const restore of restoreFns) restore();
  };
}

export interface GeneratedPdfResult {
  pdf: jsPDF;
  blob: Blob;
  file: File;
  safeFileName: string;
}

/**
 * Renders an A4 HTML element (with full Bengali & Arabic RTL shaping via browser engine)
 * into a jsPDF instance, Blob, and File ready for either direct download or native
 * Web Share API attachment (e.g., Share PDF via WhatsApp).
 */
export async function generateSheetPdfFile(
  element: HTMLElement,
  fileName: string
): Promise<GeneratedPdfResult> {
  if ('fonts' in document) {
    await document.fonts.ready;
  }

  await waitForImages(element);
  const restoreImages = await inlineLocalImages(element);

  try {
    // Allow paint frame for fonts & inlined images
    await new Promise<void>((resolve) =>
      window.requestAnimationFrame(() => window.requestAnimationFrame(() => resolve()))
    );

    const baseOptions = {
      pixelRatio: 2,
      backgroundColor: '#ffffff',
      cacheBust: false,
      width: element.offsetWidth,
      height: element.scrollHeight,
      style: {
        transform: 'none',
        position: 'static',
        left: '0',
        top: '0',
        margin: '0',
        opacity: '1',
        visibility: 'visible',
      },
    };

    let dataUrl: string;
    try {
      dataUrl = await toPng(element, {
        ...baseOptions,
        skipFonts: false,
      });
    } catch {
      // Retry without font stylesheet inlining if browser restricts cross-origin cssRules
      dataUrl = await toPng(element, {
        ...baseOptions,
        skipFonts: true,
      });
    }

    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Failed to decode rendered CV image'));
      img.src = dataUrl;
    });

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();

    const imgAspect = img.height / img.width;
    let renderWidth = pageWidth;
    let renderHeight = pageWidth * imgAspect;

    // Fit cleanly onto a single A4 page if slightly taller
    if (renderHeight > pageHeight) {
      const scale = pageHeight / renderHeight;
      renderHeight = pageHeight;
      renderWidth = pageWidth * scale;
    }

    const offsetX = (pageWidth - renderWidth) / 2;
    pdf.addImage(dataUrl, 'PNG', offsetX, 0, renderWidth, renderHeight, undefined, 'FAST');

    const rawName = fileName.replace(/[^a-zA-Z0-9._-]/g, '-');
    const safeFileName = rawName.endsWith('.pdf') ? rawName : `${rawName}.pdf`;
    const blob = pdf.output('blob');
    const file = new File([blob], safeFileName, { type: 'application/pdf' });

    return { pdf, blob, file, safeFileName };
  } finally {
    restoreImages();
  }
}

/**
 * Generates and triggers direct download of a crisp A4 PDF file.
 * Works reliably inside sandboxed iframes where window.print() is blocked.
 */
export async function exportSheetToPdf(
  element: HTMLElement,
  fileName: string
): Promise<void> {
  const { pdf, safeFileName } = await generateSheetPdfFile(element, fileName);
  pdf.save(safeFileName);
}

/**
 * Checks whether the current browser/environment supports native file sharing via Web Share API.
 */
export function canNativeSharePdf(file: File): boolean {
  if (typeof navigator === 'undefined') return false;
  if (typeof navigator.share !== 'function' || typeof navigator.canShare !== 'function') {
    return false;
  }
  try {
    return navigator.canShare({ files: [file] });
  } catch {
    return false;
  }
}
