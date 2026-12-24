import { type Observable, catchError, defer, map, of, startWith } from 'rxjs';

import { ApiError } from './api-error';

export type LoadState<T> =
    | { readonly kind: 'loading' | 'error' | 'not-found' }
    | { readonly kind: 'ready'; readonly data: T };

export const loadingState = { kind: 'loading' } as const;

interface LoadOptions<T> {
    readonly distinguishNotFound?: boolean;
    readonly isAvailable?: (data: T) => boolean;
}

/** One state contract for request-driven views. The caller owns refresh and cancellation. */
export function loadState<T>(
    request: () => Observable<T>,
    options: LoadOptions<T> = {},
): Observable<LoadState<T>> {
    return defer(request).pipe(
        map((data): LoadState<T> =>
            options.isAvailable?.(data) === false ? { kind: 'not-found' } : { kind: 'ready', data },
        ),
        catchError((error: unknown) =>
            of<LoadState<T>>({
                kind:
                    options.distinguishNotFound &&
                    error instanceof ApiError &&
                    error.kind === 'not-found'
                        ? 'not-found'
                        : 'error',
            }),
        ),
        startWith<LoadState<T>>(loadingState),
    );
}
