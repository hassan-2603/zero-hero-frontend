import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  X,
} from 'lucide-react';
import { AccountBadge, ModeBadge } from '../components/ui/Badges';
import { api } from '../services/api';
import type { CalendarDayRecord, CalendarMonthResponse } from '../types/trading';
import { formatINR, formatNumber } from '../utils/format';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const TradeCalendarPage: React.FC = () => {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1); // 1-12
  const [data, setData] = useState<CalendarMonthResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedDay, setSelectedDay] = useState<CalendarDayRecord | null>(null);

  const fetchCalendar = async (targetYear: number, targetMonth: number) => {
    setLoading(true);
    try {
      const res = await api.getTradeCalendar(targetYear, targetMonth);
      setData(res);
    } catch {
      setData({
        year: targetYear,
        month: targetMonth,
        summary: {
          combinedNetPnl: 0,
          totalTradingDays: 0,
          profitableDays: 0,
          losingDays: 0,
          blockedDays: 0,
          noTradeDays: 0,
        },
        days: [],
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setSelectedDay(null);
    void fetchCalendar(year, month);
  }, [year, month]);

  const handlePrevMonth = () => {
    if (month === 1) {
      setYear((y) => y - 1);
      setMonth(12);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (month === 12) {
      setYear((y) => y + 1);
      setMonth(1);
    } else {
      setMonth((m) => m + 1);
    }
  };

  const dayMap = useMemo(() => {
    const map = new Map<string, CalendarDayRecord>();
    for (const d of data?.days ?? []) {
      map.set(d.date, d);
    }
    return map;
  }, [data]);

  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(year, month - 1, 1).getDay(); // 0=Sun
    const daysInMonth = new Date(year, month, 0).getDate();
    const cells: Array<{ dayNum: number | null; dateStr: string | null }> = [];

    for (let i = 0; i < firstDayOfWeek; i += 1) {
      cells.push({ dayNum: null, dateStr: null });
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ dayNum: d, dateStr });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ dayNum: null, dateStr: null });
    }
    return cells;
  }, [year, month]);

  const summary = data?.summary ?? {
    combinedNetPnl: 0,
    totalTradingDays: 0,
    profitableDays: 0,
    losingDays: 0,
    blockedDays: 0,
    noTradeDays: 0,
  };

  const tileClasses = (record?: CalendarDayRecord, isSelected?: boolean) => {
    const ring = isSelected ? 'ring-2 ring-teal-600 ring-offset-1' : '';
    if (!record || record.status === 'NO_TRADE') {
      return `bg-slate-50/70 border-slate-200/80 text-slate-600 hover:bg-slate-100/70 ${ring}`;
    }
    if (record.status === 'PROFIT') {
      return `bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100/70 ${ring}`;
    }
    if (record.status === 'LOSS') {
      return `bg-red-50 border-red-200 text-red-700 hover:bg-red-100/70 ${ring}`;
    }
    return `bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100/70 ${ring}`;
  };

  return (
    <div className="space-y-5">
      {/* Combined Summary Banner */}
      <section className="hero-navy-teal p-5 sm:p-6 text-white">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#5eead4] mb-1">
              <CalendarDays className="w-3.5 h-3.5" />
              <span>Monthly Performance Summary</span>
            </div>
            <div
              className={`text-2xl sm:text-3xl font-bold font-mono-num ${
                summary.combinedNetPnl > 0
                  ? 'text-[#5eead4]'
                  : summary.combinedNetPnl < 0
                    ? 'text-red-300'
                    : 'text-white'
              }`}
            >
              {formatINR(summary.combinedNetPnl, { signed: true })}
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              Combined Net P&amp;L for {MONTH_NAMES[month - 1]} {year}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-xl bg-white/10 border border-white/10 px-3.5 py-2.5">
              <span className="block text-[10px] uppercase tracking-wider text-slate-300">
                Trading Days
              </span>
              <span className="text-lg font-bold font-mono-num text-white">
                {summary.totalTradingDays}
              </span>
            </div>
            <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/25 px-3.5 py-2.5">
              <span className="block text-[10px] uppercase tracking-wider text-emerald-200">
                Profitable
              </span>
              <span className="text-lg font-bold font-mono-num text-[#5eead4]">
                {summary.profitableDays}
              </span>
            </div>
            <div className="rounded-xl bg-red-500/15 border border-red-400/25 px-3.5 py-2.5">
              <span className="block text-[10px] uppercase tracking-wider text-red-200">
                Losing
              </span>
              <span className="text-lg font-bold font-mono-num text-red-200">
                {summary.losingDays}
              </span>
            </div>
            <div className="rounded-xl bg-white/10 border border-white/10 px-3.5 py-2.5">
              <span className="block text-[10px] uppercase tracking-wider text-slate-300">
                No-Trade
              </span>
              <span className="text-lg font-bold font-mono-num text-slate-200">
                {summary.noTradeDays}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Monthly Calendar Grid + Selected-Day Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-8 surface-card p-5">
          {/* Month Switcher & Legend */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrevMonth}
                className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <h3 className="text-base font-bold text-slate-900 min-w-[160px] text-center">
                {MONTH_NAMES[month - 1]} {year}
              </h3>
              <button
                type="button"
                onClick={handleNextMonth}
                className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer"
                aria-label="Next month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => void fetchCalendar(year, month)}
                disabled={loading}
                className="ml-1 inline-flex items-center gap-1 px-2.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-600 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700">
                Profit
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-50 border border-red-200 text-red-600">
                Loss
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-700">
                Blocked
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-600">
                No Trade
              </span>
            </div>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-2 mb-2">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="text-center text-[11px] font-bold uppercase tracking-wider text-slate-400 py-1"
              >
                {day}
              </div>
            ))}
          </div>

          {/* Day Tiles */}
          <div className="grid grid-cols-7 gap-2">
            {calendarCells.map((cell, idx) => {
              if (!cell.dayNum || !cell.dateStr) {
                return <div key={`empty-${idx}`} className="h-20 sm:h-24 rounded-xl bg-slate-50/40" />;
              }
              const record = dayMap.get(cell.dateStr);
              const isSelected = selectedDay?.date === cell.dateStr;

              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  onClick={() =>
                    setSelectedDay(
                      record ?? {
                        date: cell.dateStr!,
                        status: 'NO_TRADE',
                        netPnl: 0,
                        tradesCount: 0,
                        winCount: 0,
                        lossCount: 0,
                      }
                    )
                  }
                  className={`h-20 sm:h-24 rounded-xl border p-2 text-left flex flex-col justify-between transition-all cursor-pointer ${tileClasses(
                    record,
                    isSelected
                  )}`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="text-xs font-bold font-mono-num">{cell.dayNum}</span>
                    {record && record.status !== 'NO_TRADE' && (
                      <span className="text-[9px] font-bold uppercase tracking-wider opacity-80">
                        {record.status}
                      </span>
                    )}
                  </div>

                  <div>
                    {record && record.status !== 'NO_TRADE' ? (
                      <>
                        <div className="text-[11px] sm:text-xs font-bold font-mono-num truncate">
                          {formatINR(record.netPnl, { signed: true, decimals: 0 })}
                        </div>
                        <div className="text-[10px] opacity-75 font-mono-num">
                          {record.tradesCount} {record.tradesCount === 1 ? 'trade' : 'trades'}
                        </div>
                      </>
                    ) : (
                      <span className="text-[10px] text-slate-400">—</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Selected-Day Breakdown Card */}
        <aside className="lg:col-span-4 surface-card p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Selected Day Breakdown</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {selectedDay ? selectedDay.date : 'Click any calendar day tile to inspect'}
              </p>
            </div>
            {selectedDay && (
              <button
                type="button"
                onClick={() => setSelectedDay(null)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {!selectedDay ? (
            <div className="py-10 text-center text-xs text-slate-400">
              Select a date on the monthly grid to inspect daily net P&amp;L, trade counts, and
              individual executions.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
                  <span className="text-[10px] font-bold uppercase text-slate-500">
                    Daily Net P&amp;L
                  </span>
                  <div
                    className={`text-base font-bold font-mono-num mt-0.5 ${
                      selectedDay.netPnl > 0
                        ? 'text-emerald-600'
                        : selectedDay.netPnl < 0
                          ? 'text-red-600'
                          : 'text-slate-800'
                    }`}
                  >
                    {formatINR(selectedDay.netPnl, { signed: true })}
                  </div>
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
                  <span className="text-[10px] font-bold uppercase text-slate-500">Status</span>
                  <div className="text-sm font-bold mt-1 text-slate-900">
                    {selectedDay.status}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs px-1">
                <span className="text-slate-500">Total Trades</span>
                <span className="font-mono-num font-bold text-slate-800">
                  {selectedDay.tradesCount} (W: {selectedDay.winCount} / L: {selectedDay.lossCount})
                </span>
              </div>

              {selectedDay.note && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-800">
                  {selectedDay.note}
                </div>
              )}

              <div className="space-y-2">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Day Trades
                </h4>
                {selectedDay.trades && selectedDay.trades.length > 0 ? (
                  <div className="space-y-2 max-h-72 overflow-y-auto">
                    {selectedDay.trades.map((tr) => (
                      <div
                        key={tr.id}
                        className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-xs space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <AccountBadge slot={tr.accountSlot} />
                            <ModeBadge mode={tr.mode} />
                          </div>
                          <span
                            className={`font-mono-num font-bold ${
                              tr.realizedPnl >= 0 ? 'text-emerald-600' : 'text-red-600'
                            }`}
                          >
                            {formatINR(tr.realizedPnl, { signed: true })}
                          </span>
                        </div>
                        <div className="font-mono-num font-semibold text-slate-900">
                          {tr.contract} · Qty {tr.qty}
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono-num">
                          <span>
                            {formatNumber(tr.entryPrice)} → {formatNumber(tr.exitPrice)}
                          </span>
                          <span>{tr.exitReason}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-200 py-6 text-center text-xs text-slate-400">
                    No closed trades recorded for {selectedDay.date}.
                  </div>
                )}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
