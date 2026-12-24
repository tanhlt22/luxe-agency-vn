import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MachineEvents } from './machine-events';
import { ApiError, FleetMachine, MachineEvent, MachineSession, Store, errorText, formatCode, formatTime, machineApi } from './machine-api';

const SECRET_KEY = 'pica_super_admin';

@Component({
  selector: 'app-super-admin-page',
  imports: [FormsModule, MachineEvents],
  templateUrl: './super-admin-page.html'
})
export class SuperAdminPage {
  passwordInput = '';
  secret = signal('');
  machines = signal<FleetMachine[]>([]);
  stores = signal<Store[]>([]);
  loading = signal(false);
  busyId = signal('');
  error = signal('');
  notice = signal('');
  search = signal('');

  /** What the admin typed or picked for a waiting machine, by machine row id. */
  names: Record<string, string> = {};
  storeChoice: Record<string, string> = {};

  openId = signal('');
  events = signal<MachineEvent[] | null>(null);

  private readonly matching = computed(() => {
    const q = this.search().trim().toLowerCase();
    return !q ? this.machines() : this.machines().filter(m =>
      [m.name, m.computerName, m.machineId, m.pairingCode, m.ownerCode && formatCode(m.ownerCode), m.ownerCode]
        .some(v => v?.toLowerCase().includes(q)));
  });
  waiting = computed(() => this.matching().filter(m => m.status === 'PENDING'));
  approved = computed(() => this.matching().filter(m => m.status === 'APPROVED'));
  revoked = computed(() => this.matching().filter(m => m.status === 'REVOKED'));

  readonly formatTime = formatTime;
  readonly formatCode = formatCode;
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
    this.events.set(null);
    this.passwordInput = '';
  }

  async load(secret = this.secret()) {
    this.loading.set(true);
    this.error.set('');
    try {
      const data = await machineApi<{ machines: FleetMachine[]; stores: Store[] }>('/v1/super/machines', secret);
      this.stores.set(data.stores);
      for (const m of data.machines) this.storeChoice[m.id] ??= m.storeId ?? data.stores[0].id;
      this.machines.set(data.machines);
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

  storeName(id: string | null): string {
    return this.stores().find(s => s.id === id)?.name ?? '';
  }

  title(m: FleetMachine): string {
    return m.name || m.computerName;
  }

  async approve(m: FleetMachine) {
    const store = this.storeName(this.storeChoice[m.id]);
    if (!confirm(`Xác minh máy "${m.computerName}" (mã ghép nối ${m.pairingCode ?? 'không có'}) cho ${store}?`)) return;
    await this.act(m, 'approve', { name: this.names[m.id], storeId: this.storeChoice[m.id] },
      'Đã xác minh. Gửi mã máy cho chủ máy để họ tự xem sự kiện và ảnh.');
  }

  async reissueToken(m: FleetMachine) {
    if (!confirm(`Cấp lại token cho "${this.title(m)}"? Chỉ dùng khi máy đang bật mà không gửi được dữ liệu.`)) return;
    await this.act(m, 'approve', {}, 'Đã cấp lại token. Máy sẽ tự kết nối lại sau ít phút.');
  }

  async createCode(m: FleetMachine) {
    if (m.ownerCode && !confirm(`Đổi mã của "${this.title(m)}"? Mã cũ sẽ ngừng dùng được ngay.`)) return;
    await this.act(m, 'owner-code', {}, 'Đã tạo mã máy mới.');
  }

  async revoke(m: FleetMachine) {
    if (!confirm(`Khoá "${this.title(m)}"? Máy sẽ không gửi được dữ liệu và chủ máy không xem được nữa.`)) return;
    await this.act(m, 'revoke', {}, 'Đã khoá máy.');
  }

  private async act(m: FleetMachine, action: string, body: object, done: string) {
    this.busyId.set(m.id);
    this.error.set('');
    this.notice.set('');
    try {
      await machineApi(`/v1/super/machines/${encodeURIComponent(m.id)}/${action}`, this.secret(), body);
      this.notice.set(done);
      await this.load();
    } catch (e) {
      this.error.set(errorText(e));
    } finally {
      this.busyId.set('');
    }
  }

  async toggleEvents(m: FleetMachine) {
    if (this.openId() === m.id) {
      this.openId.set('');
      return;
    }
    this.openId.set(m.id);
    this.events.set(null);
    this.error.set('');
    try {
      const data = await machineApi<{ events: MachineEvent[] }>(`/v1/super/machines/${encodeURIComponent(m.id)}/events`, this.secret());
      if (this.openId() === m.id) this.events.set(data.events);
    } catch (e) {
      if (this.openId() === m.id) this.openId.set('');
      this.error.set(errorText(e));
    }
  }

  async copyCode(m: FleetMachine) {
    const text = `Xem sự kiện và ảnh của máy ${this.title(m)}: ${location.origin}/may\nMã máy: ${formatCode(m.ownerCode!)}`;
    try {
      await navigator.clipboard.writeText(text);
      this.notice.set('Đã chép link và mã máy, dán để gửi cho chủ máy.');
    } catch {
      prompt('Chép nội dung này:', text);
    }
  }
}
