import type { PipeTransform } from '@angular/core';
import { Pipe } from '@angular/core';

import { getNationalityName } from '../../utils/nationality-flag.utils';

@Pipe({
  name: 'nationalityName',
  standalone: true,
  pure: true,
})
export class NationalityNamePipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    return value ? getNationalityName(value) : '';
  }
}
