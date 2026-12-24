import { HttpErrorResponse } from '@angular/common/http';

import { type Observable, Subject, firstValueFrom, of, throwError, toArray } from 'rxjs';

import { ApiError } from './api-error';
import { loadState, loadingState } from './load-state';

describe('loadState', () => {
    it('emits loading then data and supports refresh cancellation', () => {
        const response = new Subject<number>();
        const states: unknown[] = [];
        const request = loadState(() => response).subscribe((state) => states.push(state));
        response.next(42);
        request.unsubscribe();
        response.next(43);
        expect(states).toEqual([loadingState, { kind: 'ready', data: 42 }]);
        expect(response.observed).toBe(false);
    });

    it('only treats a 404 as not-found when requested', async () => {
        const response = (): Observable<never> =>
            throwError(() => ApiError.fromResponse(new HttpErrorResponse({ status: 404 })));
        await expect(firstValueFrom(loadState(response).pipe(toArray()))).resolves.toEqual([
            loadingState,
            { kind: 'error' },
        ]);
        await expect(
            firstValueFrom(loadState(response, { distinguishNotFound: true }).pipe(toArray())),
        ).resolves.toEqual([loadingState, { kind: 'not-found' }]);
    });

    it('maps unavailable domain records and catches synchronous errors', async () => {
        await expect(
            firstValueFrom(loadState(() => of(1), { isAvailable: () => false }).pipe(toArray())),
        ).resolves.toEqual([loadingState, { kind: 'not-found' }]);
        await expect(
            firstValueFrom(
                loadState(() => {
                    throw new Error('failed');
                }).pipe(toArray()),
            ),
        ).resolves.toEqual([loadingState, { kind: 'error' }]);
    });
});
