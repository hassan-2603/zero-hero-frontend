export type AccountSlot = 1 | 2 | 3 | 4;

export type TabId =
  | 'dashboard'
  | 'strategy'
  | 'calendar'
  | 'history'
  | 'orders'
  | 'settings'
  | 'zebu';

export type TradingMode = 'LIVE_AUTO' | 'LIVE_MANUAL';

export type OrderExecutionPolicy = 'MARKET' | 'LIMIT_IOC' | 'LIMIT_BUFFER';

export interface ZebuAccountStatus {
  accountSlot: AccountSlot;
  connected: boolean;
  executionEnabled: boolean;
  maskedClientId: string | null;
  maskedAccountId: string | null;
  brokerName: string;
  enabledExchanges: string[];
  segmentStatus: string;
  availableMargin: number;
  lastVerified: string | null;
}

export interface MarketTick {
  symbol: string;
  ltp: number;
  change: number;
  changePct: number;
  open: number;
  high: number;
  low: number;
  prevClose: number;
  timestamp: string;
  feedLive: boolean;
  nifty?: Omit<MarketTick, 'nifty' | 'sensex'>;
  sensex?: Omit<MarketTick, 'nifty' | 'sensex'>;
}

export interface CandleBar {
  time: number; // Unix timestamp in seconds
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}

export interface ChartPriceLine {
  id: string;
  price: number;
  title: string;
  color?: string;
}

export interface ChartMarker {
  time: number;
  position: 'aboveBar' | 'belowBar' | 'inBar';
  color: string;
  shape: 'circle' | 'square' | 'arrowUp' | 'arrowDown';
  text: string;
}

export interface OpenPosition {
  id: string;
  accountSlot: AccountSlot;
  contract: string;
  strike: string;
  side: 'BUY' | 'SELL';
  lots: number;
  qty: number;
  avgEntry: number;
  liveLtp: number;
  unrealizedPnl: number;
  activeRiskLabel: string;
  activeSlDisplay: string;
}

export type LogSeverity = 'INFO' | 'SUCCESS' | 'WARN' | 'ERROR';

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  severity: LogSeverity;
  source: string;
  message: string;
  accountSlot?: AccountSlot;
}

export interface PendingManualSignal {
  id: string;
  timestamp: string;
  action: 'BUY' | 'SELL' | 'EXIT';
  contract: string;
  lots: number;
  summary: string;
}

export interface ReferenceMetricSlot {
  id: string;
  label: string;
  value: string;
  sublabel: string;
  tone?: 'neutral' | 'emerald' | 'amber' | 'red';
}

export interface StrategySnapshot {
  statusLabel: string;
  entriesEnabled: boolean;
  tradingMode: TradingMode;
  realizedDailyPnl: number;
  unrealizedMtmPnl: number;
  referenceMetrics: ReferenceMetricSlot[];
  pendingManualSignal: PendingManualSignal | null;
}

export type CalendarDayStatus = 'PROFIT' | 'LOSS' | 'BLOCKED' | 'NO_TRADE';

export interface CalendarDayRecord {
  date: string; // YYYY-MM-DD
  status: CalendarDayStatus;
  netPnl: number;
  tradesCount: number;
  winCount: number;
  lossCount: number;
  note?: string;
  trades?: ClosedTrade[];
}

export interface CalendarMonthResponse {
  year: number;
  month: number; // 1-12
  summary: {
    combinedNetPnl: number;
    totalTradingDays: number;
    profitableDays: number;
    losingDays: number;
    blockedDays: number;
    noTradeDays: number;
  };
  days: CalendarDayRecord[];
}

export interface ClosedTrade {
  id: string;
  date: string;
  accountSlot: AccountSlot;
  mode: TradingMode;
  contract: string;
  qty: number;
  entryPrice: number;
  exitPrice: number;
  exitReason: string;
  realizedPnl: number;
}

export type OrderStatus = 'COMPLETE' | 'OPEN' | 'PENDING' | 'REJECTED' | 'CANCELLED';

export interface OrderRecord {
  id: string;
  time: string;
  date: string; // YYYY-MM-DD
  accountSlot: AccountSlot;
  mode: TradingMode;
  symbol: string;
  side: 'BUY' | 'SELL';
  purpose: string;
  filledQty: number;
  requestedQty: number;
  avgFillPrice: number | null;
  status: OrderStatus;
  rejectionReason?: string | null;
  brokerOrderId: string;
}

export type CapitalSizingMode = 'CAPITAL_PCT' | 'FIXED_LOTS';

export interface CapitalPreviewRow {
  accountSlot: AccountSlot;
  connected: boolean;
  availableMargin: number;
  allocatedCapital: number;
  computedLots: number;
  computedQty: number;
}

export interface CapitalConfig {
  sizingMode: CapitalSizingMode;
  capitalUsedPct: number;
  fixedLots: number;
  confirmed: boolean;
  sessionLocked: boolean;
  sessionLockReason?: string | null;
  previewRows: CapitalPreviewRow[];
}

