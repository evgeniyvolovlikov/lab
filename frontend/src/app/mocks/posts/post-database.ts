import type { PostDetail } from '@entities/post';

import { MockPostStore } from './post-store';

const databaseName = 'lab.mock.blog';
const storeName = 'materials';
const snapshotKey = 'snapshot';

function openDatabase(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(databaseName, 1);
        request.onupgradeneeded = () => {
            request.result.createObjectStore(storeName);
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
        request.onblocked = () => reject(new Error('Mock database is blocked'));
    });
}

/** All writes read and update the latest snapshot in a single transaction, including across tabs. */
export async function withMockPosts<T>(
    mode: IDBTransactionMode,
    operation: (store: MockPostStore) => T,
): Promise<T> {
    const database = await openDatabase();
    try {
        return await new Promise<T>((resolve, reject) => {
            const transaction = database.transaction(storeName, mode);
            const objectStore = transaction.objectStore(storeName);
            let result: T;
            const request = objectStore.get(snapshotKey);
            transaction.oncomplete = () => resolve(result);
            transaction.onabort = () =>
                reject(transaction.error ?? new Error('Mock transaction aborted'));
            request.onsuccess = () => {
                try {
                    const store = new MockPostStore(request.result as PostDetail[] | undefined);
                    result = operation(store);
                    if (mode === 'readwrite') objectStore.put(store.snapshot(), snapshotKey);
                } catch (error) {
                    transaction.abort();
                    reject(error);
                }
            };
        });
    } finally {
        database.close();
    }
}
