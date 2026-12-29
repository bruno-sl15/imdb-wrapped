import { toBlob } from 'html-to-image';
import { t } from './i18n';

export function publicSite(): URL {
    const link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    return new URL(link?.href ?? window.location.href);
}

function normalizedPathname(site: URL): string {
    return site.pathname.replace(/\/+$/, '');
}

export function publicSiteUrl(site: URL = publicSite()): string {
    return `${site.origin}${normalizedPathname(site)}`;
}

export function publicSiteLabel(site: URL = publicSite()): string {
    return `${site.host}${normalizedPathname(site)}`;
}

export async function captureSlide(node: HTMLElement): Promise<Blob> {
    const blob = await toBlob(node, {
        pixelRatio: 1080 / node.offsetWidth,
        cacheBust: false,
        style: { transform: 'scale(1)', transformOrigin: 'top left' },
        filter: (domNode) => !domNode.classList?.contains('share-ignore'),
    });

    if (!blob) {
        throw new Error('Failed to capture slide image');
    }

    return blob;
}

export function downloadSlide(blob: Blob, fileName: string): void {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function isAbortError(error: unknown): boolean {
    return (
        typeof error === 'object' &&
        error !== null &&
        'name' in error &&
        error.name === 'AbortError'
    );
}

export async function shareSlide(
    blob: Blob,
    fileName: string,
    year: number,
): Promise<'shared' | 'downloaded' | 'cancelled'> {
    if (typeof navigator.share !== 'function') {
        downloadSlide(blob, fileName);
        return 'downloaded';
    }

    try {
        const file = new File([blob], fileName, {
            type: blob.type || 'image/png',
        });
        const shareData: ShareData = {
            files: [file],
            title: year > 0 ? `IMDb Wrapped ${year}` : 'IMDb Wrapped',
            text: t.shareText(year, publicSiteUrl()),
        };

        if (navigator.canShare?.(shareData) === false) {
            downloadSlide(blob, fileName);
            return 'downloaded';
        }

        await navigator.share(shareData);
        return 'shared';
    } catch (error) {
        if (isAbortError(error)) {
            return 'cancelled';
        }

        downloadSlide(blob, fileName);
        return 'downloaded';
    }
}
