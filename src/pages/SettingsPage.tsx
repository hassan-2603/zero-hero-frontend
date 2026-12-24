import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Cpu,
  Lock,
  RefreshCw,
  Save,
  Shield,
  Sliders,
  Unlock,
} from 'lucide-react';
import { LiveAutoConfirmModal } from '../components/LiveAutoConfirmModal';
import { AccountBadge } from '../components/ui/Badges';
import { api } from '../services/api';
import type {
  CapitalConfig,
  CapitalPreviewRow,
  CapitalSizingMode,
  ExecutionConfig,
  OrderExecutionPolicy,
  TradingMode,
  ZebuAccountStatus,
} from '../types/trading';
import { formatINR } from '../utils/format';

interface SettingsPageProps {
  zebuAccounts: ZebuAccountStatus[];
  onRefreshSnapshot: () => Promise<void>;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  zebuAccounts,
  onRefreshSnapshot,
}) => {
  // Capital & Position Size state
  const [sizingMode, setSizingMode] = useState<CapitalSizingMode>('FIXED_LOTS');
  const [capitalUsedPct, setCapitalUsedPct] = useState<number>(50);
  const [fixedLots, setFixedLots] = useState<number>(1);
  const [capitalConfirmed, setCapitalConfirmed] = useState<boolean>(false);
  const [sessionLocked, setSessionLocked] = useState<boolean>(false);
  const [sessionLockReason, setSessionLockReason] = useState<string | null>(null);
  const [previewRows, setPreviewRows] = useState<CapitalPreviewRow[]>([]);
  const [previewing, setPreviewing] = useState(false);
  const [savingCapital, setSavingCapital] = useState(false);

  // Execution Configuration state
  const [savedTradingMode, setSavedTradingMode] = useState<TradingMode>('LIVE_MANUAL');
  const [tradingMode, setTradingMode] = useState<TradingMode>('LIVE_MANUAL');
  const [lotSize, setLotSize] = useState<number>(65);
  const [niftyLotSize, setNiftyLotSize] = useState<number | null>(null);
  const [sensexLotSize, setSensexLotSize] = useState<number | null>(null);
  const [niftyNextExpiry, setNiftyNextExpiry] = useState<string | null>(null);
  const [sensexNextExpiry, setSensexNextExpiry] = useState<string | null>(null);
  const [lotSizeSource, setLotSizeSource] = useState<string>('AWAITING_BROKER_SYNC');
  const [lotSizeConfirmed, setLotSizeConfirmed] = useState<boolean>(false);
  const [orderPolicy, setOrderPolicy] = useState<OrderExecutionPolicy>('MARKET');
  const [savingExec, setSavingExec] = useState(false);
  const [liveAutoModalOpen, setLiveAutoModalOpen] = useState(false);

  // Zero Hero Execution Configuration state
  const [zhParticipating, setZhParticipating] = useState<Array<1 | 2 | 3 | 4>>([1, 2, 3, 4]);
  const [zhMaxStalenessMs, setZhMaxStalenessMs] = useState<number>(5000);
  const [zhRequireReconcile, setZhRequireReconcile] = useState<boolean>(true);
  const [zhExecutionMode, setZhExecutionMode] = useState<'LIVE_MANUAL' | 'LIVE_AUTO'>(
    'LIVE_MANUAL'
  );
  const [savingZh, setSavingZh] = useState(false);

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    const loadConfigs = async () => {
      try {
        const cap: CapitalConfig = await api.getCapitalConfig();
        setSizingMode(cap.sizingMode === 'FIXED_LOTS' ? 'FIXED_LOTS' : 'CAPITAL_PCT');
        setCapitalUsedPct(cap.capitalUsedPct);
        setFixedLots(cap.fixedLots);
        setCapitalConfirmed(cap.confirmed);
        setSessionLocked(cap.sessionLocked);
        setSessionLockReason(cap.sessionLockReason ?? null);
        setPreviewRows(cap.previewRows ?? []);
      } catch {
        // Fallback preview derived from currently known accounts when backend is offline
        setPreviewRows(
          zebuAccounts.map((a) => ({
            accountSlot: a.accountSlot,
            connected: a.connected,
            availableMargin: a.availableMargin,
            allocatedCapital: 0,
            computedLots: 0,
            computedQty: 0,
          }))
        );
      }

      try {
        const exec: ExecutionConfig = await api.getExecutionConfig();
        setSavedTradingMode(exec.tradingMode);
        setTradingMode(exec.tradingMode);
        setLotSize(exec.lotSize);
        setNiftyLotSize(exec.niftyLotSize ?? null);
        setSensexLotSize(exec.sensexLotSize ?? null);
        setNiftyNextExpiry(exec.niftyNextExpiry ?? null);
        setSensexNextExpiry(exec.sensexNextExpiry ?? null);
        setLotSizeSource(exec.lotSizeSource ?? 'AWAITING_BROKER_SYNC');
        setLotSizeConfirmed(exec.lotSizeConfirmed);
        setOrderPolicy(exec.orderPolicy);
      } catch {
        // Keep defaults
      }

      try {
        const zh = await api.getZeroHeroConfig();
        setZhParticipating(zh.participatingAccounts);
        setZhMaxStalenessMs(zh.maxQuoteStalenessMs);
        setZhRequireReconcile(zh.requireReconciledOnBoot);
        setZhExecutionMode(zh.executionMode);
      } catch {
        // Keep safe defaults (PAPER)
      }
    };

    void loadConfigs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePreviewCapital = async () => {
    setPreviewing(true);
    setFeedback(null);
    try {
      const res = await api.previewCapitalSizing({
        sizingMode,
        capitalUsedPct,
        fixedLots,
      });
      setPreviewRows(res.previewRows ?? []);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to preview capital sizing.',
      });
    } finally {
      setPreviewing(false);
    }
  };

  const handleSaveCapital = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!capitalConfirmed) {
      setFeedback({
        type: 'error',
        text: 'Please check the explicit confirmation checkbox before saving capital sizing.',
      });
      return;
    }

    setSavingCapital(true);
    try {
      const updated = await api.updateCapitalConfig({
        sizingMode,
        capitalUsedPct,
        fixedLots,
        confirmed: capitalConfirmed,
      });
      setSessionLocked(updated.sessionLocked);
      setSessionLockReason(updated.sessionLockReason ?? null);
      if (Array.isArray(updated.previewRows)) {
        setPreviewRows(updated.previewRows);
      }
      setFeedback({ type: 'success', text: 'Capital & position sizing configuration saved.' });
      await onRefreshSnapshot();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to save capital configuration.',
      });
    } finally {
      setSavingCapital(false);
    }
  };

  const commitExecutionSave = async (targetMode: TradingMode) => {
    setSavingExec(true);
    setFeedback(null);
    try {
      const updated = await api.updateExecutionConfig({
        tradingMode: targetMode,
        lotSize,
        lotSizeConfirmed,
        orderPolicy,
      });
      setSavedTradingMode(updated.tradingMode);
      setTradingMode(updated.tradingMode);
      setFeedback({
        type: 'success',
        text: `Execution configuration saved (${
          updated.tradingMode === 'LIVE_AUTO' ? 'LIVE AUTO' : 'LIVE MANUAL'
        }).`,
      });
      await onRefreshSnapshot();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to save execution configuration.',
      });
    } finally {
      setSavingExec(false);
    }
  };

  const handleSaveExecutionClick = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!lotSizeConfirmed) {
      setFeedback({
        type: 'error',
        text: 'Please confirm the instrument lot size before saving execution settings.',
      });
      return;
    }
    if (tradingMode === 'LIVE_AUTO' && savedTradingMode !== 'LIVE_AUTO') {
      setLiveAutoModalOpen(true);
      return;
    }
    void commitExecutionSave(tradingMode);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {feedback && (
        <div
          className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Panel 1: Capital & Position Size */}
      <section className="surface-card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl pill-navy-teal flex items-center justify-center">
              <Sliders className="w-4 h-4 text-[#5eead4]" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Capital &amp; Position Size</h2>
              <p className="text-xs text-slate-500">
                Configure per-account capital allocation or fixed lots and preview live balance
                sizing
              </p>
            </div>
          </div>

          {/* Session-Lock Indicator */}
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold ${
              sessionLocked
                ? 'bg-amber-50 text-amber-700 border-amber-200'
                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
            }`}
          >
            {sessionLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
            <span>{sessionLocked ? 'SESSION LOCKED' : 'EDITABLE'}</span>
          </span>
        </div>

        {sessionLocked && sessionLockReason && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
            {sessionLockReason}
          </div>
        )}

        <form onSubmit={handleSaveCapital} className="mt-5 space-y-5">
          {/* Mode Switch + Input */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Sizing Mode
              </label>
              <div className="inline-flex w-full p-1 rounded-xl bg-slate-100 border border-slate-200/80">
                <button
                  type="button"
                  disabled={sessionLocked}
                  onClick={() => setSizingMode('CAPITAL_PCT')}
                  className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer disabled:opacity-50 ${
                    sizingMode === 'CAPITAL_PCT'
                      ? 'pill-navy-teal text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Capital Used %
                </button>
                <button
                  type="button"
                  disabled={sessionLocked}
                  onClick={() => setSizingMode('FIXED_LOTS')}
                  className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer disabled:opacity-50 ${
                    sizingMode === 'FIXED_LOTS'
                      ? 'pill-navy-teal text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Fixed Lots
                </button>
              </div>
            </div>

            <div>
              {sizingMode === 'CAPITAL_PCT' ? (
                <>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Capital Used (%)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    step={1}
                    disabled={sessionLocked}
                    value={capitalUsedPct}
                    onChange={(e) => setCapitalUsedPct(Number(e.target.value))}
                    className="terminal-input w-full px-3 py-2 text-sm font-mono-num"
                  />
                </>
              ) : (
                <>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Fixed Lots per Account
                  </label>
                  <input
                    type="number"
                    min={1}
                    step={1}
                    disabled={sessionLocked}
                    value={fixedLots}
                    onChange={(e) => setFixedLots(Number(e.target.value))}
                    className="terminal-input w-full px-3 py-2 text-sm font-mono-num"
                  />
                </>
              )}
            </div>
          </div>

          {/* Live Balance Preview Table */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Live Balance &amp; Allocation Preview
              </h3>
              <button
                type="button"
                onClick={handlePreviewCapital}
                disabled={previewing}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${previewing ? 'animate-spin' : ''}`} />
                <span>Refresh Preview</span>
              </button>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200/80">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-2.5 px-3.5">Account</th>
                    <th className="py-2.5 px-3.5">Status</th>
                    <th className="py-2.5 px-3.5 text-right">Available Margin</th>
                    <th className="py-2.5 px-3.5 text-right">Allocated Capital</th>
                    <th className="py-2.5 px-3.5 text-right">Computed Lots / Qty</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {previewRows.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-slate-400">
                        Click &ldquo;Refresh Preview&rdquo; to calculate sizing across connected
                        Zebu accounts.
                      </td>
                    </tr>
                  ) : (
                    previewRows.map((row) => (
                      <tr key={row.accountSlot} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-3.5">
                          <AccountBadge slot={row.accountSlot} />
                        </td>
                        <td className="py-2.5 px-3.5">
                          <span
                            className={`px-2 py-0.5 rounded border text-[10px] font-bold ${
                              row.connected
                                ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                                : 'bg-red-50 text-red-600 border-red-200'
                            }`}
                          >
                            {row.connected ? 'CONNECTED' : 'OFFLINE'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-mono-num text-slate-800">
                          {formatINR(row.availableMargin)}
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-mono-num font-semibold text-slate-900">
                          {formatINR(row.allocatedCapital)}
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-mono-num font-bold text-teal-700">
                          {row.computedLots}L ({row.computedQty})
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Explicit Confirmation Checkbox */}
          <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 cursor-pointer">
            <input
              type="checkbox"
              disabled={sessionLocked}
              checked={capitalConfirmed}
              onChange={(e) => setCapitalConfirmed(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
            />
            <span className="text-xs text-slate-700 leading-relaxed">
              I explicitly confirm the capital allocation and position sizing parameters above for
              parallel execution across all enabled Zebu accounts.
            </span>
          </label>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={sessionLocked || savingCapital || !capitalConfirmed}
              className="pill-navy-teal inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5 text-[#5eead4]" />
              <span>{savingCapital ? 'Saving...' : 'Save Capital Configuration'}</span>
            </button>
          </div>
        </form>
      </section>

      {/* Panel 2: Execution Configuration Card */}
      <section className="surface-card p-5 sm:p-6">
        <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
          <div className="w-9 h-9 rounded-xl pill-navy-teal flex items-center justify-center">
            <Shield className="w-4 h-4 text-[#5eead4]" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">Execution Configuration</h2>
            <p className="text-xs text-slate-500">
              Control live routing mode, lot size verification, and order execution policy
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveExecutionClick} className="mt-5 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Trading Mode */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Trading Mode
              </label>
              <div className="inline-flex w-full p-1 rounded-xl bg-slate-100 border border-slate-200/80">
                <button
                  type="button"
                  onClick={() => setTradingMode('LIVE_MANUAL')}
                  className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    tradingMode === 'LIVE_MANUAL'
                      ? 'pill-navy-teal text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  LIVE MANUAL
                </button>
                <button
                  type="button"
                  onClick={() => setTradingMode('LIVE_AUTO')}
                  className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    tradingMode === 'LIVE_AUTO'
                      ? 'pill-navy-teal text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  LIVE AUTO
                </button>
              </div>
            </div>

            {/* Order Execution Policy */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Order Execution Policy
              </label>
              <select
                value={orderPolicy}
                onChange={(e) => setOrderPolicy(e.target.value as OrderExecutionPolicy)}
                className="terminal-input w-full px-3 py-2 text-sm font-medium"
              >
                <option value="MARKET">MARKET (Immediate Fill)</option>
                <option value="LIMIT_IOC">LIMIT IOC (Immediate or Cancel)</option>
                <option value="LIMIT_BUFFER">LIMIT WITH BUFFER</option>
              </select>
            </div>
          </div>

          {/* Live Broker-Verified Lot Sizes (NIFTY & SENSEX) + Confirmation */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700">
                Official Instrument Lot Sizes (Live from Zebu MYNT)
              </span>
              <span className="text-[10px] font-bold font-mono-num px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                {lotSizeSource}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 flex items-center justify-between">
                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    NIFTY (NFO)
                  </span>
                  <span className="text-[11px] font-mono-num text-slate-500">
                    Expiry: {niftyNextExpiry || 'Syncing...'}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-lg font-extrabold font-mono-num text-[#0b192c]">
                    {niftyLotSize !== null ? niftyLotSize : '—'}
                  </span>
                  <span className="block text-[10px] text-slate-500">qty / lot</span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 flex items-center justify-between">
                <div>
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    SENSEX (BFO)
                  </span>
                  <span className="text-[11px] font-mono-num text-slate-500">
                    Expiry: {sensexNextExpiry || 'Syncing...'}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-lg font-extrabold font-mono-num text-[#0b192c]">
                    {sensexLotSize !== null ? sensexLotSize : '—'}
                  </span>
                  <span className="block text-[10px] text-slate-500">qty / lot</span>
                </div>
              </div>
            </div>

            <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 cursor-pointer">
              <input
                type="checkbox"
                checked={lotSizeConfirmed}
                onChange={(e) => setLotSizeConfirmed(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
              />
              <span className="text-xs text-slate-700">
                I confirm the live broker-fetched lot sizes (NIFTY:{' '}
                <strong className="font-mono-num">{niftyLotSize ?? lotSize}</strong>, SENSEX:{' '}
                <strong className="font-mono-num">{sensexLotSize ?? '—'}</strong>).
              </span>
            </label>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingExec || !lotSizeConfirmed}
              className="pill-navy-teal inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5 text-[#5eead4]" />
              <span>{savingExec ? 'Saving...' : 'Save Execution Settings'}</span>
            </button>
          </div>
        </form>
      </section>

      {/* Panel 3: Zero Hero Execution Configuration (Locked Rules + Configurable Execution) */}
      <section className="surface-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl pill-navy-teal flex items-center justify-center">
              <Cpu className="w-4 h-4 text-[#5eead4]" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Zero Hero Execution Configuration
              </h2>
              <p className="text-xs text-slate-500">
                Locked VS[0] strategy parameters (read-only) and configurable execution safeguards
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[10px] font-bold font-mono-num text-slate-600">
            <Lock className="w-3 h-3" /> VS[0] LOCKED RULES
          </span>
        </div>

        {/* Locked Strategy Parameters Summary (Read-Only) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
            <span className="block text-[10px] font-bold uppercase text-slate-400">
              14:30 Ref Range
            </span>
            <span className="font-mono-num font-bold text-slate-800">
              NIFTY ₹12–30 · SX ₹36–90
            </span>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
            <span className="block text-[10px] font-bold uppercase text-slate-400">
              Momentum Trigger
            </span>
            <span className="font-mono-num font-bold text-slate-800">1.75× (≤ 15:05 IST)</span>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
            <span className="block text-[10px] font-bold uppercase text-slate-400">
              SL / Cost / Target
            </span>
            <span className="font-mono-num font-bold text-slate-800">0.5× / 2× BE / 3×</span>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
            <span className="block text-[10px] font-bold uppercase text-slate-400">
              Compulsory Exit
            </span>
            <span className="font-mono-num font-bold text-red-600">15:15:00 IST</span>
          </div>
        </div>

        {/* Configurable Execution Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Zero Hero Mode
            </label>
            <select
              value={zhExecutionMode}
              onChange={(e) =>
                setZhExecutionMode(e.target.value as 'LIVE_MANUAL' | 'LIVE_AUTO')
              }
              className="terminal-input w-full px-3 py-2 text-sm font-semibold"
            >
              <option value="LIVE_MANUAL">LIVE MANUAL (Human Approval Required)</option>
              <option value="LIVE_AUTO">LIVE AUTO (Autonomous 4-Account Dispatch)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Max Option Quote Staleness (ms)
            </label>
            <input
              type="number"
              min={500}
              max={30000}
              step={500}
              value={zhMaxStalenessMs}
              onChange={(e) => setZhMaxStalenessMs(Number(e.target.value))}
              className="terminal-input w-full px-3 py-2 text-sm font-mono-num"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-slate-700">
              Account Participation (Parallel Execution Fleet)
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {([1, 2, 3, 4] as const).map((slot) => {
                const active = zhParticipating.includes(slot);
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() =>
                      setZhParticipating((prev) =>
                        prev.includes(slot)
                          ? prev.length > 1
                            ? prev.filter((x) => x !== slot)
                            : prev
                          : [...prev, slot].sort()
                      )
                    }
                    className={`px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer ${
                      active
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-slate-50 text-slate-500 border-slate-200'
                    }`}
                  >
                    Acc {slot} {active ? 'ON' : 'OFF'}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={zhRequireReconcile}
              onChange={(e) => setZhRequireReconcile(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
            />
            <span>Require broker reconciliation on boot before entries</span>
          </label>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            disabled={savingZh}
            onClick={async () => {
              setSavingZh(true);
              setFeedback(null);
              try {
                await api.updateZeroHeroConfig({
                  executionMode: zhExecutionMode,
                  maxQuoteStalenessMs: zhMaxStalenessMs,
                  requireReconciledOnBoot: zhRequireReconcile,
                  participatingAccounts: zhParticipating,
                });
                setFeedback({
                  type: 'success',
                  text: 'Zero Hero execution configuration saved.',
                });
                await onRefreshSnapshot();
              } catch (err) {
                setFeedback({
                  type: 'error',
                  text:
                    err instanceof Error
                      ? err.message
                      : 'Failed to save Zero Hero execution config.',
                });
              } finally {
                setSavingZh(false);
              }
            }}
            className="pill-navy-teal inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5 text-[#5eead4]" />
            <span>{savingZh ? 'Saving...' : 'Save Zero Hero Config'}</span>
          </button>
        </div>
      </section>

      <LiveAutoConfirmModal
        open={liveAutoModalOpen}
        onCancel={() => setLiveAutoModalOpen(false)}
        onConfirm={() => {
          setLiveAutoModalOpen(false);
          void commitExecutionSave('LIVE_AUTO');
        }}
      />
    </div>
  );
};
