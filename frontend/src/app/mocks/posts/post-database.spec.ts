import type { PostDetail } from '@entities/post';

import { withMockPosts } from './post-database';

describe('Mock IndexedDB adapter', () => {
    afterEach(() => vi.unstubAllGlobals());

    function simulate(
        options: { openError?: boolean; blocked?: boolean; abortWrite?: boolean } = {},
    ): void {
        let snapshot: PostDetail[] | undefined;
        const open = vi.fn(() => {
            const request = {} as IDBOpenDBRequest;
            const db = {
                createObjectStore: vi.fn(),
                close: vi.fn(),
                transaction: vi.fn(() => {
                    const transaction = {} as IDBTransaction;
                    const store = {
                        get: vi.fn(() => {
                            const read = { result: snapshot } as IDBRequest;
                            queueMicrotask(() => {
                                read.onsuccess?.call(read, new Event('success'));
                                if (!options.abortWrite)
                                    transaction.oncomplete?.call(
                                        transaction,
                                        new Event('complete'),
                                    );
                            });
                            return read;
                        }),
                        put: vi.fn((value: PostDetail[]) => {
                            if (options.abortWrite)
                                transaction.onabort?.call(transaction, new Event('abort'));
                            else snapshot = value;
                        }),
                    };
                    Object.assign(transaction, {
                        objectStore: () => store,
                        abort: () => transaction.onabort?.call(transaction, new Event('abort')),
                    });
                    return transaction;
                }),
            };
            Object.assign(request, { result: db, error: new Error('Unavailable') });
            queueMicrotask(() => {
                if (options.openError) request.onerror?.call(request, new Event('error'));
                else if (options.blocked)
                    request.onblocked?.call(request, new Event('blocked') as IDBVersionChangeEvent);
                else {
                    request.onupgradeneeded?.call(
                        request,
                        new Event('upgradeneeded') as IDBVersionChangeEvent,
                    );
                    request.onsuccess?.call(request, new Event('success'));
                }
            });
            return request;
        });
        vi.stubGlobal('indexedDB', { open });
    }

    it('reads seed records and persists mutations including deletion', async () => {
        simulate();
        expect(await withMockPosts('readonly', (store) => store.list().length)).toBe(12);
        await withMockPosts('readwrite', (store) => store.delete('2'));
        expect(await withMockPosts('readonly', (store) => store.detail('2'))).toBeUndefined();
        expect(await withMockPosts('readonly', (store) => store.list().length)).toBe(11);
    });

    it('persists pin and unpin across separate snapshot transactions', async () => {
        simulate();
        const pinned = await withMockPosts('readwrite', (store) => store.setPinned('2', true));
        expect(pinned?.pinnedAt).toBeTruthy();
        expect(await withMockPosts('readonly', (store) => store.detail('2'))).toEqual(pinned);
        await withMockPosts('readwrite', (store) => store.setPinned('2', false));
        expect(await withMockPosts('readonly', (store) => store.detail('2')?.pinnedAt)).toBeNull();
    });

    it('rejects blocked open, open failures, and aborted transactions', async () => {
        simulate({ openError: true });
        await expect(withMockPosts('readonly', (store) => store.list())).rejects.toThrow(
            'Unavailable',
        );
        simulate({ blocked: true });
        await expect(withMockPosts('readonly', (store) => store.list())).rejects.toThrow('blocked');
        simulate({ abortWrite: true });
        await expect(withMockPosts('readwrite', (store) => store.delete('2'))).rejects.toThrow(
            'aborted',
        );
        simulate();
        await expect(
            withMockPosts('readwrite', () => {
                throw new Error('Invalid operation');
            }),
        ).rejects.toThrow();
    });
});
