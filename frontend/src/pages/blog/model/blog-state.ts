import { type Observable, catchError, map, of, startWith } from 'rxjs';

export type LoadState<T> =
    | { readonly status: 'loading' }
    | { readonly status: 'success'; readonly data: T }
    | { readonly status: 'error' };

export function loadState<T>(source: Observable<T>): Observable<LoadState<T>> {
    return source.pipe(
        map((data): LoadState<T> => ({ status: 'success', data })),
        catchError(() => of<LoadState<T>>({ status: 'error' })),
        startWith<LoadState<T>>({ status: 'loading' }),
    );
}
