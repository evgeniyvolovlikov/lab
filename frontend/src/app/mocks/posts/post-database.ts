import type { PostDetail } from '@entities/post';

import { withMockSnapshot } from '../storage/mock-snapshot';
import { MockPostStore, type PostStoreSnapshot } from './post-store';

export function withMockPosts<T>(
    mode: IDBTransactionMode,
    operation: (store: MockPostStore) => T,
): Promise<T> {
    return withMockSnapshot<PostDetail[] | PostStoreSnapshot, T>(
        'lab.mock.blog',
        'materials',
        mode,
        (initial) => {
            const store = new MockPostStore(initial);
            const result = operation(store);
            return { result, snapshot: store.storedSnapshot() };
        },
    );
}
