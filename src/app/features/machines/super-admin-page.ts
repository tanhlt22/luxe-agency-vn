import { Component, computed, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MachineEvents } from './machine-events';
import {
  ApiError, EDITIONS, FleetMachine, MachineEvent, MachineOwner, MachineSession, Store, deleteSessions, editionName, errorText, formatTime, machineApi
} from './machine-api';

const SECRET_KEY = 'pica_super_admin';

@Component({
  selector: 'app-super-admin-page',
  imports: [FormsModule, NgTemplateOutlet, MachineEvents],
  templateUrl: './super-admin-page.html'
})
export class SuperAdminPage {
  passwordInput = '';
  secret = signal('');
  machines = signal<FleetMachine[]>([]);
  stores = signal<Store[]>([]);
  loading = signal(false);
  busy = signal(false);
  error = signal('');
  notice = signal('');

  edition = signal('');
  openId = signal('');
  events = signal<MachineEvent[] | null>(null);
  settingsOpen = signal(false);

  /** Form of the open machine. */
  name = '';
  phone = '';
  storeId = '';

  /** One tab per app edition: event and booth always, the others once a machine reports them. */
  tabs = computed(() => EDITIONS
    .map(key => {
      const list = this.machines().filter(m => m.edition === key);
      return { key, name: editionName(key), total: list.filter(m => m.status === 'APPROVED').length, waiting: list.filter(m => m.status === 'PENDING').length, any: list.length > 0 };
    })
    .filter(t => t.any || t.key === 'event' || t.key === 'booth'));

  private readonly inTab = computed(() => this.machines().filter(m => m.edition === this.edition()));
  waiting = computed(() => this.inTab().filter(m => m.status === 'PENDING'));
  approved = computed(() => this.inTab().filter(m => m.status === 'APPROVED'));
  revoked = computed(() => this.inTab().filter(m => m.status === 'REVOKED'));

  readonly formatTime = formatTime;
  readonly deletePhotos = (ids: string[], onProgress: (done: number) => void) =>
    deleteSessions(`/v1/super/machines/${encodeURIComponent(this.openId())}/sessions/delete`, this.secret(), ids, onProgress);
  readonly loadSessions = async (eventId: string): Promise<MachineSession[]> =>
    (await machineApi<{ sessions: MachineSession[] }>(
      `/v1/super/machines/${encodeURIComponent(this.openId())}/events/${encodeURIComponent(eventId)}/sessions`, this.secret())).sessions;

  constructor() {
    // Per tab only: this password opens every machine.
    const saved = sessionStorage.getItem(SECRET_KEY);
    if (saved) this.load(saved);
  }

  login() {
    const password = this.passwordInput.trim();
    if (password) this.load(password);
  }

  logout() {
    sessionStorage.removeItem(SECRET_KEY);
    this.secret.set('');
    this.machines.set([]);
    this.openId.set('');
    this.passwordInput = '';
    this.notice.set('');
  }

  async load(secret = this.secret()) {
    this.loading.set(true);
    this.error.set('');
    try {
      const data = await machineApi<{ machines: FleetMachine[]; stores: Store[] }>('/v1/super/machines', secret);
      this.stores.set(data.stores);
      this.machines.set(data.machines);
      if (!this.edition()) this.edition.set((this.tabs().find(t => t.waiting) ?? this.tabs()[0]).key);
      this.secret.set(secret);
      this.passwordInput = '';
      sessionStorage.setItem(SECRET_KEY, secret);
    } catch (e) {
      if (e instanceof ApiError && e.status === 403) this.logout();
      this.error.set(errorText(e));
    } finally {
      this.loading.set(false);
    }
  }

  showTab(key: string) {
    this.edition.set(key);
    this.openId.set('');
    this.notice.set('');
  }

  storeName(id: string | null): string {
    return this.stores().find(s => s.id === id)?.name ?? '';
  }

  title(m: FleetMachine): string {
    return m.name || m.computerName;
  }

