import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ScrollText,
  ShieldAlert,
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
  const [selectedStrategyPill, setSelectedStrategyPill] = useState<'OVERVIEW' | 'NIFTY' | 'SENSEX'>(
    'OVERVIEW'
  );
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

  const combinedTodayPnl = strategy.realizedDailyPnl + computedUnrealizedMtm;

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

  const visibleMonitorRows =
    selectedStrategyPill === 'OVERVIEW'
      ? ([zeroHeroLive.NIFTY, zeroHeroLive.SENSEX] as const)
      : ([zeroHeroLive[selectedStrategyPill]] as const);

  return (
    <div className="space-y-8">
      {/* Top Action Bar: Strategy Selector Pills (Left) + Execution Controls (Right) */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-full bg-white border border-slate-200/90 shadow-xs">
          <button
            type="button"
            onClick={() => setSelectedStrategyPill('OVERVIEW')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
              selectedStrategyPill === 'OVERVIEW'
                ? 'bg-[#0b192c] text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Overview
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedStrategyPill('NIFTY');
              setChartIndex('NIFTY');
            }}
            className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              selectedStrategyPill === 'NIFTY'
                ? 'bg-[#0b192c] text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span>NIFTY Zero Hero</span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedStrategyPill('SENSEX');
              setChartIndex('SENSEX');
            }}
            className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              selectedStrategyPill === 'SENSEX'
                ? 'bg-[#0b192c] text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span>SENSEX Zero Hero</span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          </button>
        </div>

        {/* Right: Quick Safety & Execution Pill Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => runControlAction('start', api.startZeroHero, 'Live entries enabled.')}
            className="px-4 py-2 rounded-full border border-emerald-200 bg-white hover:bg-emerald-50 text-emerald-700 text-xs font-semibold transition-colors disabled:opacity-60 cursor-pointer"
          >
            Enable Entries
          </button>
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => runControlAction('stop', api.stopZeroHero, 'New entries disabled.')}
            className="px-4 py-2 rounded-full border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold transition-colors disabled:opacity-60 cursor-pointer"
          >
            Disable Entries
          </button>
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() =>
              runControlAction('reconcile', api.reconcileZeroHero, 'Broker reconciliation complete.')
            }
            className="px-5 py-2 rounded-full bg-[#0b192c] hover:bg-[#132945] text-white text-xs font-bold transition-colors disabled:opacity-60 cursor-pointer"
          >
            Reconcile
          </button>
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() =>
              runControlAction(
                'emergency',
                api.emergencyStopZeroHero,
                'Emergency stop executed across all connected accounts.'
              )
            }
            className="px-5 py-2 rounded-full bg-[#e11d48] hover:bg-[#be123c] text-white text-xs font-bold shadow-xs transition-colors disabled:opacity-60 cursor-pointer"
          >
            Emergency Stop
          </button>
        </div>
      </div>

      {/* Action Feedback Toast */}
      {actionMessage && (
        <div
          className={`flex items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-xs font-semibold ${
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
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Row 1: 3 Spacious Deep Navy-Teal Hero KPI Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Card 1: LIVE ZEBU MARGIN */}
        <div className="hero-navy-teal p-6 text-white flex flex-col justify-between min-h-[162px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-300">
              LIVE ZEBU MARGIN
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase ${
                connectedAccounts.length > 0
                  ? 'bg-emerald-500/20 text-[#34d399] border border-emerald-400/25'
                  : 'bg-red-500/20 text-red-300 border border-red-400/25'
              }`}
            >
              {connectedAccounts.length > 0 ? 'CONNECTED' : 'OFFLINE'}
            </span>
          </div>

          <div className="my-3 text-3xl sm:text-[34px] font-extrabold font-mono-num tracking-tight text-white">
            {formatINR(totalMargin)}
          </div>

          <div className="text-xs text-slate-300 flex flex-wrap items-center gap-1.5">
            <span>Mode: {strategy.tradingMode === 'LIVE_AUTO' ? 'LIVE AUTO' : 'LIVE MANUAL'}</span>
            <span>·</span>
            <span className={strategy.entriesEnabled ? 'text-[#34d399] font-semibold' : 'text-amber-300 font-semibold'}>
              {strategy.entriesEnabled ? 'Entries ENABLED' : 'Entries PAUSED'}
            </span>
          </div>
        </div>

        {/* Card 2: OVERALL TODAY'S P&L */}
        <div className="hero-navy-teal p-6 text-white flex flex-col justify-between min-h-[162px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-300">
              OVERALL TODAY&apos;S P&amp;L ({positions.length} OPEN)
            </span>
          </div>

          <div
            className={`my-3 text-3xl sm:text-[34px] font-extrabold font-mono-num tracking-tight ${
              combinedTodayPnl > 0
                ? 'text-[#10e59a]'
                : combinedTodayPnl < 0
                  ? 'text-red-400'
                  : 'text-white'
            }`}
          >
            {formatINR(combinedTodayPnl)}
          </div>

          <div className="text-xs text-slate-300 font-mono-num flex flex-wrap items-center gap-1.5">
            <span>Unrealized: {formatINR(computedUnrealizedMtm)}</span>
            <span>·</span>
            <span className="text-[#34d399]">
              Realized: {formatINR(strategy.realizedDailyPnl)}
            </span>
          </div>
        </div>

        {/* Card 3: MARKET STREAM & DESK */}
        <div className="hero-navy-teal p-6 text-white flex flex-col justify-between min-h-[162px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-300">
              MARKET STREAM &amp; DESK
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase ${
                market.feedLive
                  ? 'bg-emerald-500/20 text-[#34d399] border border-emerald-400/25'
                  : 'bg-rose-500/20 text-rose-300 border border-rose-400/25'
              }`}
            >
              {market.feedLive ? 'LIVE' : 'STALE'}
            </span>
          </div>

          <div className="my-3 flex items-baseline gap-2.5">
            <span className="text-3xl sm:text-[34px] font-extrabold font-mono-num tracking-tight text-white">
              {connectedAccounts.length} / 4
            </span>
            <span className="text-sm font-semibold text-slate-300">Accounts Active</span>
          </div>

          <div className="text-xs text-[#34d399] font-medium">
            24/7 Autonomous Server Engine · Runs even if browser closes
          </div>
        </div>
      </section>

      {/* Section: LIVE INDEX MARKETS — SENSEX & NIFTY 50 Real-Time Telemetry */}
      <section className="space-y-4">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">
            LIVE INDEX MARKETS
          </div>
          <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-[#0b192c] mt-0.5">
            SENSEX &amp; NIFTY 50 Real-Time Telemetry
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* SENSEX Spot & Zero Hero Telemetry Card */}
          <div className="hero-navy-teal p-6 text-white space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                  BSE SPOT INDEX
                </div>
                <div className="flex items-center gap-2.5 mt-1">
                  <span className="text-xl font-extrabold tracking-tight text-white">SENSEX</span>
                  <span className="px-2 py-0.5 rounded-md bg-white/10 border border-white/10 text-[10px] font-mono-num text-slate-300">
                    BSE|1
                  </span>
                </div>
              </div>

              <div className="text-right">
                <div className="text-2xl sm:text-[28px] font-extrabold font-mono-num text-white">
                  {market.sensex && market.sensex.ltp > 0
                    ? formatINR(market.sensex.ltp)
                    : '—'}
                </div>
                <div className="text-xs text-slate-300 mt-0.5 font-mono-num">
                  Expiry: {zeroHeroLive.SENSEX.expiryDate || 'Pending Calendar'}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3.5">
              <div className="hero-inner-box p-3.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  14:30 CE REF / TRIG
                </div>
                <div className="mt-1.5 text-sm font-bold font-mono-num text-[#34d399]">
                  {zeroHeroLive.SENSEX.ceReference !== null
                    ? `₹${zeroHeroLive.SENSEX.ceReference} → ₹${zeroHeroLive.SENSEX.ceTrigger}`
                    : '₹60 Target Ref'}
                </div>
              </div>
              <div className="hero-inner-box p-3.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  14:30 PE REF / TRIG
                </div>
                <div className="mt-1.5 text-sm font-bold font-mono-num text-rose-400">
                  {zeroHeroLive.SENSEX.peReference !== null
                    ? `₹${zeroHeroLive.SENSEX.peReference} → ₹${zeroHeroLive.SENSEX.peTrigger}`
                    : '₹60 Target Ref'}
                </div>
              </div>
              <div className="hero-inner-box p-3.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  ENGINE STATE
                </div>
                <div className="mt-1.5 text-xs font-bold font-mono-num text-white truncate">
                  {zeroHeroLive.SENSEX.state}
                </div>
              </div>
            </div>
          </div>

          {/* NIFTY 50 Spot & Zero Hero Telemetry Card */}
          <div className="hero-navy-teal p-6 text-white space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                  NSE SPOT INDEX
                </div>
                <div className="flex items-center gap-2.5 mt-1">
                  <span className="text-xl font-extrabold tracking-tight text-white">NIFTY 50</span>
                  <span className="px-2 py-0.5 rounded-md bg-white/10 border border-white/10 text-[10px] font-mono-num text-slate-300">
                    NSE|26000
                  </span>
                </div>
              </div>

              <div className="text-right">
                <div className="text-2xl sm:text-[28px] font-extrabold font-mono-num text-white">
                  {(market.nifty?.ltp ?? market.ltp) > 0
                    ? formatINR(market.nifty?.ltp ?? market.ltp)
                    : '—'}
                </div>
                <div className="text-xs text-[#34d399] mt-0.5 font-medium">
                  14:30 IST Observation · 15:05 Deadline
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3.5">
              <div className="hero-inner-box p-3.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  14:30 CE REF / TRIG
                </div>
                <div className="mt-1.5 text-sm font-bold font-mono-num text-[#34d399]">
                  {zeroHeroLive.NIFTY.ceReference !== null
                    ? `₹${zeroHeroLive.NIFTY.ceReference} → ₹${zeroHeroLive.NIFTY.ceTrigger}`
                    : '₹20 Target Ref'}
                </div>
              </div>
              <div className="hero-inner-box p-3.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  14:30 PE REF / TRIG
                </div>
                <div className="mt-1.5 text-sm font-bold font-mono-num text-rose-400">
                  {zeroHeroLive.NIFTY.peReference !== null
                    ? `₹${zeroHeroLive.NIFTY.peReference} → ₹${zeroHeroLive.NIFTY.peTrigger}`
                    : '₹20 Target Ref'}
                </div>
              </div>
              <div className="hero-inner-box p-3.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  ENGINE STATE
                </div>
                <div className="mt-1.5 text-xs font-bold font-mono-num text-white truncate">
                  {zeroHeroLive.NIFTY.state}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section: ACTIVE STRATEGIES — Zero Hero Monitor, Positions & 1-Minute Chart */}
      <section className="space-y-6">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">
            ACTIVE STRATEGIES
          </div>
          <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-[#0b192c] mt-0.5">
            Zero Hero Live Strategy Monitor &amp; 1-Minute Chart
          </h2>
        </div>

        {/* Zero Hero Live Strategy Monitor Table */}
        <div className="surface-card overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#0b192c]">
                Zero Hero Live Strategy Monitor (NIFTY &amp; SENSEX)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Independent 14:30 reference capture, 1.75× triggers, winning side, SL, 2× cost-stop, and 3× target
              </p>
            </div>
            <span
              className={`px-3 py-1 rounded-full border text-[11px] font-bold ${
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
                <tr className="bg-slate-50/90 border-b border-slate-200/80 text-[10px] font-bold uppercase tracking-wider text-slate-500 whitespace-nowrap">
                  <th className="py-3 px-4">Index</th>
                  <th className="py-3 px-4">Expiry</th>
                  <th className="py-3 px-4">CE Contract</th>
                  <th className="py-3 px-4 text-right">CE Ref / Trig / LTP</th>
                  <th className="py-3 px-4">PE Contract</th>
                  <th className="py-3 px-4 text-right">PE Ref / Trig / LTP</th>
                  <th className="py-3 px-4">Winning Side</th>
                  <th className="py-3 px-4 text-right">Entry / SL / Cost / Tgt</th>
                  <th className="py-3 px-4">Current Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleMonitorRows.map((row) => (
                  <tr key={row.index} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-[#0b192c]">{row.index}</td>
                    <td className="py-3.5 px-4 font-mono-num text-slate-700 whitespace-nowrap">
                      {row.expiryDate || '—'}
                    </td>
                    <td className="py-3.5 px-4 font-mono-num text-slate-800 whitespace-nowrap">
                      {row.ceContract || '—'}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-num whitespace-nowrap">
                      <span className="text-slate-600">{row.ceReference ?? '—'}</span>
                      {' / '}
                      <span className="font-semibold text-teal-700">{row.ceTrigger ?? '—'}</span>
                      {' / '}
                      <span className="font-bold text-slate-900">{row.ceLtp ?? '—'}</span>
                    </td>
                    <td className="py-3.5 px-4 font-mono-num text-slate-800 whitespace-nowrap">
                      {row.peContract || '—'}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-num whitespace-nowrap">
                      <span className="text-slate-600">{row.peReference ?? '—'}</span>
                      {' / '}
                      <span className="font-semibold text-teal-700">{row.peTrigger ?? '—'}</span>
                      {' / '}
                      <span className="font-bold text-slate-900">{row.peLtp ?? '—'}</span>
                    </td>
                    <td className="py-3.5 px-4 font-mono-num font-bold">
                      {row.winningSide ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {row.winningSide}
                        </span>
                      ) : (
                        <span className="text-slate-400">Pending</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-num text-[11px] whitespace-nowrap">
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
                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-[10px] font-bold font-mono-num text-slate-700 whitespace-nowrap">
                        {row.state}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Multi-Leg / 4-Account Positions Monitor */}
        <div className="surface-card overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#0b192c]">
                Parallel Account Positions Monitor (Acc 1–4)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Live open legs synchronized across all connected Zebu accounts
              </p>
            </div>
            <span className="text-xs font-mono-num font-semibold px-3 py-1 rounded-full bg-slate-100 text-slate-700">
              {positions.length} Active {positions.length === 1 ? 'Leg' : 'Legs'}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/90 border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Account</th>
                  <th className="py-3 px-4">Contract</th>
                  <th className="py-3 px-4">Strike</th>
                  <th className="py-3 px-4 text-right">Qty / Lots</th>
                  <th className="py-3 px-4 text-right">Avg Entry</th>
                  <th className="py-3 px-4 text-right">Live LTP</th>
                  <th className="py-3 px-4">Active SL / Target</th>
                  <th className="py-3 px-4 text-right">Unrealized P&amp;L</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {positions.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 px-4 text-center text-slate-400">
                      No open positions across connected accounts. Active legs will appear here automatically.
                    </td>
                  </tr>
                ) : (
                  positions.map((pos) => (
                    <tr key={pos.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4">
                        <AccountBadge slot={pos.accountSlot} />
                      </td>
                      <td className="py-3 px-4 font-mono-num font-semibold text-slate-900">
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
                      <td className="py-3 px-4 font-mono-num text-slate-700">{pos.strike}</td>
                      <td className="py-3 px-4 text-right font-mono-num text-slate-800">
                        {pos.qty} <span className="text-slate-400">({pos.lots}L)</span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num text-slate-800">
                        {formatNumber(pos.avgEntry)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num font-semibold text-slate-900">
                        {formatNumber(pos.liveLtp)}
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-[11px] font-mono-num text-slate-700">
                          {pos.activeSlDisplay || pos.activeRiskLabel}
                        </span>
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono-num font-bold ${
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
        </div>

        {/* Main 12-Column Split: Chart + Audit Logs (Left) & Manual Approval + Open Position Cards (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-6">
            {/* Index & Option Chart Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-1 p-1 rounded-full bg-white border border-slate-200 shadow-xs">
                {(['NIFTY', 'SENSEX'] as const).map((idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setChartIndex(idx)}
                    className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                      chartIndex === idx
                        ? 'bg-[#0b192c] text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {idx}
                  </button>
                ))}
              </div>
              <div className="inline-flex items-center gap-1 p-1 rounded-full bg-white border border-slate-200 shadow-xs">
                {(['UNDERLYING', 'CE', 'PE'] as const).map((inst) => (
                  <button
                    key={inst}
                    type="button"
                    onClick={() => setChartInstrument(inst)}
                    className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                      chartInstrument === inst
                        ? 'bg-[#0b192c] text-white'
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

            {/* Execution & Audit Logs */}
            <section className="surface-card p-6">
              <div className="flex items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2">
                  <ScrollText className="w-4 h-4 text-slate-500" />
                  <h3 className="text-sm font-bold text-[#0b192c]">
                    Execution &amp; Audit Logs
                  </h3>
                </div>
                <span className="text-[11px] font-mono-num text-slate-500">
                  {logs.length} events
                </span>
              </div>

              <div className="max-h-72 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50/50 divide-y divide-slate-100">
                {logs.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-400">
                    Live execution, broker sync, and audit events will stream here in real time.
                  </div>
                ) : (
                  logs.map((entry) => (
                    <div
                      key={entry.id}
                      className="px-4 py-3 flex items-start gap-2.5 text-xs hover:bg-white/90 transition-colors"
                    >
                      <span className="font-mono-num text-[11px] text-slate-400 shrink-0 pt-0.5">
                        {entry.timestamp}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full border text-[10px] font-bold shrink-0 ${severityStyles[entry.severity]}`}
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

          {/* Right Column: Manual Signal Approval + Live Open Position Cards */}
          <div className="lg:col-span-4 space-y-6">
            {strategy.tradingMode === 'LIVE_MANUAL' && (
              <section className="surface-card p-6 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-sm font-bold text-[#0b192c]">
                    <ShieldAlert className="w-4 h-4 text-amber-600" />
                    Manual Signal Approval
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700">
                    LIVE MANUAL
                  </span>
                </div>

                {strategy.pendingManualSignal ? (
                  <div className="space-y-3">
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs space-y-1">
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
                    <div className="grid grid-cols-2 gap-2.5">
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
                        className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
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
                        className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-full bg-white hover:bg-red-50 text-red-600 border border-red-200 text-xs font-bold cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 leading-relaxed">
                    No pending signals. Qualifying Zero Hero signals in{' '}
                    <span className="font-semibold text-slate-700">LIVE MANUAL</span> mode appear
                    here for one-click approval.
                  </p>
                )}
              </section>
            )}

            <section className="surface-card p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#0b192c]">Live Open Positions</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Per-account direct square-off cards
                  </p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-xs font-mono-num font-bold text-slate-700">
                  {positions.length}
                </span>
              </div>

              {positions.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 py-10 px-4 text-center">
                  <AlertTriangle className="w-5 h-5 text-slate-300 mx-auto mb-2" />
                  <p className="text-xs font-semibold text-slate-500">No open positions</p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Active per-account positions will render here with instant close controls.
                  </p>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {positions.map((pos) => (
                    <div
                      key={pos.id}
                      className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-3"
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

                      <div className="grid grid-cols-3 gap-2 text-[11px] bg-white rounded-xl border border-slate-200/80 p-2.5">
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
                        className="w-full py-2.5 rounded-full border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold transition-colors disabled:opacity-60 cursor-pointer"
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
      </section>
    </div>
  );
};
