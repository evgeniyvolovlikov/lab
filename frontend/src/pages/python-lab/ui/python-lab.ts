import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { LanguageService } from '@shared/lib/i18n';

@Component({
    selector: 'app-python-lab',
    templateUrl: './python-lab.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PythonLab {
    protected readonly i18n = inject(LanguageService);
}
