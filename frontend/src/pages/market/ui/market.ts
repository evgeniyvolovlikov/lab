import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
    selector: 'app-market',
    templateUrl: './market.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Market {}
