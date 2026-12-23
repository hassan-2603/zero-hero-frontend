import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Clock,
  Lock,
  Shield,
  SlidersHorizontal,
  TrendingUp,
} from 'lucide-react';
import { api } from '../services/api';
import type { ZeroHeroConfigDto } from '../types/trading';

const DEFAULT_LOCKED = {
  strategyVersion: 'VS[0]',
  referencePremium: { NIFTY: 20, SENSEX: 60 },
  refMinMultiplier: 0.6,
  refMaxMultiplier: 1.5,
  triggerMultiplier: 1.75,
  initialSlMultiplier: 0.5,
  costStopActivationMultiplier: 2.0,
  targetMultiplier: 3.0,
  observationTimeIST: '14:30:00',
  entryDeadlineIST: '15:05:00',
  timeExitIST: '15:15:00',
  maxTradesPerIndexPerExpiry: 1,
  conservativeHistoricalSlPriority: true,
};

export const StrategyPage: React.FC = () => {
  const [config, setConfig] = useState<ZeroHeroConfigDto | null>(null);

  useEffect(() => {
    void api
      .getZeroHeroConfig()
      .then((res) => setConfig(res))
      .catch(() => setConfig(null));
  }, []);

  const rules = config?.lockedRules ?? DEFAULT_LOCKED;
  const niftyMin = rules.referencePremium.NIFTY * rules.refMinMultiplier;
  const niftyMax = rules.referencePremium.NIFTY * rules.refMaxMultiplier;
  const sensexMin = rules.referencePremium.SENSEX * rules.refMinMultiplier;
  const sensexMax = rules.referencePremium.SENSEX * rules.refMaxMultiplier;

  return (
    <div className="space-y-5">
      {/* Top .hero-navy-teal Banner */}
      <section className="hero-navy-teal p-6 sm:p-7 text-white">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/10 border border-teal-300/25 text-[#5eead4] text-[11px] font-bold tracking-wider uppercase mb-3">
              <BookOpen className="w-3.5 h-3.5" />
              <span>Zero Hero Expiry-Day Option Buying · {rules.strategyVersion}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
              Zero Hero Strategy Rulebook (NIFTY &amp; SENSEX)
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1.5 leading-relaxed">
              Independent weekly-expiry option buying instances for NIFTY and SENSEX with shared
              validated signals fanned out across Zebu Accounts 1–4. Core strategy parameters are
              locked to prevent accidental modification.
            </p>
          </div>

          <div className="flex flex-col items-end gap-2">
            <div className="rounded-xl bg-white/10 border border-white/15 px-4 py-2.5 text-right">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-300">
                Execution Mode (Configurable in Settings)
              </div>
              <div className="text-sm font-bold font-mono-num text-[#5eead4] mt-0.5">
                {config?.executionMode ?? 'LIVE_MANUAL'} · {config?.engineEnabled ? 'LIVE ENABLED' : 'PAUSED'}
              </div>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-300">
              <Lock className="w-3 h-3 text-[#5eead4]" />
              Core parameters immutable at runtime
            </span>
          </div>
        </div>
      </section>

      {/* 2x2 Grid of 4 Locked Zero Hero Rule Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Card 1 — Expiry & Reference Selection */}
        <div className="surface-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl pill-navy-teal flex items-center justify-center">
                <SlidersHorizontal className="w-4 h-4 text-[#5eead4]" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900">
                  1. Expiry &amp; Reference Selection
                </h3>
                <p className="text-[11px] text-slate-500">Observation-only stage (zero orders placed)</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[10px] font-bold text-slate-600">
              <Lock className="w-3 h-3" /> LOCKED
            </span>
          </div>

          <dl className="divide-y divide-slate-100 text-xs">
            <div className="py-2 flex justify-between gap-3">
              <dt className="text-slate-500">Eligibility</dt>
              <dd className="font-semibold text-slate-900 text-right">
                Independent weekly expiry (NIFTY / SENSEX) incl. holiday shifts
              </dd>
            </div>
            <div className="py-2 flex justify-between gap-3">
              <dt className="text-slate-500">Observation Time (IST)</dt>
              <dd className="font-mono-num font-bold text-slate-900">{rules.observationTimeIST}</dd>
            </div>
            <div className="py-2 flex justify-between gap-3">
              <dt className="text-slate-500">NIFTY OTM CE &amp; PE Ref</dt>
              <dd className="font-mono-num font-bold text-slate-900">
                ₹{rules.referencePremium.NIFTY} (Accept ₹{niftyMin}–₹{niftyMax})
              </dd>
            </div>
            <div className="py-2 flex justify-between gap-3">
              <dt className="text-slate-500">SENSEX OTM CE &amp; PE Ref</dt>
              <dd className="font-mono-num font-bold text-slate-900">
                ₹{rules.referencePremium.SENSEX} (Accept ₹{sensexMin}–₹{sensexMax})
              </dd>
            </div>
            <div className="py-2 flex justify-between gap-3">
              <dt className="text-slate-500">Acceptable Range</dt>
              <dd className="font-mono-num font-semibold text-slate-800">
                {rules.refMinMultiplier}× – {rules.refMaxMultiplier}× nominal ref (no substitution)
              </dd>
            </div>
          </dl>
        </div>

        {/* Card 2 — Momentum Entry */}
        <div className="surface-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl pill-navy-teal flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-[#5eead4]" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900">
                  2. Momentum Entry
                </h3>
                <p className="text-[11px] text-slate-500">Actual 1-minute option candle confirmation</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[10px] font-bold text-slate-600">
              <Lock className="w-3 h-3" /> LOCKED
            </span>
          </div>

          <dl className="divide-y divide-slate-100 text-xs">
            <div className="py-2 flex justify-between gap-3">
              <dt className="text-slate-500">Trigger Formula</dt>
              <dd className="font-mono-num font-bold text-slate-900">
                Actual Observed Ref × {rules.triggerMultiplier}
              </dd>
            </div>
            <div className="py-2 flex justify-between gap-3">
              <dt className="text-slate-500">Signal Confirmation</dt>
              <dd className="font-semibold text-slate-900 text-right">
                Completed 1m option candle Close ≥ Trigger
              </dd>
            </div>
            <div className="py-2 flex justify-between gap-3">
              <dt className="text-slate-500">Selection &amp; Execution</dt>
              <dd className="font-semibold text-slate-900 text-right">
                First qualifying option wins; execute at next 1m candle open
              </dd>
            </div>
            <div className="py-2 flex justify-between gap-3">
              <dt className="text-slate-500">Entry Deadline (IST)</dt>
              <dd className="font-mono-num font-bold text-amber-700">{rules.entryDeadlineIST}</dd>
            </div>
            <div className="py-2 flex justify-between gap-3">
              <dt className="text-slate-500">Max Trades / Ambiguity</dt>
              <dd className="font-semibold text-slate-800 text-right">
                Max {rules.maxTradesPerIndexPerExpiry} per index/expiry · Simultaneous CE+PE blocked &amp; audited
              </dd>
            </div>
          </dl>
        </div>

        {/* Card 3 — Risk Management */}
        <div className="surface-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl pill-navy-teal flex items-center justify-center">
                <Shield className="w-4 h-4 text-[#5eead4]" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900">
                  3. Risk Management
                </h3>
                <p className="text-[11px] text-slate-500">Computed per account from actual average fill</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[10px] font-bold text-slate-600">
              <Lock className="w-3 h-3" /> LOCKED
            </span>
          </div>

          <dl className="divide-y divide-slate-100 text-xs">
            <div className="py-2 flex justify-between gap-3">
              <dt className="text-slate-500">Initial Stop-Loss</dt>
              <dd className="font-mono-num font-bold text-red-600">
                Actual Avg Entry × {rules.initialSlMultiplier} (50%)
              </dd>
            </div>
            <div className="py-2 flex justify-between gap-3">
              <dt className="text-slate-500">Cost-Stop Activation</dt>
              <dd className="font-mono-num font-bold text-emerald-700">
                Actual Avg Entry × {rules.costStopActivationMultiplier} (2×)
              </dd>
            </div>
            <div className="py-2 flex justify-between gap-3">
              <dt className="text-slate-500">Cost-Stop SL Level</dt>
              <dd className="font-semibold text-slate-900 text-right">
                Moved permanently to Actual Avg Entry (one-time, persisted)
              </dd>
            </div>
            <div className="py-2 flex justify-between gap-3">
              <dt className="text-slate-500">Profit Target</dt>
              <dd className="font-mono-num font-bold text-emerald-600">
                Actual Avg Entry × {rules.targetMultiplier} (3×, full exit)
              </dd>
            </div>
            <div className="py-2 flex justify-between gap-3">
              <dt className="text-slate-500">Historical Priority</dt>
              <dd className="font-semibold text-slate-800 text-right">
                Conservative SL priority when SL &amp; Target touched in same 1m candle
              </dd>
            </div>
          </dl>
        </div>

        {/* Card 4 — Exit Management */}
        <div className="surface-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl pill-navy-teal flex items-center justify-center">
                <Clock className="w-4 h-4 text-[#5eead4]" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900">
                  4. Exit Management
                </h3>
                <p className="text-[11px] text-slate-500">Zero overnight exposure · backend safeguard</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[10px] font-bold text-slate-600">
              <Lock className="w-3 h-3" /> LOCKED
            </span>
          </div>

          <dl className="divide-y divide-slate-100 text-xs">
            <div className="py-2 flex justify-between gap-3">
              <dt className="text-slate-500">Protective Exits</dt>
              <dd className="font-semibold text-slate-900 text-right">
                Initial SL Exit (50%) &amp; Break-Even Cost-Stop Exit (100% of entry)
              </dd>
            </div>
            <div className="py-2 flex justify-between gap-3">
              <dt className="text-slate-500">Target Exit</dt>
              <dd className="font-semibold text-slate-900 text-right">
                Full remaining quantity at 3× actual average entry (no partials)
              </dd>
            </div>
            <div className="py-2 flex justify-between gap-3">
              <dt className="text-slate-500">Compulsory Time Exit</dt>
              <dd className="font-mono-num font-bold text-red-600">
                {rules.timeExitIST} IST (Independent Backend Safeguard)
              </dd>
            </div>
            <div className="py-2 flex justify-between gap-3">
              <dt className="text-slate-500">Overnight Policy</dt>
              <dd className="font-semibold text-slate-900">No overnight positions permitted</dd>
            </div>
            <div className="py-2 flex justify-between gap-3">
              <dt className="text-slate-500">Account Isolation</dt>
              <dd className="font-semibold text-slate-800 text-right">
                Exits sized strictly to each account&apos;s broker-confirmed open qty
              </dd>
            </div>
          </dl>
        </div>
      </section>
    </div>
  );
};
