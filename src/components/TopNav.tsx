import React, { useEffect, useState } from 'react';
import {
  Activity,
  BookOpen,
  CalendarDays,
  History,
  LayoutDashboard,
  Link2,
  ListOrdered,
  Settings,
  Terminal,
} from 'lucide-react';
import type { TabId, TradingMode } from '../types/trading';
import { formatISTTime } from '../utils/format';

interface TopNavProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  tradingMode: TradingMode;
  connectedZebuCount: number;
  wsConnected: boolean;
}

const NAV_TABS: Array<{ id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'strategy', label: 'Strategy', icon: BookOpen },
  { id: 'calendar', label: 'Trade Calendar', icon: CalendarDays },
  { id: 'history', label: 'Trade History', icon: History },
  { id: 'orders', label: 'Order Book', icon: ListOrdered },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'zebu', label: 'Zebu Account', icon: Link2 },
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
    <header className="sticky top-0 z-40 w-full bg-[#eef3f9]/85 backdrop-blur-xl pt-3 pb-2.5 px-3 sm:px-5">
      <div className="max-w-[1600px] mx-auto surface-card border-slate-300/90 px-4 py-2.5 shadow-[0_10px_30px_-14px_rgba(15,23,42,0.16)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Left: Brand */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="pill-navy-teal w-10 h-10 rounded-xl flex items-center justify-center shrink-0">
              <Terminal className="w-5 h-5 text-[#5eead4]" />
            </div>
            <div className="min-w-0 leading-tight">
              <h1 className="text-sm sm:text-[15px] font-extrabold tracking-tight text-slate-900 truncate">
                MYNT Desk
              </h1>
              <p className="text-[11px] font-medium text-slate-500 truncate">
                Zebu MYNT Options Terminal
              </p>
            </div>
          </div>

          {/* Center: 7 Tabs */}
          <nav
            aria-label="Primary terminal navigation"
            className="order-3 xl:order-2 w-full xl:w-auto flex items-center gap-1 overflow-x-auto pb-1 xl:pb-0"
          >
            {NAV_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onTabChange(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                    isActive
                      ? 'pill-navy-teal text-white'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isActive ? 'text-[#5eead4]' : 'text-slate-400'
                    }`}
                  />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right: Live Status Pills */}
          <div className="order-2 xl:order-3 flex flex-wrap items-center gap-1.5 sm:gap-2">
            {/* MODE Pill */}
            <div
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-bold tracking-wide ${
                isAuto
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-700 border-amber-200'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              <span>MODE: {isAuto ? 'LIVE AUTO' : 'LIVE MANUAL'}</span>
            </div>

            {/* Zebu Connection Pill */}
            <button
              type="button"
              onClick={() => onTabChange('zebu')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-bold font-mono-num transition-colors cursor-pointer ${
                zebuHealthy
                  ? 'bg-emerald-50 text-emerald-600 border-emerald-200 hover:bg-emerald-100/70'
                  : 'bg-red-50 text-red-600 border-red-200 hover:bg-red-100/70'
              }`}
              title="Open Zebu Account Fleet"
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  zebuHealthy ? 'bg-emerald-500' : 'bg-red-500'
                }`}
              />
              <span>Zebu: {connectedZebuCount}/4 LIVE</span>
            </button>

            {/* WebSocket Status Pill */}
            <div
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold ${
                wsConnected
                  ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                  : 'bg-red-50 text-red-600 border-red-200'
              }`}
            >
              <span className="relative flex h-2 w-2">
                {wsConnected && (
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                )}
                <span
                  className={`relative inline-flex rounded-full h-2 w-2 ${
                    wsConnected ? 'bg-emerald-500' : 'bg-red-500'
                  }`}
                />
              </span>
              <span>{wsConnected ? 'Server WS' : 'WS Offline'}</span>
            </div>

            {/* Live IST Clock */}
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 text-slate-100 text-[11px] font-semibold font-mono-num">
              <span className="text-[#5eead4]">IST</span>
              <span>{istClock}</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
