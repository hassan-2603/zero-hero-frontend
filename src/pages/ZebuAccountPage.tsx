import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  ExternalLink,
  KeyRound,
  Link2,
  Power,
  RefreshCw,
  ShieldCheck,
  ShieldOff,
  Unplug,
  Wallet,
} from 'lucide-react';
import { API_BASE_URL, api } from '../services/api';
import type { AccountSlot, ZebuAccountStatus } from '../types/trading';
import { formatINR, formatTimestampIST } from '../utils/format';

interface ZebuAccountPageProps {
  accounts: ZebuAccountStatus[];
  setAccounts: React.Dispatch<React.SetStateAction<ZebuAccountStatus[]>>;
  selectedSlot: AccountSlot;
  onSelectSlot: (slot: AccountSlot) => void;
  oauthCallbackCode: string | null;
  oauthCallbackBanner: string | null;
  onClearOAuthCallback: () => void;
}

type AuthTab = 'oauth' | 'legacy';
type TotpMode = 'SECRET' | 'OTP';

export const ZebuAccountPage: React.FC<ZebuAccountPageProps> = ({
  accounts,
  setAccounts,
  selectedSlot,
  onSelectSlot,
  oauthCallbackCode,
  oauthCallbackBanner,
  onClearOAuthCallback,
}) => {
  const [authTab, setAuthTab] = useState<AuthTab>('oauth');
  const [copiedRedirect, setCopiedRedirect] = useState(false);

  // OAuth 2.0 form state (in-memory only — NEVER persisted to localStorage/sessionStorage)
  const [oauthClientIdInput, setOauthClientIdInput] = useState('');
  const [oauthAppId, setOauthAppId] = useState('');
  const [oauthAppIdTouched, setOauthAppIdTouched] = useState(false);
  const [oauthApiSecret, setOauthApiSecret] = useState('');
  const [oauthAuthCode, setOauthAuthCode] = useState('');

  // Legacy QuickAuth form state (in-memory only — NEVER persisted)
  const [legacyClientId, setLegacyClientId] = useState('');
  const [legacyVendorCode, setLegacyVendorCode] = useState('');
  const [legacyPassword, setLegacyPassword] = useState('');
  const [legacyApiKey, setLegacyApiKey] = useState('');
  const [totpMode, setTotpMode] = useState<TotpMode>('SECRET');
  const [totpSecret, setTotpSecret] = useState('');
  const [totpCode, setTotpCode] = useState('');

  // Async action states
  const [refreshingAll, setRefreshingAll] = useState(false);
  const [refreshingSlot, setRefreshingSlot] = useState<AccountSlot | null>(null);
  const [togglingSlot, setTogglingSlot] = useState<AccountSlot | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Sync OAuth callback code captured from URL query string
  useEffect(() => {
    if (oauthCallbackCode) {
      setAuthTab('oauth');
      setOauthAuthCode(oauthCallbackCode);
    }
  }, [oauthCallbackCode]);

  // Reset feedback when switching slot
  useEffect(() => {
    setFeedback(null);
  }, [selectedSlot]);

  const redirectCallbackUrl = `${API_BASE_URL}/api/zebu/oauth/callback`;

  const selectedAccount = useMemo(
    () =>
      accounts.find((a) => a.accountSlot === selectedSlot) ?? {
        accountSlot: selectedSlot,
        connected: false,
        executionEnabled: false,
        maskedClientId: null,
        maskedAccountId: null,
        brokerName: 'Zebu MYNT',
        enabledExchanges: [],
        segmentStatus: 'Not Verified',
        availableMargin: 0,
        lastVerified: null,
      },
    [accounts, selectedSlot]
  );

  const connectedCount = useMemo(() => accounts.filter((a) => a.connected).length, [accounts]);
  const combinedMargin = useMemo(
    () => accounts.reduce((sum, a) => sum + (a.connected ? a.availableMargin : 0), 0),
    [accounts]
  );

  const mergeAccountsResponse = (res: {
    accounts?: ZebuAccountStatus[];
    account?: ZebuAccountStatus;
  }) => {
    if (Array.isArray(res.accounts) && res.accounts.length > 0) {
      setAccounts(res.accounts);
    } else if (res.account) {
      const updated = res.account;
      setAccounts((prev) =>
        prev.map((a) => (a.accountSlot === updated.accountSlot ? updated : a))
      );
    }
  };

  const handleCopyRedirect = async () => {
    try {
      await navigator.clipboard.writeText(redirectCallbackUrl);
      setCopiedRedirect(true);
      window.setTimeout(() => setCopiedRedirect(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleRefreshAllMargins = async () => {
    setRefreshingAll(true);
    setFeedback(null);
    try {
      const res = await api.refreshZebuMargin();
      mergeAccountsResponse(res);
      setFeedback({ type: 'success', text: res.message || 'Refreshed margins across all connected accounts.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to refresh all margins.',
      });
    } finally {
      setRefreshingAll(false);
    }
  };

  const handleRefreshSlotMargin = async (slot: AccountSlot) => {
    setRefreshingSlot(slot);
    setFeedback(null);
    try {
      const res = await api.refreshZebuMargin(slot);
      mergeAccountsResponse(res);
      setFeedback({ type: 'success', text: res.message || `Margin refreshed for Account ${slot}.` });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : `Failed to refresh margin for Account ${slot}.`,
      });
    } finally {
      setRefreshingSlot(null);
    }
  };

  const handleToggleExecution = async (
    e: React.MouseEvent,
    slot: AccountSlot,
    nextEnabled: boolean
  ) => {
    e.stopPropagation();
    setTogglingSlot(slot);
    setFeedback(null);
    try {
      const res = await api.toggleZebuExecution(slot, nextEnabled);
      mergeAccountsResponse(res);
      setFeedback({
        type: 'success',
        text: `Account ${slot} parallel auto execution ${nextEnabled ? 'enabled' : 'paused'}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : `Failed to toggle Account ${slot}.`,
      });
    } finally {
      setTogglingSlot(null);
    }
  };

  const handleClientIdChange = (raw: string) => {
    const upper = raw.toUpperCase().replace(/\s+/g, '');
    setOauthClientIdInput(upper);
    if (!oauthAppIdTouched) {
      setOauthAppId(upper ? `${upper}_U` : '');
    }
  };

  const handleOpenMyntOAuth = () => {
    const targetAppId = oauthAppId.trim() || (oauthClientIdInput.trim() ? `${oauthClientIdInput.trim()}_U` : '');
    if (!targetAppId) {
      setFeedback({
        type: 'error',
        text: 'Enter your Client ID or OAuth Client ID / App ID before opening Zebu MYNT Login.',
      });
      return;
    }
    const url = `https://go.mynt.in/OAuthlogin/authorize/oauth?client_id=${encodeURIComponent(
      targetAppId
    )}&state=slot_${selectedSlot}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleOAuthConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const clientId = oauthClientIdInput.trim().toUpperCase();
    const oauthClientId = oauthAppId.trim();
    const apiSecret = oauthApiSecret.trim();
    const authCode = oauthAuthCode.trim();

    if (!clientId || !oauthClientId || !apiSecret || !authCode) {
      setFeedback({
        type: 'error',
        text: 'All OAuth 2.0 fields (Client ID, OAuth App ID, API Secret, and Authorization Code) are required.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.connectZebuOAuth({
        accountSlot: selectedSlot,
        clientId,
        oauthClientId,
        apiSecret,
        authCode,
      });
      mergeAccountsResponse(res);
      setFeedback({
        type: 'success',
        text: res.message || `Account ${selectedSlot} connected via Zebu MYNT OAuth 2.0.`,
      });
      onClearOAuthCallback();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : `OAuth connection failed for Account ${selectedSlot}.`,
      });
    } finally {
      // Immediately clear sensitive credentials from memory
      setOauthApiSecret('');
      setOauthAuthCode('');
      setSubmitting(false);
    }
  };

  const handleLegacyConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const clientId = legacyClientId.trim().toUpperCase();
    const vendorCode = legacyVendorCode.trim();
    const password = legacyPassword;
    const apiKey = legacyApiKey.trim();

    if (!clientId || !vendorCode || !password || !apiKey) {
      setFeedback({
        type: 'error',
        text: 'Client ID, Vendor Code, Trading Password, and Base API Key are required.',
      });
      return;
    }

    if (totpMode === 'SECRET' && !totpSecret.trim()) {
      setFeedback({ type: 'error', text: 'Enter your Base32 TOTP Secret key.' });
      return;
    }
    if (totpMode === 'OTP' && !/^\d{6}$/.test(totpCode.trim())) {
      setFeedback({ type: 'error', text: 'Enter a valid 6-digit TOTP code.' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.connectZebuLegacy({
        accountSlot: selectedSlot,
        clientId,
        password,
        apiKey,
        vendorCode,
        totpMode,
        ...(totpMode === 'SECRET'
          ? { totpSecret: totpSecret.trim() }
          : { totpCode: totpCode.trim() }),
      });
      mergeAccountsResponse(res);
      setFeedback({
        type: 'success',
        text: res.message || `Account ${selectedSlot} connected via Legacy QuickAuth.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : `QuickAuth connection failed for Account ${selectedSlot}.`,
      });
    } finally {
      // Immediately clear sensitive fields after submit
      setLegacyPassword('');
      setLegacyApiKey('');
      setTotpSecret('');
      setTotpCode('');
      setSubmitting(false);
    }
  };

  const handleDisconnect = async () => {
    setDisconnecting(true);
    setFeedback(null);
    try {
      const res = await api.disconnectZebu(selectedSlot);
      mergeAccountsResponse(res);
      setFeedback({
        type: 'success',
        text: res.message || `Account ${selectedSlot} disconnected.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : `Failed to disconnect Account ${selectedSlot}.`,
      });
    } finally {
      setDisconnecting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* OAuth Automatic Callback Banner */}
      {oauthCallbackBanner && (
        <div className="flex items-start justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-800 shadow-xs">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-semibold">Zebu MYNT OAuth Authorization Code Captured</p>
              <p className="text-xs text-emerald-700 mt-0.5">{oauthCallbackBanner}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClearOAuthCallback}
            className="text-xs font-semibold text-emerald-700 hover:text-emerald-900 px-2 py-1 rounded-lg hover:bg-emerald-100 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Top 4-Account Selector Bar: Parallel Execution Fleet */}
      <section className="surface-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                Parallel Execution Fleet
                <span className="text-xs font-semibold font-mono-num px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                  ({connectedCount}/4 Connected)
                </span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Select any account slot to manage OAuth 2.0 / QuickAuth session and verify live broker profile.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Combined Margin Green Badge */}
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700">
              <Wallet className="w-4 h-4 text-emerald-600" />
              <span className="text-xs font-semibold">Combined Margin:</span>
              <span className="text-sm font-bold font-mono-num text-emerald-700">
                {formatINR(combinedMargin)}
              </span>
            </div>

            {/* Refresh All Margins Button */}
            <button
              type="button"
              onClick={handleRefreshAllMargins}
              disabled={refreshingAll}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshingAll ? 'animate-spin' : ''}`} />
              <span>Refresh All Margins</span>
            </button>
          </div>
        </div>

        {/* 4 Clickable Account Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {accounts.map((acc) => {
            const isSelected = acc.accountSlot === selectedSlot;
            const isToggling = togglingSlot === acc.accountSlot;

            return (
              <div
                key={acc.accountSlot}
                role="button"
                tabIndex={0}
                onClick={() => onSelectSlot(acc.accountSlot)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectSlot(acc.accountSlot);
                  }
                }}
                className={`text-left rounded-2xl p-4 border transition-all cursor-pointer ${
                  isSelected
                    ? 'border-teal-600 bg-gradient-to-b from-teal-50/70 to-white ring-2 ring-teal-500/25 shadow-[0_10px_24px_-10px_rgba(13,148,136,0.28)]'
                    : 'border-slate-300/90 bg-gradient-to-b from-white to-slate-50/80 hover:bg-white hover:border-teal-500/50 hover:shadow-md'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className="text-sm font-bold text-slate-900">
                    Account {acc.accountSlot}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-bold tracking-wide ${
                      acc.connected
                        ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                        : 'bg-red-50 text-red-600 border-red-200'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        acc.connected ? 'bg-emerald-500' : 'bg-red-500'
                      }`}
                    />
                    {acc.connected ? 'CONNECTED' : 'OFFLINE'}
                  </span>
                </div>

                <div className="space-y-1 mb-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">Client ID</span>
                    <span className="font-mono-num font-semibold text-slate-800">
                      {acc.maskedClientId || '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">Margin</span>
                    <span className="font-mono-num font-bold text-slate-900">
                      {formatINR(acc.availableMargin)}
                    </span>
                  </div>
                </div>

                {/* Independent Auto Enabled / Paused Toggle */}
                <button
                  type="button"
                  disabled={isToggling}
                  onClick={(e) => handleToggleExecution(e, acc.accountSlot, !acc.executionEnabled)}
                  className={`w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 ${
                    acc.executionEnabled
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                      : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                  }`}
                >
                  <Power className="w-3.5 h-3.5" />
                  <span>{acc.executionEnabled ? 'Auto Enabled' : 'Paused'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Feedback Banner */}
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

      {/* 2-Column Workspace: Connection Form (Left) & Verified Account Profile (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Card — Connection Form (selectedSlot) */}
        <section className="lg:col-span-7 surface-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Connect Account {selectedSlot} — Zebu MYNT
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Credentials are transmitted directly to your server and never stored in browser storage.
              </p>
            </div>

            {/* Auth Mode Tabs */}
            <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200/80">
              <button
                type="button"
                onClick={() => setAuthTab('oauth')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  authTab === 'oauth'
                    ? 'pill-navy-teal text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Link2 className={`w-3.5 h-3.5 ${authTab === 'oauth' ? 'text-[#5eead4]' : ''}`} />
                <span>OAuth 2.0 (go.mynt.in)</span>
              </button>
              <button
                type="button"
                onClick={() => setAuthTab('legacy')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  authTab === 'legacy'
                    ? 'pill-navy-teal text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <KeyRound className={`w-3.5 h-3.5 ${authTab === 'legacy' ? 'text-[#5eead4]' : ''}`} />
                <span>Legacy QuickAuth</span>
              </button>
            </div>
          </div>

          {authTab === 'oauth' ? (
            <form onSubmit={handleOAuthConnect} className="space-y-4" autoComplete="off">
              {/* Redirect URL Instruction Box */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Zebu MYNT OAuth Redirect URL
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyRedirect}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                    <span>{copiedRedirect ? 'Copied' : 'Copy URL'}</span>
                  </button>
                </div>
                <code className="block text-xs font-mono-num text-slate-800 break-all bg-white border border-slate-200/80 rounded-lg px-2.5 py-1.5">
                  {redirectCallbackUrl}
                </code>
                <p className="text-[11px] text-slate-500 mt-1.5">
                  Register this exact Redirect URL in your Zebu MYNT API portal so authorization codes return automatically to Slot {selectedSlot}.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Client ID
                  </label>
                  <input
                    type="text"
                    value={oauthClientIdInput}
                    onChange={(e) => handleClientIdChange(e.target.value)}
                    placeholder="e.g. ZB12345"
                    className="terminal-input w-full px-3 py-2 text-sm font-mono-num uppercase"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    OAuth Client ID / App ID
                  </label>
                  <input
                    type="text"
                    value={oauthAppId}
                    onChange={(e) => {
                      setOauthAppIdTouched(true);
                      setOauthAppId(e.target.value);
                    }}
                    placeholder="e.g. ZB12345_U"
                    className="terminal-input w-full px-3 py-2 text-sm font-mono-num"
                    required
                  />
                </div>
              </div>

              {/* Step 1: Open Zebu MYNT Login */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={handleOpenMyntOAuth}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-teal-600/30 bg-teal-50 hover:bg-teal-100/80 text-teal-900 text-xs font-bold transition-colors cursor-pointer"
                >
                  <ExternalLink className="w-4 h-4 text-teal-700" />
                  <span>Step 1: Open Zebu MYNT Login (Slot {selectedSlot})</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    API Secret Code
                  </label>
                  <input
                    type="password"
                    value={oauthApiSecret}
                    onChange={(e) => setOauthApiSecret(e.target.value)}
                    placeholder="Enter API Secret"
                    className="terminal-input w-full px-3 py-2 text-sm font-mono-num"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Authorization Code
                  </label>
                  <input
                    type="text"
                    value={oauthAuthCode}
                    onChange={(e) => setOauthAuthCode(e.target.value)}
                    placeholder="Auto-filled on callback or paste code"
                    className="terminal-input w-full px-3 py-2 text-sm font-mono-num"
                    required
                  />
                </div>
              </div>

              {/* Step 2 Submit & Disconnect */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="pill-navy-teal inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-white text-xs font-bold hover:opacity-95 transition-opacity disabled:opacity-60 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4 text-[#5eead4]" />
                  <span>
                    {submitting
                      ? `Connecting Account ${selectedSlot}...`
                      : `Step 2: Connect Account ${selectedSlot} (OAuth)`}
                  </span>
                </button>

                {selectedAccount.connected && (
                  <button
                    type="button"
                    onClick={handleDisconnect}
                    disabled={disconnecting}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    <Unplug className="w-3.5 h-3.5" />
                    <span>
                      {disconnecting ? 'Disconnecting...' : `Disconnect Acc ${selectedSlot}`}
                    </span>
                  </button>
                )}
              </div>
            </form>
          ) : (
            <form onSubmit={handleLegacyConnect} className="space-y-4" autoComplete="off">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Client ID
                  </label>
                  <input
                    type="text"
                    value={legacyClientId}
                    onChange={(e) => setLegacyClientId(e.target.value.toUpperCase().replace(/\s+/g, ''))}
                    placeholder="e.g. ZB12345"
                    className="terminal-input w-full px-3 py-2 text-sm font-mono-num uppercase"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Vendor Code (vc)
                  </label>
                  <input
                    type="text"
                    value={legacyVendorCode}
                    onChange={(e) => setLegacyVendorCode(e.target.value)}
                    placeholder="e.g. ZB12345_U"
                    className="terminal-input w-full px-3 py-2 text-sm font-mono-num"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Trading Password
                  </label>
                  <input
                    type="password"
                    value={legacyPassword}
                    onChange={(e) => setLegacyPassword(e.target.value)}
                    placeholder="Enter trading password"
                    className="terminal-input w-full px-3 py-2 text-sm"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Base API Key / App Key
                  </label>
                  <input
                    type="password"
                    value={legacyApiKey}
                    onChange={(e) => setLegacyApiKey(e.target.value)}
                    placeholder="Enter API / App Key"
                    className="terminal-input w-full px-3 py-2 text-sm font-mono-num"
                    required
                  />
                </div>
              </div>

              {/* TOTP Mode Toggle */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700">
                    Two-Factor Authentication (TOTP)
                  </span>
                  <div className="inline-flex p-0.5 rounded-lg bg-slate-200/70">
                    <button
                      type="button"
                      onClick={() => setTotpMode('SECRET')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                        totpMode === 'SECRET'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      TOTP Secret
                    </button>
                    <button
                      type="button"
                      onClick={() => setTotpMode('OTP')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                        totpMode === 'OTP'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      6-Digit TOTP
                    </button>
                  </div>
                </div>

                {totpMode === 'SECRET' ? (
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Base32 TOTP Secret Key
                    </label>
                    <input
                      type="password"
                      value={totpSecret}
                      onChange={(e) => setTotpSecret(e.target.value)}
                      placeholder="Base32 authenticator secret"
                      className="terminal-input w-full px-3 py-2 text-sm font-mono-num"
                      required
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Manual 6-Digit TOTP Code
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={totpCode}
                      onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="000000"
                      className="terminal-input w-full sm:w-48 px-3 py-2 text-sm font-mono-num tracking-widest"
                      required
                    />
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="pill-navy-teal inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-white text-xs font-bold hover:opacity-95 transition-opacity disabled:opacity-60 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4 text-[#5eead4]" />
                  <span>
                    {submitting
                      ? `Authenticating Account ${selectedSlot}...`
                      : `Connect Account ${selectedSlot} (QuickAuth)`}
                  </span>
                </button>

                {selectedAccount.connected && (
                  <button
                    type="button"
                    onClick={handleDisconnect}
                    disabled={disconnecting}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    <Unplug className="w-3.5 h-3.5" />
                    <span>
                      {disconnecting ? 'Disconnecting...' : `Disconnect Acc ${selectedSlot}`}
                    </span>
                  </button>
                )}
              </div>
            </form>
          )}
        </section>

        {/* Right Card — Verified Account Profile (selectedSlot) */}
        <section className="lg:col-span-5 surface-card p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Verified Account Profile
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Broker session metadata for Slot {selectedSlot}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleRefreshSlotMargin(selectedSlot)}
                disabled={refreshingSlot === selectedSlot}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors disabled:opacity-60 cursor-pointer"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${
                    refreshingSlot === selectedSlot ? 'animate-spin' : ''
                  }`}
                />
                <span>Refresh Margin</span>
              </button>
            </div>

            <dl className="divide-y divide-slate-100 text-xs mt-1">
              <div className="py-2.5 flex items-center justify-between gap-4">
                <dt className="text-slate-500 font-medium">Account Slot</dt>
                <dd className="font-mono-num font-bold text-slate-900">
                  Account {selectedAccount.accountSlot}
                </dd>
              </div>

              <div className="py-2.5 flex items-center justify-between gap-4">
                <dt className="text-slate-500 font-medium">Parallel Auto Execution</dt>
                <dd>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-bold ${
                      selectedAccount.executionEnabled
                        ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}
                  >
                    {selectedAccount.executionEnabled ? 'ENABLED' : 'PAUSED'}
                  </span>
                </dd>
              </div>

              <div className="py-2.5 flex items-center justify-between gap-4">
                <dt className="text-slate-500 font-medium">Zebu Connection</dt>
                <dd>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-bold ${
                      selectedAccount.connected
                        ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                        : 'bg-red-50 text-red-600 border-red-200'
                    }`}
                  >
                    {selectedAccount.connected ? (
                      <ShieldCheck className="w-3 h-3" />
                    ) : (
                      <ShieldOff className="w-3 h-3" />
                    )}
                    {selectedAccount.connected ? 'CONNECTED' : 'DISCONNECTED'}
                  </span>
                </dd>
              </div>

              <div className="py-2.5 flex items-center justify-between gap-4">
                <dt className="text-slate-500 font-medium">Client ID (Masked)</dt>
                <dd className="font-mono-num font-semibold text-slate-900">
                  {selectedAccount.maskedClientId || '—'}
                </dd>
              </div>

              <div className="py-2.5 flex items-center justify-between gap-4">
                <dt className="text-slate-500 font-medium">Account ID (Masked)</dt>
                <dd className="font-mono-num font-semibold text-slate-900">
                  {selectedAccount.maskedAccountId || '—'}
                </dd>
              </div>

              <div className="py-2.5 flex items-center justify-between gap-4">
                <dt className="text-slate-500 font-medium">Broker Name</dt>
                <dd className="font-semibold text-slate-900">
                  {selectedAccount.brokerName || 'Zebu MYNT'}
                </dd>
              </div>

              <div className="py-2.5 flex items-center justify-between gap-4">
                <dt className="text-slate-500 font-medium">Enabled Exchanges</dt>
                <dd className="flex flex-wrap justify-end gap-1">
                  {selectedAccount.enabledExchanges.length > 0 ? (
                    selectedAccount.enabledExchanges.map((ex) => (
                      <span
                        key={ex}
                        className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono-num text-[10px] font-semibold text-slate-700"
                      >
                        {ex}
                      </span>
                    ))
                  ) : (
                    <span className="text-slate-400">—</span>
                  )}
                </dd>
              </div>

              <div className="py-2.5 flex items-center justify-between gap-4">
                <dt className="text-slate-500 font-medium">Segment Status</dt>
                <dd className="font-semibold text-slate-800">
                  {selectedAccount.segmentStatus || 'Not Verified'}
                </dd>
              </div>

              <div className="py-2.5 flex items-center justify-between gap-4">
                <dt className="text-slate-500 font-medium">Available Margin</dt>
                <dd className="font-mono-num text-sm font-bold text-emerald-600">
                  {formatINR(selectedAccount.availableMargin)}
                </dd>
              </div>

              <div className="py-2.5 flex items-center justify-between gap-4">
                <dt className="text-slate-500 font-medium">Last Verified</dt>
                <dd className="font-mono-num text-slate-700">
                  {formatTimestampIST(selectedAccount.lastVerified)}
                </dd>
              </div>
            </dl>
          </div>

          {/* Static IP Registration Reminder */}
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-3 text-xs text-amber-800">
            <p className="font-bold text-amber-900 mb-0.5">Static IP Registration Reminder</p>
            <p className="leading-relaxed">
              Ensure your backend execution server&apos;s outbound static IPv4 address is whitelisted
              in the Zebu MYNT API portal for Account {selectedSlot} before enabling live automated
              order routing.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
};
