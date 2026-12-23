import React from 'react';
import type { AccountSlot, OrderStatus, TradingMode } from '../../types/trading';

export const AccountBadge: React.FC<{ slot: AccountSlot }> = ({ slot }) => {
  const palette: Record<AccountSlot, string> = {
    1: 'bg-sky-50 text-sky-700 border-sky-200',
    2: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    3: 'bg-teal-50 text-teal-700 border-teal-200',
    4: 'bg-violet-50 text-violet-700 border-violet-200',
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-semibold font-mono-num ${palette[slot]}`}
    >
      Acc {slot}
    </span>
  );
};

export const ModeBadge: React.FC<{ mode: TradingMode }> = ({ mode }) => {
  const isAuto = mode === 'LIVE_AUTO';
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-semibold tracking-wide ${
        isAuto
          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
          : 'bg-amber-50 text-amber-700 border-amber-200'
      }`}
    >
      {isAuto ? 'LIVE AUTO' : 'LIVE MANUAL'}
    </span>
  );
};

export const OrderStatusBadge: React.FC<{ status: OrderStatus }> = ({ status }) => {
  const styles: Record<OrderStatus, string> = {
    COMPLETE: 'bg-emerald-50 text-emerald-600 border-emerald-200',
    OPEN: 'bg-sky-50 text-sky-700 border-sky-200',
    PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
    REJECTED: 'bg-red-50 text-red-600 border-red-200',
    CANCELLED: 'bg-slate-100 text-slate-600 border-slate-200',
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-semibold tracking-wide ${styles[status]}`}
    >
      {status}
    </span>
  );
};

export const AccountFilterPills: React.FC<{
  selected: AccountSlot | 'ALL';
  onSelect: (value: AccountSlot | 'ALL') => void;
}> = ({ selected, onSelect }) => {
  const items: Array<{ id: AccountSlot | 'ALL'; label: string }> = [
    { id: 'ALL', label: 'All Acc' },
    { id: 1, label: 'Acc 1' },
    { id: 2, label: 'Acc 2' },
    { id: 3, label: 'Acc 3' },
    { id: 4, label: 'Acc 4' },
  ];

  return (
    <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200/80">
      {items.map((item) => {
        const active = selected === item.id;
        return (
          <button
            key={String(item.id)}
            type="button"
            onClick={() => onSelect(item.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              active
                ? 'pill-navy-teal text-white'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
};
