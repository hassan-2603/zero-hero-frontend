import React, { useEffect, useMemo, useState } from 'react';
import { TopNav } from './components/TopNav';
import { useTradingSocket } from './hooks/useTradingSocket';
import { DashboardPage } from './pages/DashboardPage';
import { OrderBookPage } from './pages/OrderBookPage';
import { SettingsPage } from './pages/SettingsPage';
import { StrategyPage } from './pages/StrategyPage';
import { TradeCalendarPage } from './pages/TradeCalendarPage';
import { TradeHistoryPage } from './pages/TradeHistoryPage';
import { ZebuAccountPage } from './pages/ZebuAccountPage';
import type { AccountSlot, TabId } from './types/trading';

function parseSlotParam(raw: string | null): AccountSlot {
  if (!raw) return 1;
  const cleaned = raw.replace(/^slot_/i, '').trim();
  const num = Number(cleaned);
  if (num === 1 || num === 2 || num === 3 || num === 4) {
    return num;
  }
  return 1;
}

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [selectedZebuSlot, setSelectedZebuSlot] = useState<AccountSlot>(1);
  const [oauthCallbackCode, setOauthCallbackCode] = useState<string | null>(null);
  const [oauthCallbackBanner, setOauthCallbackBanner] = useState<string | null>(null);

  const {
    wsConnected,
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
    setZebuAccounts,
    refreshSnapshot,
  } = useTradingSocket();

  // Automatic OAuth 2.0 Callback Capture on initial page load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('zebu_code') || params.get('code');
    const slotParam = params.get('zebu_slot') || params.get('state');

    if (code) {
      const targetSlot = parseSlotParam(slotParam);
      setActiveTab('zebu');
      setSelectedZebuSlot(targetSlot);
      setOauthCallbackCode(code);
      setOauthCallbackBanner(
        `Captured authorization code for Account ${targetSlot}. Enter your Client ID and API Secret, then click Step 2 to complete the OAuth 2.0 handshake.`
      );

      // Clean URL without reloading
      params.delete('zebu_code');
      params.delete('code');
      params.delete('zebu_slot');
      params.delete('state');
      const remaining = params.toString();
      const nextUrl = `${window.location.pathname}${remaining ? `?${remaining}` : ''}${
        window.location.hash
      }`;
      window.history.replaceState({}, document.title, nextUrl);
    }
  }, []);

  const connectedZebuCount = useMemo(
    () => zebuAccounts.filter((a) => a.connected).length,
    [zebuAccounts]
  );

  return (
    <div className="min-h-screen bg-[#f4f7fb] text-[#0f172a] flex flex-col">
      <TopNav
        activeTab={activeTab}
        onTabChange={setActiveTab}
        tradingMode={strategy.tradingMode}
        connectedZebuCount={connectedZebuCount}
        wsConnected={wsConnected}
      />

      <main className="flex-1 w-full max-w-[1600px] mx-auto px-3 sm:px-5 pt-3 pb-10">
        {activeTab === 'dashboard' && (
          <DashboardPage
            market={market}
            strategy={strategy}
            positions={positions}
            candles={candles}
            latestCandle={latestCandle}
            priceLines={priceLines}
            markers={markers}
            logs={logs}
            zebuAccounts={zebuAccounts}
            zeroHeroLive={zeroHeroLive}
            onRefreshSnapshot={refreshSnapshot}
          />
        )}

        {activeTab === 'strategy' && <StrategyPage />}

        {activeTab === 'calendar' && <TradeCalendarPage />}

        {activeTab === 'history' && <TradeHistoryPage />}

        {activeTab === 'orders' && <OrderBookPage />}

        {activeTab === 'settings' && (
          <SettingsPage
            zebuAccounts={zebuAccounts}
            onRefreshSnapshot={refreshSnapshot}
          />
        )}

        {activeTab === 'zebu' && (
          <ZebuAccountPage
            accounts={zebuAccounts}
            setAccounts={setZebuAccounts}
            selectedSlot={selectedZebuSlot}
            onSelectSlot={setSelectedZebuSlot}
            oauthCallbackCode={oauthCallbackCode}
            oauthCallbackBanner={oauthCallbackBanner}
            onClearOAuthCallback={() => {
              setOauthCallbackCode(null);
              setOauthCallbackBanner(null);
            }}
          />
        )}
      </main>
    </div>
  );
};

export default App;
