import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
    selector: 'app-portfolio',
    templateUrl: './portfolio.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Portfolio {}
