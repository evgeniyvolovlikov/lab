import { HttpErrorResponse, type HttpInterceptorFn } from '@angular/common/http';

import { catchError, throwError } from 'rxjs';

import { API_REQUEST } from './api-context';
import { ApiError } from './api-error';

export const apiErrorInterceptor: HttpInterceptorFn = (request, next) => {
    if (!request.context.get(API_REQUEST)) return next(request);

    return next(request).pipe(
        catchError((error: unknown) =>
            throwError(() =>
                error instanceof HttpErrorResponse ? ApiError.fromResponse(error) : error,
            ),
        ),
    );
};
