import { Pipe, PipeTransform } from '@angular/core';

// 3.5 -> "3,500 DT"  (the Tunisian dinar has 3 decimals)
@Pipe({ name: 'dt' })
export class DtPipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    if (value === null || value === undefined) return '—';
    return `${value.toFixed(3).replace('.', ',')} DT`;
  }
}
