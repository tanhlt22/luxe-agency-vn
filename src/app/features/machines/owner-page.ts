import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MachineEvents } from './machine-events';
import { ApiError, MachineEvent, MachineSession, OwnedMachine, deleteSessions, errorText, formatTime, machineApi } from './machine-api';

const TOKEN_KEY = 'pica_owner_session';

/** Machine owners sign in with their phone number and see only their own machines. */
@Component({
  selector: 'app-owner-page',
  imports: [FormsModule, MachineEvents],
  templateUrl: './owner-page.html'
})
export class OwnerPage {
  phoneInput = '';
  passwordInput = '';
  currentPassword = '';
  newPassword = '';

  token = signal('');
  phone = signal('');
  usesInitialPassword = signal(false);
  machines = signal<OwnedMachine[]>([]);
  selectedId = signal('');
  events = signal<MachineEvent[] | null>(null);
  changingPassword = signal(false);
  loading = signal(false);
  error = signal('');
  notice = signal('');

  selected = computed(() => this.machines().find(m => m.id === this.selectedId()) ?? null);

  readonly formatTime = formatTime;
  readonly deletePhotos = (ids: string[], onProgress: (done: number) => void) =>
    deleteSessions(`/v1/owner/machines/${this.selectedId()}/sessions/delete`, this.token(), ids, onProgress);
  readonly loadSessions = async (eventId: string): Promise<MachineSession[]> =>
    (await machineApi<{ sessions: MachineSession[] }>(
      `/v1/owner/machines/${this.selectedId()}/events/${encodeURIComponent(eventId)}/sessions`, this.token())).sessions;

  constructor() {
    const saved = localStorage.getItem(TOKEN_KEY);
    if (saved) {
      this.token.set(saved);
      this.run(() => this.loadMachines());
    }
  }

  login() {
    return this.run(async () => {
      const { token } = await machineApi<{ token: string }>('/v1/owner/login', '', { phone: this.phoneInput, password: this.passwordInput });
      this.useToken(token);
      this.passwordInput = '';
      await this.loadMachines();
    });
  }

  select(id: string) {
    return this.run(() => this.loadEvents(id));
  }

  changePassword() {
    return this.run(async () => {
      const { token } = await machineApi<{ token: string }>('/v1/owner/password', this.token(), { current: this.currentPassword, new: this.newPassword });
      this.useToken(token);
      this.usesInitialPassword.set(false);
      this.togglePasswordForm(false);
      this.notice.set('Đã đổi mật khẩu.');
    });
  }

  togglePasswordForm(open: boolean) {
    this.currentPassword = '';
    this.newPassword = '';
    this.error.set('');
    this.changingPassword.set(open);
  }

  logout() {
    machineApi('/v1/owner/logout', this.token(), {}).catch(() => {});
    this.forget();
  }

  private forget() {
    localStorage.removeItem(TOKEN_KEY);
    this.token.set('');
    this.machines.set([]);
    this.selectedId.set('');
    this.events.set(null);
    this.togglePasswordForm(false);
    this.notice.set('');
  }

  private useToken(token: string) {
    this.token.set(token);
    localStorage.setItem(TOKEN_KEY, token);
  }

  private async loadMachines() {
    const data = await machineApi<{ phone: string; usesInitialPassword: boolean; machines: OwnedMachine[] }>('/v1/owner/machines', this.token());
    this.phone.set(data.phone);
    this.usesInitialPassword.set(data.usesInitialPassword);
    this.machines.set(data.machines);
    const id = (this.selected() ?? data.machines[0])?.id;
    if (id) await this.loadEvents(id);
  }

  private async loadEvents(id: string) {
    if (id !== this.selectedId()) this.events.set(null);
    this.selectedId.set(id);
    const { events } = await machineApi<{ events: MachineEvent[] }>(`/v1/owner/machines/${id}/events`, this.token());
    if (this.selectedId() === id) this.events.set(events);
  }

  private async run(work: () => Promise<void>) {
    this.loading.set(true);
    this.error.set('');
    this.notice.set('');
    try {
      await work();
    } catch (e) {
      // Network trouble keeps the session; only a refusal ends it.
      if (e instanceof ApiError && e.status === 401 && this.token()) this.forget();
      this.error.set(errorText(e));
    } finally {
      this.loading.set(false);
    }
  }
}
