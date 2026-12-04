import { useEffect, useState } from 'react';
import { RotateCcw, Save, X } from 'lucide-react';
import {
  DEFAULT_WHATSAPP_NUMBER,
  normalizeWhatsAppNumber,
} from '../utils/dealership';

interface WhatsAppSettingsModalProps {
  isOpen: boolean;
  currentNumber: string;
  onSaveNumber: (normalizedNumber: string) => void;
  onClose: () => void;
}

export function WhatsAppSettingsModal({
  isOpen,
  currentNumber,
  onSaveNumber,
  onClose,
}: WhatsAppSettingsModalProps) {
  const [inputValue, setInputValue] = useState(currentNumber);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setInputValue(currentNumber);
      setError(null);
    }
  }, [isOpen, currentNumber]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const check = normalizeWhatsAppNumber(inputValue);
    if (!check.valid) {
      setError(check.error ?? 'Invalid WhatsApp number.');
      return;
    }
    onSaveNumber(check.normalized);
    onClose();
  };

  const handleReset = () => {
    setInputValue(DEFAULT_WHATSAPP_NUMBER);
    onSaveNumber(DEFAULT_WHATSAPP_NUMBER);
    setError(null);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="whatsapp-settings-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="whatsapp-settings-title"
              className="font-display text-xl font-bold uppercase text-[#0F172A]"
            >
              Dealership WhatsApp Settings
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Customize the active Pakistani WhatsApp number used across all
              booking, inquiry, and installment links.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close WhatsApp settings"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="dealership-whatsapp-input"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
            >
              Active WhatsApp Number (923XXXXXXXXX)
            </label>
            <input
              id="dealership-whatsapp-input"
              type="text"
              value={inputValue}
              onChange={(e) => {
                setInputValue(e.target.value);
                setError(null);
              }}
              placeholder="923001234567"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-[#0F172A] focus:border-[#D32F2F] focus:outline-none focus:ring-2 focus:ring-[#D32F2F]/20"
            />
            {error && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-[#D32F2F]">
                {error}
              </p>
            )}
            <p className="mt-1.5 text-xs text-slate-500">
              Saved locally in your browser via localStorage. Accepts 03XXXXXXXXX
              or 923XXXXXXXXX.
            </p>
          </div>

          <div className="flex items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Default</span>
            </button>

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#D32F2F] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#B71C1C]"
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Save Number</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
