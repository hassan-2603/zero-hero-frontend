import { useEffect, useRef, useState } from 'react';
import { API_BASE_URL, api } from '../services/api';
import type {
  AuditLogEntry,
  CandleBar,
  ChartMarker,
  ChartPriceLine,
  DashboardSnapshot,
  MarketTick,
  OpenPosition,
  StrategySnapshot,
  WsEnvelope,
  ZebuAccountStatus,
  ZeroHeroLiveSnapshot,
} from '../types/trading';

function deriveWsUrl(httpBase: string): string {
  try {
    const parsed = new URL(httpBase);
    const protocol = parsed.protocol === 'https:' ? 'wss:' : 'ws:';
    const basePath = parsed.pathname.replace(/\/+$/, '');
    return `${protocol}//${parsed.host}${basePath}/ws`;
  } catch {
    const cleaned = httpBase.replace(/^https:/i, 'wss:').replace(/^http:/i, 'ws:').replace(/\/+$/, '');
    return `${cleaned}/ws`;
  }
}

export function createDefaultZebuAccounts(): ZebuAccountStatus[] {
  return ([1, 2, 3, 4] as const).map((slot) => ({
    accountSlot: slot,
    connected: false,
    executionEnabled: false,
    maskedClientId: null,
    maskedAccountId: null,
    brokerName: 'Zebu MYNT',
    enabledExchanges: [],
    segmentStatus: 'Not Verified',
    availableMargin: 0,
    lastVerified: null,
  }));
}

export function createInitialSnapshot(): DashboardSnapshot {
  return {
    market: {
      symbol: 'INDEX SPOT',
      ltp: 0,
      change: 0,
      changePct: 0,
      open: 0,
      high: 0,
      low: 0,
      prevClose: 0,
      timestamp: '',
      feedLive: false,
    },
    strategy: {
      statusLabel: 'STRATEGY UNBOUND',
      entriesEnabled: false,
      tradingMode: 'LIVE_MANUAL',
      realizedDailyPnl: 0,
      unrealizedMtmPnl: 0,
      referenceMetrics: [
        {
          id: 'metric-1',
          label: 'Strategy Status',
          value: 'Awaiting Binding',
          sublabel: 'Connect custom strategy module',
          tone: 'neutral',
        },
        {
          id: 'metric-2',
          label: 'Primary Reference Level',
          value: '—',
          sublabel: 'Strategy-defined trigger / reference',
          tone: 'neutral',
        },
        {
          id: 'metric-3',
          label: 'Active Regime / Filter',
          value: '—',
          sublabel: 'Pluggable session filter state',
          tone: 'neutral',
        },
        {
          id: 'metric-4',
          label: 'Execution Health',
          value: 'Standby',
          sublabel: 'Broker & feed telemetry ready',
          tone: 'amber',
        },
      ],
      pendingManualSignal: null,
    },
    positions: [],
    candles: [],
    priceLines: [],
    markers: [],
    logs: [],
    zebuAccounts: createDefaultZebuAccounts(),
  };
}

export function createDefaultZeroHeroLive(): ZeroHeroLiveSnapshot {
  const empty = (index: 'NIFTY' | 'SENSEX') => ({
    index,
    state: 'WAITING_FOR_EXPIRY',
    expiryDate: null,
    eligibleToday: false,
    winningSide: null,
    blockedReason: null,
    ceContract: null,
    ceStrike: null,
    ceReference: null,
    ceTrigger: null,
    ceLtp: null,
    peContract: null,
    peStrike: null,
    peReference: null,
    peTrigger: null,
    peLtp: null,
    signalTime: null,
    entryPrice: null,
    initialSl: null,
    costStopPrice: null,
    costStopActivated: false,
    targetPrice: null,
    lotSize: null,
  });
  return {
    bootReconciled: false,
    NIFTY: empty('NIFTY'),
    SENSEX: empty('SENSEX'),
  };
}

export interface UseTradingSocketResult {
  wsConnected: boolean;
  market: MarketTick;
  strategy: StrategySnapshot;
  positions: OpenPosition[];
  candles: CandleBar[];
  latestCandle: CandleBar | null;
  priceLines: ChartPriceLine[];
  markers: ChartMarker[];
  logs: AuditLogEntry[];
  zebuAccounts: ZebuAccountStatus[];
  zeroHeroLive: ZeroHeroLiveSnapshot;
  setZebuAccounts: React.Dispatch<React.SetStateAction<ZebuAccountStatus[]>>;
  refreshSnapshot: () => Promise<void>;
}

