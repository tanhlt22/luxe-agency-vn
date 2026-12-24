import { Component, input, signal } from '@angular/core';
import { MachineEvent, MachineSession, errorText, formatTime, photoUrl } from './machine-api';

const PAGE = 12;

/** Events of one machine; opening an event loads its photo sessions. */
@Component({
  selector: 'app-machine-events',
  templateUrl: './machine-events.html'
})
export class MachineEvents {
  events = input.required<MachineEvent[]>();
  loadSessions = input.required<(eventId: string) => Promise<MachineSession[]>>();

  openId = signal('');
  sessions = signal<MachineSession[]>([]);
  shown = signal(PAGE);
  loading = signal(false);
  error = signal('');
  copied = signal('');
  brokenPhotos = signal<ReadonlySet<string>>(new Set());

  readonly formatTime = formatTime;
  readonly photoUrl = photoUrl;

  async toggle(eventId: string) {
    if (this.openId() === eventId) {
      this.openId.set('');
      return;
    }
    this.openId.set(eventId);
    this.sessions.set([]);
    this.shown.set(PAGE);
    this.error.set('');
    this.loading.set(true);
    try {
      const list = await this.loadSessions()(eventId);
      if (this.openId() === eventId) this.sessions.set(list);
    } catch (e) {
      if (this.openId() === eventId) this.error.set(errorText(e));
    } finally {
      if (this.openId() === eventId) this.loading.set(false);
    }
  }

  showMore() {
    this.shown.update(n => n + PAGE);
  }

  photoFailed(id: string) {
    this.brokenPhotos.update(s => new Set(s).add(id));
  }

  async copy(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      this.copied.set(url);
      setTimeout(() => this.copied() === url && this.copied.set(''), 2000);
    } catch {
      prompt('Chép link này:', url);
    }
  }
}
