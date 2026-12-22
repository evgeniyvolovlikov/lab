// Browser storage can be unavailable (SSR, private browsing or browser policies).
export function readStoredValue(document: Document, key: string): string | null {
    try {
        return document.defaultView?.localStorage.getItem(key) ?? null;
    } catch {
        return null;
    }
}

export function writeStoredValue(document: Document, key: string, value: string): void {
    try {
        document.defaultView?.localStorage.setItem(key, value);
    } catch {
        // Keep in-memory preferences usable even when persistence is unavailable.
    }
}
