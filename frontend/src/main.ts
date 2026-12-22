import { bootstrapApplication } from '@angular/platform-browser';

import { environment } from '@shared/config';

import { App } from './app/app';
import { appConfig } from './app/app.config';
import { startMocks } from './app/mocks/start-mocks';

(environment.useMocks ? startMocks() : Promise.resolve())
    .then(() => bootstrapApplication(App, appConfig))
    .catch((err) => console.error(err));
