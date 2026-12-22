import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
    selector: 'app-blog',
    templateUrl: './blog.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Blog {}
