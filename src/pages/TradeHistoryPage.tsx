import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronRight, History, RefreshCw } from 'lucide-react';
import { AccountBadge, AccountFilterPills } from '../components/ui/Badges';
import { api } from '../services/api';
import type { AccountSlot, ZeroHeroClosedTrade } from '../types/trading';
import { formatINR, formatNumber, formatTimestampIST } from '../utils/format';

export const TradeHistoryPage: React.FC = () => {
  const [accountFilter, setAccountFilter] = useState<AccountSlot | 'ALL'>('ALL');
  const [indexFilter, setIndexFilter] = useState<'ALL' | 'NIFTY' | 'SENSEX'>('ALL');
  const [sideFilter, setSideFilter] = useState<'ALL' | 'CE' | 'PE'>('ALL');
  const [expiryFilter, setExpiryFilter] = useState<string>('');
  const [exitReasonFilter, setExitReasonFilter] = useState<string>('ALL');
  const [trades, setTrades] = useState<ZeroHeroClosedTrade[]>([]);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  const loadTrades = async () => {
    setLoading(true);
    try {
      const res = await api.getZeroHeroTrades({
        accountSlot: accountFilter,
        index: indexFilter,
        side: sideFilter,
        expiry: expiryFilter || undefined,
        exitReason: exitReasonFilter,
      });
      setTrades(Array.isArray(res.trades) ? res.trades : []);
    } catch {
      setTrades([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadTrades();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountFilter, indexFilter, sideFilter, expiryFilter, exitReasonFilter]);

  return (
    <section className="surface-card overflow-hidden">
      {/* Header Toolbar */}
      <div className="p-5 border-b border-slate-100 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl pill-navy-teal flex items-center justify-center">
              <History className="w-4 h-4 text-[#5eead4]" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Zero Hero Trade History Ledger
              </h2>
              <p className="text-xs text-slate-500">
                Complete closed-trade audit across NIFTY, SENSEX, and Zebu Accounts 1–4. Click any
                row to inspect its execution timeline.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void loadTrades()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>

        {/* Multi-Dimensional Filter Bar */}
        <div className="flex flex-wrap items-center gap-2.5">
          <AccountFilterPills selected={accountFilter} onSelect={setAccountFilter} />

          <select
            value={indexFilter}
            onChange={(e) => setIndexFilter(e.target.value as 'ALL' | 'NIFTY' | 'SENSEX')}
            className="terminal-input px-2.5 py-1.5 text-xs font-semibold"
            aria-label="Filter by index"
          >
            <option value="ALL">All Indices</option>
            <option value="NIFTY">NIFTY</option>
            <option value="SENSEX">SENSEX</option>
          </select>

          <select
            value={sideFilter}
            onChange={(e) => setSideFilter(e.target.value as 'ALL' | 'CE' | 'PE')}
            className="terminal-input px-2.5 py-1.5 text-xs font-semibold"
            aria-label="Filter by option side"
          >
            <option value="ALL">CE &amp; PE</option>
            <option value="CE">CE Only</option>
            <option value="PE">PE Only</option>
          </select>

          <input
            type="date"
            value={expiryFilter}
            onChange={(e) => setExpiryFilter(e.target.value)}
            className="terminal-input px-2.5 py-1.5 text-xs font-mono-num"
            aria-label="Filter by expiry date"
          />

          <select
            value={exitReasonFilter}
            onChange={(e) => setExitReasonFilter(e.target.value)}
            className="terminal-input px-2.5 py-1.5 text-xs font-semibold"
            aria-label="Filter by exit reason"
          >
            <option value="ALL">All Exit Reasons</option>
            <option value="SL">Initial SL (50%)</option>
            <option value="COST_STOP_BE">Cost-Stop (BE)</option>
            <option value="TARGET">Target (3×)</option>
            <option value="TIME_EXIT_15_15">15:15 Time Exit</option>
            <option value="EMERGENCY_EXIT">Emergency Exit</option>
          </select>
        </div>
      </div>

      {/* Closed Trades Ledger Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[10px] font-bold uppercase tracking-wider text-slate-500 whitespace-nowrap">
              <th className="py-3 px-3"></th>
              <th className="py-3 px-3">Expiry</th>
              <th className="py-3 px-3">Index</th>
              <th className="py-3 px-3">Acc</th>
              <th className="py-3 px-3">Contract / Strike / Side</th>
              <th className="py-3 px-3 text-right">Ref / Trig</th>
              <th className="py-3 px-3">Signal Candle</th>
              <th className="py-3 px-3">Entry Time</th>
              <th className="py-3 px-3 text-right">Avg Entry</th>
              <th className="py-3 px-3 text-right">SL / Cost / Tgt</th>
              <th className="py-3 px-3">Exit Time</th>
              <th className="py-3 px-3 text-right">Actual Exit</th>
              <th className="py-3 px-3">Exit Reason</th>
              <th className="py-3 px-3 text-right">Qty</th>
              <th className="py-3 px-3 text-right">Charges</th>
              <th className="py-3 px-3 text-right">Realized P&amp;L</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {trades.length === 0 ? (
              <tr>
                <td colSpan={16} className="py-12 px-4 text-center text-slate-400">
                  {loading
                    ? 'Loading closed Zero Hero trades...'
                    : 'No closed Zero Hero trades match the current filters.'}
                </td>
              </tr>
            ) : (
              trades.map((tr) => {
                const isExpanded = expandedId === tr.id;
                return (
                  <React.Fragment key={tr.id}>
                    <tr
                      onClick={() => setExpandedId(isExpanded ? null : tr.id)}
                      className="hover:bg-slate-50/80 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <td className="py-3 px-3 text-slate-400">
                        {isExpanded ? (
                          <ChevronDown className="w-4 h-4" />
                        ) : (
                          <ChevronRight className="w-4 h-4" />
                        )}
                      </td>
                      <td className="py-3 px-3 font-mono-num text-slate-700">{tr.expiryDate}</td>
                      <td className="py-3 px-3 font-bold text-slate-900">{tr.index}</td>
                      <td className="py-3 px-3">
                        <AccountBadge slot={tr.accountSlot} />
                      </td>
                      <td className="py-3 px-3 font-mono-num">
                        <span className="font-semibold text-slate-900">{tr.contract}</span>
                        <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                          {tr.strike} {tr.optionSide}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num text-slate-700">
                        {tr.referencePremium !== null ? formatNumber(tr.referencePremium) : '—'} /{' '}
                        {tr.triggerPremium !== null ? formatNumber(tr.triggerPremium) : '—'}
                      </td>
                      <td className="py-3 px-3 font-mono-num text-[11px] text-slate-600">
                        {formatTimestampIST(tr.signalCandleTime)}
                      </td>
                      <td className="py-3 px-3 font-mono-num text-[11px] text-slate-600">
                        {formatTimestampIST(tr.openedAt)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num font-semibold text-slate-900">
                        {formatNumber(tr.avgEntryPrice)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num text-[11px]">
                        <span className="text-red-600">{formatNumber(tr.initialSlPrice)}</span> /{' '}
                        <span className="text-amber-700">
                          {tr.costStopActivated ? 'ACTIVE' : '—'}
                        </span>{' '}
                        / <span className="text-emerald-600">{formatNumber(tr.targetPrice)}</span>
                      </td>
                      <td className="py-3 px-3 font-mono-num text-[11px] text-slate-600">
                        {formatTimestampIST(tr.closedAt)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num text-slate-800">
                        {tr.exitPrice !== null ? formatNumber(tr.exitPrice) : '—'}
                      </td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[10px] font-bold text-slate-700">
                          {tr.exitReason || 'CLOSED'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num text-slate-800">
                        {tr.filledQty}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num text-slate-600">
                        {formatINR(tr.brokerageAndCharges)}
                      </td>
                      <td
                        className={`py-3 px-3 text-right font-mono-num font-bold ${
                          tr.realizedPnl >= 0 ? 'text-emerald-600' : 'text-red-600'
                        }`}
                      >
                        {formatINR(tr.realizedPnl, { signed: true })}
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr className="bg-slate-50/70">
                        <td colSpan={16} className="px-6 py-4">
                          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                            Complete Execution Timeline (Position #{tr.id})
                          </div>
                          {tr.timeline && tr.timeline.length > 0 ? (
                            <div className="space-y-1.5">
                              {tr.timeline.map((ev) => (
                                <div
                                  key={ev.id}
                                  className="flex flex-wrap items-center gap-3 text-xs bg-white border border-slate-200/80 rounded-lg px-3 py-2"
                                >
                                  <span className="font-mono-num text-slate-400">
                                    {formatTimestampIST(ev.createdAt)}
                                  </span>
                                  <span className="font-bold text-teal-800">{ev.eventType}</span>
                                  {ev.price !== null && (
                                    <span className="font-mono-num text-slate-700">
                                      Price: ₹{formatNumber(ev.price)}
                                    </span>
                                  )}
                                  {ev.quantity !== null && (
                                    <span className="font-mono-num text-slate-700">
                                      Qty: {ev.quantity}
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs text-slate-400">No timeline events recorded.</p>
                          )}
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
};
