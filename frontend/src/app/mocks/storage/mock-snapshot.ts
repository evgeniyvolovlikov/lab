const snapshotKey = 'snapshot';

function openDatabase(databaseName: string, storeName: string): Promise<IDBDatabase> {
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
export async function withMockSnapshot<S, T>(
    databaseName: string,
    storeName: string,
    mode: IDBTransactionMode,
    operation: (snapshot: S | undefined) => { readonly result: T; readonly snapshot: S },
): Promise<T> {
    const database = await openDatabase(databaseName, storeName);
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
                    const next = operation(request.result as S | undefined);
                    result = next.result;
                    if (mode === 'readwrite') objectStore.put(next.snapshot, snapshotKey);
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
