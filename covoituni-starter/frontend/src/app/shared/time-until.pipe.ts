import { Pipe, PipeTransform } from '@angular/core';

// ISO date -> "dans 45 min", "dans 3 h 10 min", "dans 2 j", or "Parti"
@Pipe({ name: 'timeUntil' })
export class TimeUntilPipe implements PipeTransform {
  transform(iso: string, now: number = Date.now()): string {
    const diffMinutes = Math.round((new Date(iso).getTime() - now) / 60_000);
    if (diffMinutes <= 0) return 'Parti';
    if (diffMinutes < 60) return `dans ${diffMinutes} min`;
    const hours = Math.floor(diffMinutes / 60);
    if (hours < 24) return `dans ${hours} h ${diffMinutes % 60} min`;
    return `dans ${Math.floor(hours / 24)} j`;
  }
}
