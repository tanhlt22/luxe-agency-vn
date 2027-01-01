import { Component, computed, input, signal } from '@angular/core';
import { DeleteResult, MachineEvent, MachineSession, errorText, formatTime, photoUrl } from './machine-api';

const PAGE = 12;

/** Events of one machine; opening an event loads its photo sessions, which can be deleted. */
@Component({
  selector: 'app-machine-events',
  templateUrl: './machine-events.html'
})
export class MachineEvents {
  events = input.required<MachineEvent[]>();
  loadSessions = input.required<(eventId: string) => Promise<MachineSession[]>>();
  deleteSessions = input.required<(ids: string[], onProgress: (done: number) => void) => Promise<DeleteResult>>();

  openId = signal('');
  sessions = signal<MachineSession[]>([]);
  shown = signal(PAGE);
  loading = signal(false);
  error = signal('');
  copied = signal('');
  brokenPhotos = signal<ReadonlySet<string>>(new Set());

  selecting = signal(false);
  selected = signal<ReadonlySet<string>>(new Set());
  deleting = signal('');
  result = signal('');
  showEmpty = signal(false);
  /** Deleted here, per event, so the counts are right without reloading. */
  private removed = signal<Record<string, number>>({});

  private readonly counted = computed(() => this.events().map(e => ({ ...e, sessionCount: Math.max(0, e.sessionCount - (this.removed()[e.id] ?? 0)) })));
  emptyCount = computed(() => this.counted().filter(e => e.sessionCount === 0).length);
  visible = computed(() => this.counted().filter(e => this.showEmpty() || e.sessionCount > 0 || e.id === this.openId()));

  readonly formatTime = formatTime;
  readonly photoUrl = photoUrl;

  async toggle(eventId: string) {
    if (this.deleting()) return;
    this.stopSelecting();
    this.result.set('');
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

  toggleSelecting() {
    this.result.set('');
    this.selected.set(new Set());
    this.selecting.update(on => !on);
  }

  stopSelecting() {
    this.selecting.set(false);
    this.selected.set(new Set());
  }

  pick(id: string) {
    if (this.deleting()) return;
    this.selected.update(s => {
      const next = new Set(s);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  /** While selecting, a photo is ticked instead of opened. */
  tapTile(event: Event, id: string) {
    if (!this.selecting()) return;
    event.preventDefault();
    this.pick(id);
  }

  pickAll() {
    this.selected.set(this.selected().size === this.sessions().length ? new Set() : new Set(this.sessions().map(s => s.id)));
  }

  async remove() {
    const ids = [...this.selected()];
    const eventId = this.openId();
    if (!ids.length || !confirm(`Xoá ${ids.length} lượt chụp, gồm cả ảnh và video?\nKhách sẽ không còn thấy trên trang ảnh. Lỡ tay thì còn khôi phục được trong 30 ngày.`)) return;
    this.result.set('');
    this.deleting.set(`Đang xoá 0/${ids.length}...`);
    const done = await this.deleteSessions()(ids, n => this.deleting.set(`Đang xoá ${n}/${ids.length}...`));
    const gone = new Set(done.deleted);
    this.sessions.update(list => list.filter(s => !gone.has(s.id)));
    this.removed.update(r => ({ ...r, [eventId]: (r[eventId] ?? 0) + gone.size }));
    this.deleting.set('');
    this.stopSelecting();
    this.result.set([
      gone.size ? `Đã xoá ${gone.size} lượt chụp.` : '',
      done.failed.length ? `Chưa xoá được ${done.failed.length} lượt, thử lại sau.` : '',
      done.error ?? ''
    ].filter(Boolean).join(' '));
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
