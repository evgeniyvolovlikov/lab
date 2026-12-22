import { readStoredValue, writeStoredValue } from './browser-storage';

describe('Browser storage', () => {
    const key = 'lab.storage-test';

    afterEach(() => {
        document.defaultView?.localStorage.removeItem(key);
    });

    it('reads and writes a stored value', () => {
        expect(readStoredValue(document, key)).toBeNull();
        writeStoredValue(document, key, 'value');
        expect(readStoredValue(document, key)).toBe('value');
    });

    it('handles documents without a browser window', () => {
        const detached = document.implementation.createHTMLDocument();

        expect(detached.defaultView).toBeNull();
        expect(readStoredValue(detached, key)).toBeNull();
        expect(() => writeStoredValue(detached, key, 'value')).not.toThrow();
    });
});
