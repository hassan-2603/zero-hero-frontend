import React, { useState } from 'react';
import { AlertTriangle, ShieldCheck, X } from 'lucide-react';

interface LiveAutoConfirmModalProps {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const LiveAutoConfirmModal: React.FC<LiveAutoConfirmModalProps> = ({
  open,
  onCancel,
  onConfirm,
}) => {
  const [ackChecked, setAckChecked] = useState(false);

  if (!open) return null;

  const handleClose = () => {
    setAckChecked(false);
    onCancel();
  };

  const handleConfirm = () => {
    setAckChecked(false);
    onConfirm();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="live-auto-modal-title"
    >
      <div className="surface-card w-full max-w-md overflow-hidden">
        <div className="hero-navy-teal p-5 text-white flex items-start justify-between gap-3 rounded-none">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-400/20 border border-amber-300/30 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h3 id="live-auto-modal-title" className="text-base font-bold text-white">
                Confirm Switch to LIVE AUTO
              </h3>
              <p className="text-xs text-slate-300 mt-0.5">
                Autonomous broker order execution across enabled Zebu accounts
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="text-slate-300 hover:text-white p-1 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-xs text-slate-600 leading-relaxed">
            Switching to <span className="font-bold text-slate-900">LIVE AUTO</span> permits your
            connected strategy engine to route live market/limit orders directly to Zebu MYNT
            without manual approval prompts on every signal.
          </p>

          <label className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={ackChecked}
              onChange={(e) => setAckChecked(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-amber-300 text-teal-700 focus:ring-teal-600"
            />
            <span className="text-xs font-medium text-amber-900 leading-relaxed">
              I have verified my Zebu account connections, capital sizing, and lot configuration,
              and I authorize autonomous live order execution.
            </span>
          </label>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!ackChecked}
              onClick={handleConfirm}
              className="pill-navy-teal inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-[#5eead4]" />
              <span>Enable LIVE AUTO</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
