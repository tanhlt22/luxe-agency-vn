const API_BASE = 'https://api.event-vn.com';

export interface MachineEvent {
  id: string;
  name: string;
  url: string;
  isActive: boolean;
  sessionCount: number;
  lastSessionAt: string | null;
  createdAt: string;
}

export interface MachineSession {
  id: string;
  createdAt: string;
  url: string;
  photo: { thumbnailUrl: string } | null;
  shotCount: number;
  hasVideo: boolean;
}

export interface LiveInfo {
  liveStatus: string;
  appVersion: string | null;
  lastHeartbeatAt: string | null;
}

export interface OwnedMachine extends LiveInfo {
  name: string;
}

export interface FleetMachine extends LiveInfo {
  id: string;
  machineId: string;
  computerName: string;
  name: string | null;
  status: 'PENDING' | 'APPROVED' | 'REVOKED';
  storeId: string | null;
  pairingCode: string | null;
  ownerCode: string | null;
  tokenClaimed: boolean;
  lastSeenAt: string | null;
  createdAt: string;
  eventCount: number;
  sessionCount: number;
}

export interface Store {
  id: string;
  name: string;
}

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

/** Calls the machine server with the caller's secret (super admin password or machine code). */
export async function machineApi<T>(path: string, secret: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(API_BASE + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: {
        Authorization: `Bearer ${secret}`,
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' })
      },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
  } catch {
    // A password with characters HTTP headers cannot carry lands here too.
    throw new ApiError('Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.', 0);
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.ok) {
    throw new ApiError(data?.message || `Máy chủ báo lỗi ${response.status}.`, response.status);
  }
  return data as T;
}

export function photoUrl(session: MachineSession): string | null {
  const url = session.photo?.thumbnailUrl;
  return url ? (url.startsWith('/') ? API_BASE + url : url) : null;
}

/** Server times are either ISO (UTC) or already Vietnam time without a zone. */
export function formatTime(raw: string | null | undefined): string {
  if (!raw) return 'chưa có';
  const date = new Date(raw.includes('T') ? raw : raw.replace(' ', 'T') + '+07:00');
  return isNaN(date.getTime())
    ? raw
    : date.toLocaleString('vi-VN', {
        timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric'
      });
}

export function formatCode(code: string): string {
  return code.replace(/(.{4})(?=.)/g, '$1-');
}

export function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
