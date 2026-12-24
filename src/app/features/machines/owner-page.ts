import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MachineEvents } from './machine-events';
import { ApiError, MachineEvent, MachineSession, OwnedMachine, errorText, formatTime, machineApi } from './machine-api';

const CODE_KEY = 'pica_machine_code';

/** A machine's owner signs in with the machine code and sees only that machine. */
@Component({
  selector: 'app-owner-page',
  imports: [FormsModule, MachineEvents],
  templateUrl: './owner-page.html'
})
export class OwnerPage {
  codeInput = '';
  code = signal('');
  machine = signal<OwnedMachine | null>(null);
  events = signal<MachineEvent[]>([]);
  loading = signal(false);
  error = signal('');

  readonly formatTime = formatTime;
  readonly loadSessions = async (eventId: string): Promise<MachineSession[]> =>
    (await machineApi<{ sessions: MachineSession[] }>(`/v1/owner/events/${encodeURIComponent(eventId)}/sessions`, this.code())).sessions;

  constructor() {
    const saved = localStorage.getItem(CODE_KEY);
    if (saved) this.open(saved);
  }

  submit() {
    const code = this.codeInput.replace(/[^a-z0-9]/gi, '').toUpperCase();
    if (code.length !== 12) {
      this.error.set('Mã máy gồm 12 chữ và số, dạng XXXX-XXXX-XXXX.');
      return;
    }
    this.open(code);
  }

  async open(code: string) {
    this.loading.set(true);
    this.error.set('');
    try {
      const data = await machineApi<{ machine: OwnedMachine; events: MachineEvent[] }>('/v1/owner/machine', code);
      this.code.set(code);
      this.machine.set(data.machine);
      this.events.set(data.events);
      this.codeInput = '';
      localStorage.setItem(CODE_KEY, code);
    } catch (e) {
      // Keep the saved code through network trouble; drop it only when it is refused.
      if (e instanceof ApiError && e.status === 401) this.leave();
      this.error.set(errorText(e));
    } finally {
      this.loading.set(false);
    }
  }

  leave() {
    localStorage.removeItem(CODE_KEY);
    this.code.set('');
    this.machine.set(null);
    this.events.set([]);
    this.error.set('');
  }
}
