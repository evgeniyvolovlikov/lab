import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
    selector: 'app-trading',
    templateUrl: './trading.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Trading {}