export function useTradingSocket(): UseTradingSocketResult {
  const initial = useRef<DashboardSnapshot>(createInitialSnapshot()).current;

  const [wsConnected, setWsConnected] = useState(false);
  const [market, setMarket] = useState<MarketTick>(initial.market);
  const [strategy, setStrategy] = useState<StrategySnapshot>(initial.strategy);
  const [positions, setPositions] = useState<OpenPosition[]>(initial.positions);
  const [candles, setCandles] = useState<CandleBar[]>(initial.candles);
  const [latestCandle, setLatestCandle] = useState<CandleBar | null>(null);
  const [priceLines, setPriceLines] = useState<ChartPriceLine[]>(initial.priceLines ?? []);
  const [markers, setMarkers] = useState<ChartMarker[]>(initial.markers ?? []);
  const [logs, setLogs] = useState<AuditLogEntry[]>(initial.logs);
  const [zebuAccounts, setZebuAccounts] = useState<ZebuAccountStatus[]>(initial.zebuAccounts);
  const [zeroHeroLive, setZeroHeroLive] = useState<ZeroHeroLiveSnapshot>(() =>
    createDefaultZeroHeroLive()
  );

  const applySnapshot = (snap: DashboardSnapshot & { zeroHero?: { live?: ZeroHeroLiveSnapshot } }) => {
    if (snap.market) setMarket(snap.market);
    if (snap.strategy) setStrategy(snap.strategy);
    if (Array.isArray(snap.positions)) setPositions(snap.positions);
    if (Array.isArray(snap.candles)) setCandles(snap.candles);
    if (Array.isArray(snap.priceLines)) setPriceLines(snap.priceLines);
    if (Array.isArray(snap.markers)) setMarkers(snap.markers);
    if (Array.isArray(snap.logs)) setLogs(snap.logs);
    if (Array.isArray(snap.zebuAccounts) && snap.zebuAccounts.length > 0) {
      setZebuAccounts(snap.zebuAccounts);
    }
    if (snap.zeroHero?.live) {
      setZeroHeroLive(snap.zeroHero.live);
    }
  };

  const refreshSnapshot = async () => {
    try {
      const snap = await api.getDashboardSnapshot();
      applySnapshot(snap);
    } catch {
      // Backend may be offline in local UI preview; keep current state intact.
    }
  };

  // Initial load
  useEffect(() => {
    void refreshSnapshot();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // WebSocket lifecycle with ~2.5s reconnect backoff
  useEffect(() => {
    let active = true;
    let socket: WebSocket | null = null;
    let reconnectTimer: number | null = null;

    const connect = () => {
      if (!active) return;
      const wsUrl = deriveWsUrl(API_BASE_URL);

      try {
        socket = new WebSocket(wsUrl);
      } catch {
        setWsConnected(false);
        reconnectTimer = window.setTimeout(connect, 2500);
        return;
      }

      socket.onopen = () => {
        if (!active) return;
        setWsConnected(true);
      };

      socket.onmessage = (event) => {
        if (!active) return;
        try {
          const msg = JSON.parse(event.data as string) as WsEnvelope;
          switch (msg.type) {
            case 'MARKET_TICK': {
              const tick = msg.payload as Partial<MarketTick>;
              setMarket((prev) => ({ ...prev, ...tick }));
              break;
            }
            case 'CANDLE_UPDATE': {
              const bar = msg.payload as CandleBar;
              if (bar && typeof bar.time === 'number') {
                setLatestCandle(bar);
                setCandles((prev) => {
                  if (prev.length === 0) return [bar];
                  const last = prev[prev.length - 1];
                  if (last.time === bar.time) {
                    return [...prev.slice(0, -1), bar];
                  }
                  if (bar.time > last.time) {
                    return [...prev.slice(-499), bar];
                  }
                  return prev;
                });
              }
              break;
            }
            case 'CANDLE_HISTORY': {
              const list = msg.payload as CandleBar[];
              if (Array.isArray(list)) {
                setCandles(list);
              }
              break;
            }
            case 'ZEBU_STATUS': {
              const data = msg.payload as { accounts?: ZebuAccountStatus[] } | ZebuAccountStatus[];
              const list = Array.isArray(data) ? data : data?.accounts;
              if (Array.isArray(list) && list.length > 0) {
                setZebuAccounts(list);
              }
              break;
            }
            case 'STRATEGY_SNAPSHOT': {
              const snap = msg.payload as Partial<StrategySnapshot>;
              setStrategy((prev) => ({ ...prev, ...snap }));
              break;
            }
            case 'POSITIONS_UPDATE': {
              const list = msg.payload as OpenPosition[];
              if (Array.isArray(list)) {
                setPositions(list);
              }
              break;
            }
            case 'PNL_UPDATE': {
              const pnl = msg.payload as { realizedDailyPnl?: number; unrealizedMtmPnl?: number };
              setStrategy((prev) => ({
                ...prev,
                realizedDailyPnl: pnl.realizedDailyPnl ?? prev.realizedDailyPnl,
                unrealizedMtmPnl: pnl.unrealizedMtmPnl ?? prev.unrealizedMtmPnl,
              }));
              break;
            }
            case 'EXECUTION_LOG': {
              const entry = msg.payload as AuditLogEntry;
              if (entry && entry.id) {
                setLogs((prev) => [entry, ...prev].slice(0, 200));
              }
              break;
            }
            case 'ZERO_HERO_AUDIT': {
              const entry = msg.payload as {
                eventId?: string;
                createdAt?: string;
                severity?: AuditLogEntry['severity'];
                source?: string;
                message?: string;
                accountSlot?: AuditLogEntry['accountSlot'];
              };
              if (entry?.eventId && entry?.message) {
                setLogs((prev) =>
                  [
                    {
                      id: entry.eventId!,
                      timestamp: (entry.createdAt || new Date().toISOString()).slice(11, 19),
                      severity: entry.severity || 'INFO',
                      source: entry.source || 'ZeroHero',
                      message: entry.message!,
                      accountSlot: entry.accountSlot ?? undefined,
                    },
                    ...prev,
                  ].slice(0, 200)
                );
              }
              break;
            }
            case 'ZERO_HERO_STATUS':
            case 'ZERO_HERO_EXPIRY':
            case 'ZERO_HERO_REFERENCE':
            case 'ZERO_HERO_CANDLE':
            case 'ZERO_HERO_SIGNAL':
            case 'ZERO_HERO_POSITION':
            case 'ZERO_HERO_RISK':
            case 'ZERO_HERO_EXECUTION':
            case 'ZERO_HERO_EXIT': {
              void api
                .getZeroHeroStatus()
                .then((res) => {
                  if (res?.live) setZeroHeroLive(res.live);
                })
                .catch(() => {});
              break;
            }
            default:
              break;
          }
        } catch {
          // Ignore malformed WS payloads
        }
      };

      socket.onerror = () => {
        if (!active) return;
        setWsConnected(false);
      };

      socket.onclose = () => {
        if (!active) return;
        setWsConnected(false);
        reconnectTimer = window.setTimeout(connect, 2500);
      };
    };

    connect();

    return () => {
      active = false;
      if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
      }
      if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) {
        socket.close();
      }
    };
  }, []);

  // Fallback to 15s polling ONLY when WebSocket is disconnected
  useEffect(() => {
    if (wsConnected) return;
    const interval = window.setInterval(() => {
      void refreshSnapshot();
    }, 15000);
    return () => window.clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wsConnected]);

  // Instant re-sync when laptop regains internet or user returns to the browser tab
  useEffect(() => {
    const handleSync = () => {
      if (document.visibilityState === 'visible' || navigator.onLine) {
        void refreshSnapshot();
      }
    };
    window.addEventListener('online', handleSync);
    document.addEventListener('visibilitychange', handleSync);
    return () => {
      window.removeEventListener('online', handleSync);
      document.removeEventListener('visibilitychange', handleSync);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    wsConnected,
    market,
    strategy,
    positions,
    candles,
    latestCandle,
    priceLines,
    markers,
    logs,
    zebuAccounts,
    zeroHeroLive,
    setZebuAccounts,
    refreshSnapshot,
  };
}
