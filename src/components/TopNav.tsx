import React, { useEffect, useState } from 'react';
import type { TabId, TradingMode } from '../types/trading';
import { formatISTTime } from '../utils/format';

interface TopNavProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  tradingMode: TradingMode;
  connectedZebuCount: number;
  wsConnected: boolean;
}

const NAV_TABS: Array<{ id: TabId; label: string }> = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'strategy', label: 'Strategy' },
  { id: 'calendar', label: 'Trade Calendar' },
  { id: 'history', label: 'Trade History' },
  { id: 'orders', label: 'Order Book' },
  { id: 'settings', label: 'Settings' },
  { id: 'zebu', label: 'Zebu Account' },
];

export const TopNav: React.FC<TopNavProps> = ({
  activeTab,
  onTabChange,
  tradingMode,
  connectedZebuCount,
  wsConnected,
}) => {
  const [istClock, setIstClock] = useState<string>(() => formatISTTime());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setIstClock(formatISTTime());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const isAuto = tradingMode === 'LIVE_AUTO';
  const zebuHealthy = connectedZebuCount >= 1;

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-slate-200/90">
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10">
        {/* Top Row: Brand & Live Status Pills */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 pb-3">
          {/* Left: Monogram + Title + Mode Pill */}
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#0b192c] text-white flex items-center justify-center font-extrabold text-sm tracking-tight shadow-xs shrink-0">
              ZM
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span>LIVE INSTITUTIONAL EXECUTION DESK</span>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 mt-0.5">
                <h1 className="text-[16px] sm:text-[17px] font-extrabold tracking-tight text-[#0b192c]">
                  Zebu MYNT Options Engine
                </h1>
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[10px] font-bold tracking-wider uppercase ${
                    isAuto
                      ? 'bg-slate-50 text-slate-700 border-slate-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200'
                  }`}
                >
                  MODE: {isAuto ? 'LIVE AUTO' : 'LIVE MANUAL'}
                </span>
              </div>
            </div>
          </div>

          {/* Right: Zebu Pill, WS Pill, IST Clock Pill */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onTabChange('zebu')}
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer ${
                zebuHealthy
                  ? 'bg-emerald-50/70 text-emerald-700 border-emerald-200 hover:bg-emerald-50'
                  : 'bg-red-50/70 text-red-600 border-red-200 hover:bg-red-50'
              }`}
              title="Open Zebu Account Fleet"
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  zebuHealthy ? 'bg-emerald-500' : 'bg-red-500'
                }`}
              />
              <span>
                Zebu: {zebuHealthy ? `${connectedZebuCount}/4 CONNECTED` : '0/4 OFFLINE'}
              </span>
            </button>

            <div
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-semibold ${
                wsConnected
                  ? 'bg-emerald-50/70 text-emerald-700 border-emerald-200'
                  : 'bg-red-50/70 text-red-600 border-red-200'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  wsConnected ? 'bg-emerald-500' : 'bg-red-500'
                }`}
              />
              <span>{wsConnected ? 'WS: LIVE' : 'WS: OFFLINE'}</span>
            </div>

            <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#0b192c] text-white text-xs font-bold font-mono-num tracking-wide">
              <span>{istClock}</span>
              <span className="text-slate-300 font-semibold">IST</span>
            </div>
          </div>
        </div>

        {/* Second Row: Clean Horizontal Navigation Tabs */}
        <nav
          aria-label="Primary terminal navigation"
          className="flex items-center gap-2 overflow-x-auto pb-3.5 pt-1"
        >
          {NAV_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`px-4 py-2 rounded-full text-[13px] font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#0b192c] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#0b192c] hover:bg-slate-100/80'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
