import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
    selector: 'app-jobs',
    templateUrl: './jobs.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Jobs {}
