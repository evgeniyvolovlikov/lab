import { HttpErrorResponse } from '@angular/common/http';

export type ApiErrorKind =
    'network' | 'unauthorized' | 'forbidden' | 'not-found' | 'validation' | 'server' | 'http';

export class ApiError extends Error {
    constructor(
        readonly kind: ApiErrorKind,
        readonly status: number,
        cause: HttpErrorResponse,
    ) {
        super('API request failed: ' + kind, { cause });
        this.name = 'ApiError';
    }

    static fromResponse(error: HttpErrorResponse): ApiError {
        const status = error.status;
        const kind: ApiErrorKind =
            status === 0
                ? 'network'
                : status === 401
                  ? 'unauthorized'
                  : status === 403
                    ? 'forbidden'
                    : status === 404
                      ? 'not-found'
                      : status === 400 || status === 422
                        ? 'validation'
                        : status >= 500
                          ? 'server'
                          : 'http';

        return new ApiError(kind, status, error);
    }
}
