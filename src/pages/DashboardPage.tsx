import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  OctagonAlert,
  Play,
  RefreshCw,
  ScrollText,
  ShieldAlert,
  Square,
  TrendingDown,
  TrendingUp,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import { CandleChart } from '../components/CandleChart';
import { AccountBadge } from '../components/ui/Badges';
import { api } from '../services/api';
import type {
  AccountSlot,
  AuditLogEntry,
  CandleBar,
  ChartMarker,
  ChartPriceLine,
  LogSeverity,
  MarketTick,
  OpenPosition,
  StrategySnapshot,
  ZebuAccountStatus,
  ZeroHeroIndex,
  ZeroHeroLiveSnapshot,
} from '../types/trading';
import { formatINR, formatNumber } from '../utils/format';

interface DashboardPageProps {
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
  onRefreshSnapshot: () => Promise<void>;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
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
  onRefreshSnapshot,
}) => {
  const [chartIndex, setChartIndex] = useState<ZeroHeroIndex>('NIFTY');
  const [chartInstrument, setChartInstrument] = useState<'UNDERLYING' | 'CE' | 'PE'>('UNDERLYING');
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [closingPosId, setClosingPosId] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const connectedAccounts = useMemo(
    () => zebuAccounts.filter((a) => a.connected),
    [zebuAccounts]
  );
  const totalMargin = useMemo(
    () => connectedAccounts.reduce((acc, a) => acc + a.availableMargin, 0),
    [connectedAccounts]
  );

  const computedUnrealizedMtm = useMemo(() => {
    if (positions.length > 0) {
      return positions.reduce((sum, p) => sum + p.unrealizedPnl, 0);
    }
    return strategy.unrealizedMtmPnl;
  }, [positions, strategy.unrealizedMtmPnl]);

  const uniqueOpenSymbols = useMemo(
    () => Array.from(new Set(positions.map((p) => p.contract))),
    [positions]
  );

  const runControlAction = async (
    key: string,
    fn: () => Promise<{ message?: string }>,
    fallbackSuccess: string
  ) => {
    setBusyAction(key);
    setActionMessage(null);
    try {
      const res = await fn();
      setActionMessage({ type: 'success', text: res?.message || fallbackSuccess });
      await onRefreshSnapshot();
    } catch (err) {
      setActionMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Action failed.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleClosePosition = async (positionId: string, accountSlot: AccountSlot) => {
    setClosingPosId(positionId);
    setActionMessage(null);
    try {
      const res = await api.closePosition(positionId, accountSlot);
      setActionMessage({
        type: 'success',
        text: res?.message || `Close order sent for Account ${accountSlot}.`,
      });
      await onRefreshSnapshot();
    } catch (err) {
      setActionMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to close position.',
      });
    } finally {
      setClosingPosId(null);
    }
  };

  const severityStyles: Record<LogSeverity, string> = {
    INFO: 'bg-slate-100 text-slate-700 border-slate-200',
    SUCCESS: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    WARN: 'bg-amber-50 text-amber-700 border-amber-200',
    ERROR: 'bg-red-50 text-red-600 border-red-200',
  };

  const marketUp = market.change >= 0;

  return (
    <div className="space-y-5">
      {/* Row 1: 3 Big Hero Value Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Card 1: Dark .hero-navy-teal — Live Index LTP */}
        <div className="hero-navy-teal p-5 text-white flex flex-col justify-between min-h-[146px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              {market.symbol || 'INDEX SPOT'}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider border ${
                market.feedLive
                  ? 'bg-emerald-500/20 text-[#5eead4] border-teal-400/30'
                  : 'bg-red-500/20 text-red-200 border-red-400/30'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  market.feedLive ? 'bg-[#5eead4]' : 'bg-red-400'
                }`}
              />
              {market.feedLive ? 'LIVE FEED' : 'OFFLINE'}
            </span>
          </div>

          <div className="mt-3">
            <div className="text-3xl sm:text-[32px] font-bold font-mono-num tracking-tight text-white">
              {market.ltp > 0 ? formatNumber(market.ltp) : '—'}
            </div>
            <div className="mt-1.5 flex items-center gap-2 text-xs font-mono-num">
              <span
                className={`inline-flex items-center gap-1 font-semibold ${
                  marketUp ? 'text-[#5eead4]' : 'text-red-300'
                }`}
              >
                {marketUp ? (
                  <TrendingUp className="w-3.5 h-3.5" />
                ) : (
                  <TrendingDown className="w-3.5 h-3.5" />
                )}
                {market.ltp > 0
                  ? `${marketUp ? '+' : ''}${formatNumber(market.change)} (${
                      marketUp ? '+' : ''
                    }${market.changePct.toFixed(2)}%)`
                  : '0.00 (0.00%)'}
              </span>
              <span className="text-slate-400">vs Prev Close</span>
            </div>
          </div>
        </div>

        {/* Card 2: Light Surface Card — Total Unrealized MTM P&L */}
        <div className="surface-card p-5 flex flex-col justify-between min-h-[146px] border-t-2 border-t-teal-600/80">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Total Unrealized MTM P&amp;L
            </span>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200 font-mono-num">
              {positions.length} {positions.length === 1 ? 'Leg' : 'Legs'}
            </span>
          </div>

          <div className="mt-3">
            <div
              className={`text-3xl sm:text-[32px] font-bold font-mono-num tracking-tight ${
                computedUnrealizedMtm > 0
                  ? 'text-emerald-600'
                  : computedUnrealizedMtm < 0
                    ? 'text-red-600'
                    : 'text-slate-900'
              }`}
            >
              {formatINR(computedUnrealizedMtm, { signed: true })}
            </div>
            <div className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500 truncate">
              {uniqueOpenSymbols.length > 0 ? (
                <span className="font-mono-num font-medium text-slate-700 truncate">
                  {uniqueOpenSymbols.slice(0, 2).join(', ')}
                  {uniqueOpenSymbols.length > 2 ? ` +${uniqueOpenSymbols.length - 2}` : ''}
                </span>
              ) : (
                <span>No open legs across connected accounts</span>
              )}
            </div>
          </div>
        </div>

        {/* Card 3: Dark .hero-navy-teal — Realized Daily P&L */}
        <div className="hero-navy-teal p-5 text-white flex flex-col justify-between min-h-[146px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Realized Daily P&amp;L
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold font-mono-num bg-white/10 text-[#5eead4] border border-white/15">
              <Wallet className="w-3 h-3" />
              {connectedAccounts.length}/4 Zebu Connected
            </span>
          </div>

          <div className="mt-3">
            <div
              className={`text-3xl sm:text-[32px] font-bold font-mono-num tracking-tight ${
                strategy.realizedDailyPnl > 0
                  ? 'text-[#5eead4]'
                  : strategy.realizedDailyPnl < 0
                    ? 'text-red-300'
                    : 'text-white'
              }`}
            >
              {formatINR(strategy.realizedDailyPnl, { signed: true })}
            </div>
            <div className="mt-1.5 flex items-center justify-between text-xs text-slate-300">
              <span>Total Zebu Margin</span>
              <span className="font-mono-num font-semibold text-white">
                {formatINR(totalMargin)}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Row 2: 4 Strategy-Agnostic Status / Reference Metric Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {strategy.referenceMetrics.slice(0, 4).map((metric) => {
          const toneRing =
            metric.tone === 'emerald'
              ? 'text-emerald-600'
              : metric.tone === 'red'
                ? 'text-red-600'
                : metric.tone === 'amber'
                  ? 'text-amber-700'
                  : 'text-slate-900';
          return (
            <div
              key={metric.id}
              className="surface-card px-4 py-3.5 border-l-[3px] border-l-teal-600/70"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  {metric.label}
                </span>
                <Activity className="w-3.5 h-3.5 text-slate-400" />
              </div>
              <div className={`mt-1.5 text-lg font-bold font-mono-num ${toneRing}`}>
                {metric.value}
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5 truncate">{metric.sublabel}</p>
            </div>
          );
        })}
      </section>

      {/* Zero Hero Live Strategy Monitor (Independent NIFTY & SENSEX) */}
      <section className="surface-card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Zero Hero Live Strategy Monitor (NIFTY &amp; SENSEX)
            </h3>
            <p className="text-xs text-slate-500">
              Independent 14:30 reference capture, 1.75× triggers, winning side, SL, 2× cost-stop, and 3× target per index
            </p>
          </div>
          <span
            className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold ${
              zeroHeroLive.bootReconciled
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-amber-50 text-amber-700 border-amber-200'
            }`}
          >
            {zeroHeroLive.bootReconciled ? 'RECONCILED' : 'RECONCILIATION PENDING'}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[10px] font-bold uppercase tracking-wider text-slate-500 whitespace-nowrap">
                <th className="py-2.5 px-3">Index</th>
                <th className="py-2.5 px-3">Expiry</th>
                <th className="py-2.5 px-3">CE Contract</th>
                <th className="py-2.5 px-3 text-right">CE Ref / Trig / LTP</th>
                <th className="py-2.5 px-3">PE Contract</th>
                <th className="py-2.5 px-3 text-right">PE Ref / Trig / LTP</th>
                <th className="py-2.5 px-3">Winning Side</th>
                <th className="py-2.5 px-3 text-right">Entry / SL / Cost / Tgt</th>
                <th className="py-2.5 px-3">Current Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {([zeroHeroLive.NIFTY, zeroHeroLive.SENSEX] as const).map((row) => (
                <tr key={row.index} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-3 font-bold text-slate-900">{row.index}</td>
                  <td className="py-3 px-3 font-mono-num text-slate-700 whitespace-nowrap">
                    {row.expiryDate || '—'}
                  </td>
                  <td className="py-3 px-3 font-mono-num text-slate-800 whitespace-nowrap">
                    {row.ceContract || '—'}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num whitespace-nowrap">
                    <span className="text-slate-600">{row.ceReference ?? '—'}</span>
                    {' / '}
                    <span className="font-semibold text-teal-700">{row.ceTrigger ?? '—'}</span>
                    {' / '}
                    <span className="font-bold text-slate-900">{row.ceLtp ?? '—'}</span>
                  </td>
                  <td className="py-3 px-3 font-mono-num text-slate-800 whitespace-nowrap">
                    {row.peContract || '—'}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num whitespace-nowrap">
                    <span className="text-slate-600">{row.peReference ?? '—'}</span>
                    {' / '}
                    <span className="font-semibold text-teal-700">{row.peTrigger ?? '—'}</span>
                    {' / '}
                    <span className="font-bold text-slate-900">{row.peLtp ?? '—'}</span>
                  </td>
                  <td className="py-3 px-3 font-mono-num font-bold">
                    {row.winningSide ? (
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {row.winningSide}
                      </span>
                    ) : (
                      <span className="text-slate-400">Pending</span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-num text-[11px] whitespace-nowrap">
                    {row.entryPrice ? (
                      <span>
                        ₹{row.entryPrice} / <span className="text-red-600">₹{row.initialSl}</span> /{' '}
                        <span className="text-amber-700">
                          {row.costStopActivated ? `₹${row.entryPrice}` : '—'}
                        </span>{' '}
                        / <span className="text-emerald-600">₹{row.targetPrice}</span>
                      </span>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                  <td className="py-3 px-3">
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[10px] font-bold font-mono-num text-slate-700 whitespace-nowrap">
                      {row.state}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Multi-Leg / Positions Monitor Box */}
      <section className="surface-card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Multi-Leg / Positions Monitor
            </h3>
            <p className="text-xs text-slate-500">
              Live open legs synchronized across all connected Zebu accounts (Acc 1–4)
            </p>
          </div>
          <span className="text-xs font-mono-num font-semibold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700">
            {positions.length} Active {positions.length === 1 ? 'Leg' : 'Legs'}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-2.5 px-4">Account</th>
                <th className="py-2.5 px-4">Contract</th>
                <th className="py-2.5 px-4">Strike</th>
                <th className="py-2.5 px-4 text-right">Qty / Lots</th>
                <th className="py-2.5 px-4 text-right">Avg Entry</th>
                <th className="py-2.5 px-4 text-right">Live LTP</th>
                <th className="py-2.5 px-4">Active Risk / SL</th>
                <th className="py-2.5 px-4 text-right">Unrealized P&amp;L</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {positions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 px-4 text-center text-slate-400">
                    No open multi-leg positions. Open legs will stream here automatically when active.
                  </td>
                </tr>
              ) : (
                positions.map((pos) => (
                  <tr key={pos.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-2.5 px-4">
                      <AccountBadge slot={pos.accountSlot} />
                    </td>
                    <td className="py-2.5 px-4 font-mono-num font-semibold text-slate-900">
                      <span
                        className={`mr-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          pos.side === 'BUY'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-red-50 text-red-600'
                        }`}
                      >
                        {pos.side}
                      </span>
                      {pos.contract}
                    </td>
                    <td className="py-2.5 px-4 font-mono-num text-slate-700">{pos.strike}</td>
                    <td className="py-2.5 px-4 text-right font-mono-num text-slate-800">
                      {pos.qty}{' '}
                      <span className="text-slate-400">({pos.lots}L)</span>
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-num text-slate-800">
                      {formatNumber(pos.avgEntry)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-num font-semibold text-slate-900">
                      {formatNumber(pos.liveLtp)}
                    </td>
                    <td className="py-2.5 px-4">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[11px] font-mono-num text-slate-600">
                        {pos.activeSlDisplay || pos.activeRiskLabel || 'Strategy Risk Slot'}
                      </span>
                    </td>
                    <td
                      className={`py-2.5 px-4 text-right font-mono-num font-bold ${
                        pos.unrealizedPnl > 0
                          ? 'text-emerald-600'
                          : pos.unrealizedPnl < 0
                            ? 'text-red-600'
                            : 'text-slate-700'
                      }`}
                    >
                      {formatINR(pos.unrealizedPnl, { signed: true })}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Main 12-Column Split Below */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left (lg:col-span-8): Candlestick Chart + Execution & Audit Logs */}
        <div className="lg:col-span-8 space-y-5">
          {/* Index & Option Chart Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white border border-slate-200">
              {(['NIFTY', 'SENSEX'] as const).map((idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setChartIndex(idx)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    chartIndex === idx ? 'pill-navy-teal text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {idx}
                </button>
              ))}
            </div>
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white border border-slate-200">
              {(['UNDERLYING', 'CE', 'PE'] as const).map((inst) => (
                <button
                  key={inst}
                  type="button"
                  onClick={() => setChartInstrument(inst)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    chartInstrument === inst
                      ? 'pill-navy-teal text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {inst === 'UNDERLYING' ? 'Underlying Index' : `Selected ${inst}`}
                </button>
              ))}
            </div>
          </div>

          <CandleChart
            symbol={
              chartInstrument === 'UNDERLYING'
                ? `${chartIndex} SPOT`
                : chartInstrument === 'CE'
                  ? zeroHeroLive[chartIndex].ceContract || `${chartIndex} CE`
                  : zeroHeroLive[chartIndex].peContract || `${chartIndex} PE`
            }
            candles={candles}
            latestCandle={latestCandle}
            priceLines={
              chartInstrument === 'CE' && zeroHeroLive[chartIndex].ceReference
                ? [
                    {
                      id: 'ce-ref',
                      price: zeroHeroLive[chartIndex].ceReference!,
                      title: 'CE 14:30 Ref',
                      color: '#64748b',
                    },
                    {
                      id: 'ce-trig',
                      price: zeroHeroLive[chartIndex].ceTrigger!,
                      title: 'CE 1.75x Trigger',
                      color: '#0d9488',
                    },
                    ...priceLines,
                  ]
                : chartInstrument === 'PE' && zeroHeroLive[chartIndex].peReference
                  ? [
                      {
                        id: 'pe-ref',
                        price: zeroHeroLive[chartIndex].peReference!,
                        title: 'PE 14:30 Ref',
                        color: '#64748b',
                      },
                      {
                        id: 'pe-trig',
                        price: zeroHeroLive[chartIndex].peTrigger!,
                        title: 'PE 1.75x Trigger',
                        color: '#0d9488',
                      },
                      ...priceLines,
                    ]
                  : priceLines
            }
            markers={markers}
            feedLive={market.feedLive}
          />

          {/* Live Execution & Audit Logs */}
          <section className="surface-card p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <ScrollText className="w-4 h-4 text-slate-500" />
                <h3 className="text-sm font-bold text-slate-900">
                  Execution &amp; Audit Logs
                </h3>
              </div>
              <span className="text-[11px] font-mono-num text-slate-500">
                {logs.length} events
              </span>
            </div>

            <div className="max-h-72 overflow-y-auto rounded-xl border border-slate-200/80 bg-slate-50/50 divide-y divide-slate-100">
              {logs.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  Live execution, broker sync, and audit events will appear here in real time.
                </div>
              ) : (
                logs.map((entry) => (
                  <div
                    key={entry.id}
                    className="px-3.5 py-2.5 flex items-start gap-2.5 text-xs hover:bg-white/80 transition-colors"
                  >
                    <span className="font-mono-num text-[11px] text-slate-400 shrink-0 pt-0.5">
                      {entry.timestamp}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded border text-[10px] font-bold shrink-0 ${severityStyles[entry.severity]}`}
                    >
                      {entry.severity}
                    </span>
                    {entry.accountSlot && <AccountBadge slot={entry.accountSlot} />}
                    <span className="text-slate-700 leading-relaxed break-words">
                      <span className="font-semibold text-slate-900 mr-1.5">
                        [{entry.source}]
                      </span>
                      {entry.message}
                    </span>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        {/* Right (lg:col-span-4): Control & Safety Card + Live Open Positions Card */}
        <div className="lg:col-span-4 space-y-5">
          {/* Control & Safety Card */}
          <section className="surface-card p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Control &amp; Safety</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Strategy gate &amp; broker reconciliation controls
                </p>
              </div>
              <span
                className={`px-2 py-0.5 rounded-md border text-[10px] font-bold tracking-wide ${
                  strategy.entriesEnabled
                    ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                    : 'bg-amber-50 text-amber-700 border-amber-200'
                }`}
              >
                {strategy.entriesEnabled ? 'ENTRIES ON' : 'ENTRIES OFF'}
              </span>
            </div>

            {actionMessage && (
              <div
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${
                  actionMessage.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : 'bg-red-50 border-red-200 text-red-700'
                }`}
              >
                <span>{actionMessage.text}</span>
                <button
                  type="button"
                  onClick={() => setActionMessage(null)}
                  className="opacity-70 hover:opacity-100 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() =>
                  runControlAction('start', api.startStrategy, 'New entries enabled.')
                }
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors disabled:opacity-60 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Enable Entries</span>
              </button>

              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() =>
                  runControlAction('stop', api.stopStrategy, 'New entries disabled.')
                }
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold transition-colors disabled:opacity-60 cursor-pointer"
              >
                <Square className="w-3.5 h-3.5" />
                <span>Disable New Entries</span>
              </button>

              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() =>
                  runControlAction('reconcile', api.reconcileBroker, 'Broker reconciliation triggered.')
                }
                className="col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 text-xs font-bold transition-colors disabled:opacity-60 cursor-pointer"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${busyAction === 'reconcile' ? 'animate-spin' : ''}`}
                />
                <span>Reconcile Broker</span>
              </button>

              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() =>
                  runControlAction(
                    'emergency',
                    api.emergencyStop,
                    'Emergency stop executed across all connected accounts.'
                  )
                }
                className="col-span-2 inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-xs transition-colors disabled:opacity-60 cursor-pointer"
              >
                <OctagonAlert className="w-4 h-4" />
                <span>Emergency Stop (Square-Off &amp; Halt)</span>
              </button>
            </div>

            {/* Conditional Manual Signal Approval Box when LIVE_MANUAL */}
            {strategy.tradingMode === 'LIVE_MANUAL' && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-900">
                    <ShieldAlert className="w-4 h-4 text-amber-700" />
                    Manual Signal Approval
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                    LIVE MANUAL
                  </span>
                </div>

                {strategy.pendingManualSignal ? (
                  <div className="space-y-2.5">
                    <div className="rounded-lg bg-white border border-amber-200/80 p-2.5 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-mono-num font-bold text-slate-900">
                          {strategy.pendingManualSignal.action}{' '}
                          {strategy.pendingManualSignal.contract}
                        </span>
                        <span className="font-mono-num text-slate-600">
                          {strategy.pendingManualSignal.lots} Lots
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600">
                        {strategy.pendingManualSignal.summary}
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() =>
                          runControlAction(
                            'approve',
                            () => api.approveManualSignal(strategy.pendingManualSignal!.id),
                            'Manual signal approved.'
                          )
                        }
                        className="inline-flex items-center justify-center gap-1 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Approve</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() =>
                          runControlAction(
                            'reject',
                            () => api.rejectManualSignal(strategy.pendingManualSignal!.id),
                            'Manual signal rejected.'
                          )
                        }
                        className="inline-flex items-center justify-center gap-1 py-2 rounded-lg bg-white hover:bg-red-50 text-red-600 border border-red-200 text-xs font-bold cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-[11px] text-amber-800/90 leading-relaxed">
                    No pending manual signals. When your custom strategy emits a signal in{' '}
                    <span className="font-semibold">LIVE MANUAL</span> mode, it will appear here for
                    one-click approval or rejection.
                  </p>
                )}
              </div>
            )}
          </section>

          {/* Live Open Positions Card */}
          <section className="surface-card p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Live Open Positions</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Per-account position cards with direct square-off
                </p>
              </div>
              <span className="text-xs font-mono-num font-bold text-slate-700">
                {positions.length}
              </span>
            </div>

            {positions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 py-8 px-4 text-center">
                <AlertTriangle className="w-5 h-5 text-slate-300 mx-auto mb-1.5" />
                <p className="text-xs font-medium text-slate-500">No open positions</p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Active per-account positions will render here with instant close controls.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {positions.map((pos) => (
                  <div
                    key={pos.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <AccountBadge slot={pos.accountSlot} />
                        <span className="text-xs font-mono-num font-bold text-slate-900 truncate">
                          {pos.contract}
                        </span>
                      </div>
                      <span
                        className={`text-xs font-mono-num font-bold ${
                          pos.unrealizedPnl > 0
                            ? 'text-emerald-600'
                            : pos.unrealizedPnl < 0
                              ? 'text-red-600'
                              : 'text-slate-700'
                        }`}
                      >
                        {formatINR(pos.unrealizedPnl, { signed: true })}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-[11px] bg-white rounded-lg border border-slate-200/70 p-2">
                      <div>
                        <span className="block text-slate-400">Qty</span>
                        <span className="font-mono-num font-semibold text-slate-800">
                          {pos.qty}
                        </span>
                      </div>
                      <div>
                        <span className="block text-slate-400">Avg Entry</span>
                        <span className="font-mono-num font-semibold text-slate-800">
                          {formatNumber(pos.avgEntry)}
                        </span>
                      </div>
                      <div>
                        <span className="block text-slate-400">Live LTP</span>
                        <span className="font-mono-num font-semibold text-slate-900">
                          {formatNumber(pos.liveLtp)}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={closingPosId === pos.id}
                      onClick={() => handleClosePosition(pos.id, pos.accountSlot)}
                      className="w-full py-2 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold transition-colors disabled:opacity-60 cursor-pointer"
                    >
                      {closingPosId === pos.id ? 'Closing Position...' : 'Close Position'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