export interface ExecutionConfig {
  tradingMode: TradingMode;
  lotSize: number;
  niftyLotSize?: number | null;
  sensexLotSize?: number | null;
  niftyNextExpiry?: string | null;
  sensexNextExpiry?: string | null;
  lotSizeSource?: string;
  lotSizeConfirmed: boolean;
  orderPolicy: OrderExecutionPolicy;
}

export interface DashboardSnapshot {
  market: MarketTick;
  strategy: StrategySnapshot;
  positions: OpenPosition[];
  candles: CandleBar[];
  priceLines?: ChartPriceLine[];
  markers?: ChartMarker[];
  logs: AuditLogEntry[];
  zebuAccounts: ZebuAccountStatus[];
}

export interface OAuthConnectPayload {
  accountSlot: AccountSlot;
  clientId: string;
  oauthClientId: string;
  apiSecret: string;
  authCode: string;
}

export interface LegacyConnectPayload {
  accountSlot: AccountSlot;
  clientId: string;
  password: string;
  apiKey: string;
  vendorCode: string;
  totpMode: 'SECRET' | 'OTP';
  totpSecret?: string;
  totpCode?: string;
}

export interface WsEnvelope {
  type:
    | 'MARKET_TICK'
    | 'CANDLE_UPDATE'
    | 'CANDLE_HISTORY'
    | 'ZEBU_STATUS'
    | 'STRATEGY_SNAPSHOT'
    | 'POSITIONS_UPDATE'
    | 'EXECUTION_LOG'
    | 'PNL_UPDATE'
    | 'ZERO_HERO_STATUS'
    | 'ZERO_HERO_EXPIRY'
    | 'ZERO_HERO_REFERENCE'
    | 'ZERO_HERO_CANDLE'
    | 'ZERO_HERO_SIGNAL'
    | 'ZERO_HERO_POSITION'
    | 'ZERO_HERO_RISK'
    | 'ZERO_HERO_EXECUTION'
    | 'ZERO_HERO_EXIT'
    | 'ZERO_HERO_AUDIT';
  eventId?: string;
  timestamp?: string;
  index?: 'NIFTY' | 'SENSEX';
  expiryDate?: string;
  accountSlot?: AccountSlot;
  payload: unknown;
}

export type ZeroHeroIndex = 'NIFTY' | 'SENSEX';

export interface ZeroHeroIndexMonitor {
  index: ZeroHeroIndex;
  state: string;
  expiryDate: string | null;
  eligibleToday: boolean;
  winningSide: 'CE' | 'PE' | null;
  blockedReason: string | null;
  ceContract: string | null;
  ceStrike: number | null;
  ceReference: number | null;
  ceTrigger: number | null;
  ceLtp: number | null;
  peContract: string | null;
  peStrike: number | null;
  peReference: number | null;
  peTrigger: number | null;
  peLtp: number | null;
  signalTime?: string | null;
  entryPrice?: number | null;
  initialSl?: number | null;
  costStopPrice?: number | null;
  costStopActivated?: boolean;
  targetPrice?: number | null;
  lotSize: number | null;
}

export interface ZeroHeroLiveSnapshot {
  bootReconciled: boolean;
  NIFTY: ZeroHeroIndexMonitor;
  SENSEX: ZeroHeroIndexMonitor;
}

export interface ZeroHeroConfigDto {
  strategyVersion: string;
  lockedRules: {
    strategyVersion: string;
    referencePremium: { NIFTY: number; SENSEX: number };
    refMinMultiplier: number;
    refMaxMultiplier: number;
    triggerMultiplier: number;
    initialSlMultiplier: number;
    costStopActivationMultiplier: number;
    targetMultiplier: number;
    observationTimeIST: string;
    entryDeadlineIST: string;
    timeExitIST: string;
    maxTradesPerIndexPerExpiry: number;
    conservativeHistoricalSlPriority: boolean;
  };
  engineEnabled: boolean;
  executionMode: 'LIVE_MANUAL' | 'LIVE_AUTO';
  orderExecutionPolicy: OrderExecutionPolicy;
  maxQuoteStalenessMs: number;
  requireReconciledOnBoot: boolean;
  ambiguityResolutionPolicy: 'BLOCK_AND_AUDIT';
  participatingAccounts: AccountSlot[];
  updatedAt: string;
}

export interface ZeroHeroTimelineEvent {
  id: number;
  eventType: string;
  price: number | null;
  quantity: number | null;
  details: Record<string, unknown>;
  createdAt: string;
}

export interface ZeroHeroClosedTrade {
  id: number;
  index: ZeroHeroIndex;
  expiryDate: string;
  accountSlot: AccountSlot;
  contract: string;
  strike: number;
  optionSide: 'CE' | 'PE';
  referencePremium: number | null;
  triggerPremium: number | null;
  signalCandleTime: string | null;
  signalCandleClose: number | null;
  openedAt: string | null;
  avgEntryPrice: number;
  initialSlPrice: number;
  costStopActivated: boolean;
  costStopActivationPrice: number;
  targetPrice: number;
  closedAt: string | null;
  exitPrice: number | null;
  exitReason: string | null;
  filledQty: number;
  brokerageAndCharges: number;
  realizedPnl: number;
  timeline: ZeroHeroTimelineEvent[];
}
