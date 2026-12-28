import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'lh-page-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './page-header.html',
})
export class PageHeader {
  readonly title = input.required<string>();
  readonly subtitle = input('');
}
