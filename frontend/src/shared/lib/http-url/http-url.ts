/** Accept explicit HTTP(S) addresses without embedded credentials. */
export function safeHttpUrl(value: string): string | null {
    if (!/^https?:\/\//i.test(value.trim()) || /[\s\\]/u.test(value.trim())) return null;
    try {
        const url = new URL(value.trim());
        return (url.protocol === 'https:' || url.protocol === 'http:') &&
            url.hostname &&
            !url.username &&
            !url.password
            ? url.href
            : null;
    } catch {
        return null;
    }
}
