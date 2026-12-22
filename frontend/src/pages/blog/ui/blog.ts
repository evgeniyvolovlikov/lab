import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { LanguageService } from '@shared/lib';

@Component({
    selector: 'app-blog',
    templateUrl: './blog.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Blog {
    protected readonly i18n = inject(LanguageService);
}
