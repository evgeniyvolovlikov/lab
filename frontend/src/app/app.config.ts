import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
    ApplicationConfig,
    inject,
    provideAppInitializer,
    provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { TitleStrategy, provideRouter } from '@angular/router';

import { apiErrorInterceptor } from '@shared/api';
import { LanguageService } from '@shared/lib/i18n';
import { ThemeService } from '@shared/lib/theme';

import { routes } from './app.routes';
import { LabTitleStrategy } from './lab-title.strategy';

export const appConfig: ApplicationConfig = {
    providers: [
        provideBrowserGlobalErrorListeners(),
        provideAppInitializer(() => {
            inject(ThemeService);
            inject(LanguageService);
        }),
        provideRouter(routes),
        provideHttpClient(withInterceptors([apiErrorInterceptor])),
        { provide: TitleStrategy, useClass: LabTitleStrategy },
    ],
};