  async toggle(m: FleetMachine) {
    this.notice.set('');
    if (this.openId() === m.id) {
      this.openId.set('');
      return;
    }
    this.openId.set(m.id);
    this.settingsOpen.set(false);
    this.name = this.title(m);
    this.phone = m.owner?.phone ?? '';
    this.storeId = m.storeId ?? this.stores()[0].id;
    this.events.set(null);
    this.error.set('');
    if (m.status !== 'APPROVED') return;
    try {
      const data = await machineApi<{ events: MachineEvent[] }>(`/v1/super/machines/${encodeURIComponent(m.id)}/events`, this.secret());
      if (this.openId() === m.id) this.events.set(data.events);
    } catch (e) {
      this.error.set(errorText(e));
    }
  }

  async approve(m: FleetMachine) {
    const done = await this.act<{ owner?: MachineOwner }>(`machines/${m.id}/approve`, { name: this.name, storeId: this.storeId, ownerPhone: this.phone });
    if (!done) return;
    this.openId.set('');
    const approved = this.approved().find(x => x.id === m.id);
    if (approved) this.toggle(approved);
    this.settingsOpen.set(!!done.owner);
    this.notice.set(done.owner ? 'Đã xác minh. ' + this.ownerNotice(done.owner) : 'Đã xác minh.');
  }

  async saveOwner(m: FleetMachine) {
    const done = await this.act<{ owner: MachineOwner | null }>(`machines/${m.id}/owner`, { phone: this.phone });
    if (done) this.notice.set(done.owner ? this.ownerNotice(done.owner) : 'Đã gỡ chủ máy.');
  }

  private ownerNotice(owner: MachineOwner): string {
    return owner.initialPassword
      ? 'Bấm "Chép để gửi" bên dưới rồi gửi cho chủ máy.'
      : `${owner.phone} đã có tài khoản, họ sẽ tự thấy máy này. Không cần gửi gì thêm.`;
  }

  async resetPassword(owner: MachineOwner) {
    if (!confirm(`Đặt lại mật khẩu cho ${owner.phone}? Mật khẩu cũ sẽ ngừng dùng được ngay.`)) return;
    if (await this.act(`owners/${owner.id}/reset-password`, {})) this.notice.set('Đã đặt lại. Bấm "Chép để gửi" rồi gửi cho chủ máy.');
  }

  async reissueToken(m: FleetMachine) {
    if (!confirm(`Kết nối lại "${this.title(m)}"? Chỉ dùng khi máy đang bật mà không gửi được dữ liệu.`)) return;
    if (await this.act(`machines/${m.id}/approve`, {})) this.notice.set('Máy sẽ tự kết nối lại sau ít phút.');
  }

  async revoke(m: FleetMachine) {
    if (!confirm(`Khoá "${this.title(m)}"? Máy sẽ không gửi được dữ liệu và chủ máy không xem được nữa.`)) return;
    if (await this.act(`machines/${m.id}/revoke`, {})) {
      this.openId.set('');
      this.notice.set('Đã khoá máy.');
    }
  }

  async reopen(m: FleetMachine) {
    if (!confirm(`Mở khoá "${this.title(m)}"? Máy sẽ gửi dữ liệu trở lại.`)) return;
    if (await this.act(`machines/${m.id}/approve`, {})) this.notice.set('Đã mở khoá.');
  }

  private async act<T>(path: string, body: object): Promise<T | null> {
    this.busy.set(true);
    this.error.set('');
    this.notice.set('');
    try {
      const result = await machineApi<T>(`/v1/super/${path}`, this.secret(), body);
      await this.load();
      return result;
    } catch (e) {
      this.error.set(errorText(e));
      return null;
    } finally {
      this.busy.set(false);
    }
  }

  async copyLogin(owner: MachineOwner) {
    const text = `Xem sự kiện và ảnh trên máy của bạn: ${location.origin}/may\nĐăng nhập: ${owner.phone}\nMật khẩu: ${owner.initialPassword}\nBạn có thể đổi mật khẩu sau khi đăng nhập.`;
    try {
      await navigator.clipboard.writeText(text);
      this.notice.set('Đã chép, dán để gửi cho chủ máy.');
    } catch {
      prompt('Chép nội dung này:', text);
    }
  }
}
