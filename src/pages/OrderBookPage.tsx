import React, { useEffect, useState } from 'react';
import { Calendar, ListOrdered, RefreshCw, RotateCcw } from 'lucide-react';
import {
  AccountBadge,
  AccountFilterPills,
  ModeBadge,
  OrderStatusBadge,
} from '../components/ui/Badges';
import { api } from '../services/api';
import type { AccountSlot, OrderRecord } from '../types/trading';
import { formatNumber } from '../utils/format';

export const OrderBookPage: React.FC = () => {
  const [accountFilter, setAccountFilter] = useState<AccountSlot | 'ALL'>('ALL');
  const [dateFilter, setDateFilter] = useState<string>('');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(false);

  const loadOrders = async (slot: AccountSlot | 'ALL', date: string) => {
    setLoading(true);
    try {
      const res = await api.getOrders({
        accountSlot: slot,
        date: date || undefined,
      });
      setOrders(Array.isArray(res.orders) ? res.orders : []);
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadOrders(accountFilter, dateFilter);
  }, [accountFilter, dateFilter]);

  return (
    <section className="surface-card overflow-hidden">
      {/* Header Toolbar */}
      <div className="p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl pill-navy-teal flex items-center justify-center">
            <ListOrdered className="w-4 h-4 text-[#5eead4]" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">Order Book</h2>
            <p className="text-xs text-slate-500">
              Complete broker execution audit log with fill ratios and rejection diagnostics
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <AccountFilterPills selected={accountFilter} onSelect={setAccountFilter} />

          {/* Date Picker + All Dates Reset */}
          <div className="inline-flex items-center gap-1.5">
            <div className="relative">
              <Calendar className="w-3.5 h-3.5 text-slate-400 pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="terminal-input pl-8 pr-2.5 py-1.5 text-xs font-mono-num"
                aria-label="Filter orders by date"
              />
            </div>

            <button
              type="button"
              onClick={() => setDateFilter('')}
              disabled={!dateFilter}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>All Dates</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => void loadOrders(accountFilter, dateFilter)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Execution Audit Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <th className="py-3 px-4">Time</th>
              <th className="py-3 px-4">Account</th>
              <th className="py-3 px-4">Mode</th>
              <th className="py-3 px-4">Symbol</th>
              <th className="py-3 px-4">Side</th>
              <th className="py-3 px-4">Purpose</th>
              <th className="py-3 px-4 text-right">Qty (Fill/Req)</th>
              <th className="py-3 px-4 text-right">Avg Fill</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Broker Order ID</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {orders.length === 0 ? (
              <tr>
                <td colSpan={10} className="py-12 px-4 text-center text-slate-400">
                  {loading
                    ? 'Loading order book...'
                    : 'No broker orders found for the current filters.'}
                </td>
              </tr>
            ) : (
              orders.map((ord) => (
                <tr key={ord.id} className="hover:bg-slate-50/70 transition-colors align-top">
                  <td className="py-3 px-4 font-mono-num text-slate-700 whitespace-nowrap">
                    {ord.time}
                  </td>
                  <td className="py-3 px-4">
                    <AccountBadge slot={ord.accountSlot} />
                  </td>
                  <td className="py-3 px-4">
                    <ModeBadge mode={ord.mode} />
                  </td>
                  <td className="py-3 px-4 font-mono-num font-semibold text-slate-900 whitespace-nowrap">
                    {ord.symbol}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-bold ${
                        ord.side === 'BUY'
                          ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                          : 'bg-red-50 text-red-600 border-red-200'
                      }`}
                    >
                      {ord.side}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-700">{ord.purpose}</td>
                  <td className="py-3 px-4 text-right font-mono-num text-slate-800 whitespace-nowrap">
                    {ord.filledQty} / {ord.requestedQty}
                  </td>
                  <td className="py-3 px-4 text-right font-mono-num text-slate-800 whitespace-nowrap">
                    {ord.avgFillPrice !== null ? formatNumber(ord.avgFillPrice) : '—'}
                  </td>
                  <td className="py-3 px-4">
                    <div className="space-y-1">
                      <OrderStatusBadge status={ord.status} />
                      {ord.rejectionReason && (
                        <p className="text-[11px] text-red-600 font-medium leading-snug max-w-xs">
                          {ord.rejectionReason}
                        </p>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-4 font-mono-num text-slate-600 whitespace-nowrap">
                    {ord.brokerOrderId || '—'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
};
