import type {
  AccountSlot,
  CalendarMonthResponse,
  CapitalConfig,
  CapitalPreviewRow,
  CapitalSizingMode,
  ClosedTrade,
  DashboardSnapshot,
  ExecutionConfig,
  LegacyConnectPayload,
  OAuthConnectPayload,
  OrderRecord,
  ZebuAccountStatus,
} from '../types/trading';

const RAW_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) || 'http://localhost:4000';
export const API_BASE_URL = RAW_BASE.replace(/\/+$/, '');
const API_KEY = (import.meta.env.VITE_API_KEY as string | undefined) || '';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init?.headers as Record<string, string> | undefined),
  };

  if (API_KEY.trim()) {
    headers['x-api-key'] = API_KEY.trim();
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
  });

  if (!response.ok) {
    let errorMessage = `Request failed (${response.status})`;
    try {
      const body = (await response.json()) as { message?: string; error?: string };
      errorMessage = body.message || body.error || errorMessage;
    } catch {
      // keep default error message
    }
    throw new ApiError(errorMessage, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export const api = {
  // Dashboard & Snapshot
  getDashboardSnapshot: () => request<DashboardSnapshot>('/api/dashboard/snapshot'),

  // Zebu MYNT Accounts (Slots 1-4)
  getZebuStatus: () => request<{ accounts: ZebuAccountStatus[] }>('/api/zebu/status'),

  refreshZebuMargin: (accountSlot?: AccountSlot) =>
    request<{ accounts?: ZebuAccountStatus[]; account?: ZebuAccountStatus; message?: string }>(
      '/api/zebu/refresh-margin',
      {
        method: 'POST',
        body: JSON.stringify(accountSlot ? { accountSlot } : {}),
      }
    ),

  toggleZebuExecution: (accountSlot: AccountSlot, executionEnabled: boolean) =>
    request<{ account?: ZebuAccountStatus; accounts?: ZebuAccountStatus[]; message?: string }>(
      '/api/zebu/toggle',
      {
        method: 'POST',
        body: JSON.stringify({ accountSlot, executionEnabled }),
      }
    ),

  connectZebuOAuth: (payload: OAuthConnectPayload) =>
    request<{ account?: ZebuAccountStatus; accounts?: ZebuAccountStatus[]; message?: string }>(
      '/api/zebu/oauth/connect',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  connectZebuLegacy: (payload: LegacyConnectPayload) =>
    request<{ account?: ZebuAccountStatus; accounts?: ZebuAccountStatus[]; message?: string }>(
      '/api/zebu/connect',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  disconnectZebu: (accountSlot: AccountSlot) =>
    request<{ account?: ZebuAccountStatus; accounts?: ZebuAccountStatus[]; message?: string }>(
      '/api/zebu/disconnect',
      {
        method: 'POST',
        body: JSON.stringify({ accountSlot }),
      }
    ),

  // Strategy & Execution Safety Controls
  startStrategy: () => request<{ message?: string }>('/api/strategy/start', { method: 'POST' }),
  stopStrategy: () => request<{ message?: string }>('/api/strategy/stop', { method: 'POST' }),
  reconcileBroker: () => request<{ message?: string }>('/api/reconcile', { method: 'POST' }),
  emergencyStop: () => request<{ message?: string }>('/api/emergency-stop', { method: 'POST' }),

  // Manual Signal Approval (LIVE_MANUAL)
  approveManualSignal: (signalId: string) =>
    request<{ message?: string }>('/api/signals/approve', {
      method: 'POST',
      body: JSON.stringify({ signalId }),
    }),
  rejectManualSignal: (signalId: string) =>
    request<{ message?: string }>('/api/signals/reject', {
      method: 'POST',
      body: JSON.stringify({ signalId }),
    }),

  // Positions
  closePosition: (positionId: string, accountSlot: AccountSlot) =>
    request<{ message?: string }>('/api/positions/close', {
      method: 'POST',
      body: JSON.stringify({ positionId, accountSlot }),
    }),

  // Trade Calendar
  getTradeCalendar: (year: number, month: number) =>
    request<CalendarMonthResponse>(`/api/calendar?year=${year}&month=${month}`),

  // Trade History
  getTrades: (accountSlot?: AccountSlot | 'ALL') => {
    const qs = accountSlot && accountSlot !== 'ALL' ? `?accountSlot=${accountSlot}` : '';
    return request<{ trades: ClosedTrade[] }>(`/api/trades${qs}`);
  },

  // Order Book
  getOrders: (params?: { accountSlot?: AccountSlot | 'ALL'; date?: string }) => {
    const sp = new URLSearchParams();
    if (params?.accountSlot && params.accountSlot !== 'ALL') {
      sp.set('accountSlot', String(params.accountSlot));
    }
    if (params?.date) {
      sp.set('date', params.date);
    }
    const qs = sp.toString() ? `?${sp.toString()}` : '';
    return request<{ orders: OrderRecord[] }>(`/api/orders${qs}`);
  },

  // Capital & Position Sizing
  getCapitalConfig: () => request<CapitalConfig>('/api/capital/config'),

  updateCapitalConfig: (payload: {
    sizingMode: CapitalSizingMode;
    capitalUsedPct: number;
    fixedLots: number;
    confirmed: boolean;
  }) =>
    request<CapitalConfig>('/api/capital/config', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  previewCapitalSizing: (payload: {
    sizingMode: CapitalSizingMode;
    capitalUsedPct: number;
    fixedLots: number;
  }) =>
    request<{ previewRows: CapitalPreviewRow[] }>('/api/capital/preview', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Execution Settings
  getExecutionConfig: () => request<ExecutionConfig>('/api/settings/execution'),

  updateExecutionConfig: (payload: ExecutionConfig) =>
    request<ExecutionConfig>('/api/settings/execution', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  // Zero Hero Strategy APIs
  getZeroHeroStatus: () =>
    request<{
      config: import('../types/trading').ZeroHeroConfigDto;
      live: import('../types/trading').ZeroHeroLiveSnapshot;
    }>('/api/zero-hero/status'),

  getZeroHeroConfig: () =>
    request<import('../types/trading').ZeroHeroConfigDto>('/api/zero-hero/config'),

  updateZeroHeroConfig: (
    payload: Partial<
      Pick<
        import('../types/trading').ZeroHeroConfigDto,
        | 'executionMode'
        | 'orderExecutionPolicy'
        | 'maxQuoteStalenessMs'
        | 'requireReconciledOnBoot'
        | 'participatingAccounts'
      >
    >
  ) =>
    request<import('../types/trading').ZeroHeroConfigDto>('/api/zero-hero/config', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  getZeroHeroTrades: (params?: {
    accountSlot?: AccountSlot | 'ALL';
    index?: 'ALL' | 'NIFTY' | 'SENSEX';
    side?: 'ALL' | 'CE' | 'PE';
    expiry?: string;
    exitReason?: string;
  }) => {
    const sp = new URLSearchParams();
    if (params?.accountSlot && params.accountSlot !== 'ALL') {
      sp.set('accountSlot', String(params.accountSlot));
    }
    if (params?.index && params.index !== 'ALL') sp.set('index', params.index);
    if (params?.side && params.side !== 'ALL') sp.set('side', params.side);
    if (params?.expiry) sp.set('expiry', params.expiry);
    if (params?.exitReason && params.exitReason !== 'ALL') sp.set('exitReason', params.exitReason);
    const qs = sp.toString() ? `?${sp.toString()}` : '';
    return request<{ trades: import('../types/trading').ZeroHeroClosedTrade[] }>(
      `/api/zero-hero/trades${qs}`
    );
  },

  startZeroHero: () => request<{ message?: string }>('/api/zero-hero/start', { method: 'POST' }),
  stopZeroHero: () => request<{ message?: string }>('/api/zero-hero/stop', { method: 'POST' }),
  reconcileZeroHero: () =>
    request<{ message?: string }>('/api/zero-hero/reconcile', { method: 'POST' }),
  emergencyStopZeroHero: () =>
    request<{ message?: string }>('/api/zero-hero/emergency-stop', { method: 'POST' }),
};
