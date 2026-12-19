import type { PipeTransform } from '@angular/core';
import { Pipe } from '@angular/core';

import { getNationalityFlagUrl } from '../../utils/nationality-flag.utils';

@Pipe({
  name: 'nationalityFlag',
  standalone: true,
  pure: true,
})
export class NationalityFlagPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    return getNationalityFlagUrl(value);
  }
}
