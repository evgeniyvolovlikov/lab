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

        return new ApiError(classifyStatus(status), status, error);
    }
}

function classifyStatus(status: number): ApiErrorKind {
    switch (status) {
        case 0:
            return 'network';
        case 401:
            return 'unauthorized';
        case 403:
            return 'forbidden';
        case 404:
            return 'not-found';
        case 400:
        case 422:
            return 'validation';
        default:
            return status >= 500 ? 'server' : 'http';
    }
}
