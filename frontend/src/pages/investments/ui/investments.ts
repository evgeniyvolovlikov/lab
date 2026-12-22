import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
    selector: 'app-investments',
    templateUrl: './investments.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Investments {}
