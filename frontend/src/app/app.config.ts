import {
    ApplicationConfig,
    inject,
    provideAppInitializer,
    provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { TitleStrategy, provideRouter } from '@angular/router';

import { LanguageService, ThemeService } from '@shared/lib';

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
        { provide: TitleStrategy, useClass: LabTitleStrategy },
    ],
};
