import { useState } from 'react';
import { BookmarkCheck, BookmarkPlus, MessageCircle } from 'lucide-react';
import { ShowroomVehicle, useFirebase } from '../contexts/FirebaseContext';
import {
  ALLOWED_TENURES,
  buildInstallmentPlanMessage,
  buildWhatsAppUrl,
  calculateInstallmentPlan,
  formatPKR,
} from '../utils/dealership';

interface InstallmentCalculatorPanelProps {
  vehicle: ShowroomVehicle;
  variantName?: string;
  downPaymentPct: number;
  onDownPaymentChange: (pct: number) => void;
  tenureMonths: number;
  onTenureChange: (months: number) => void;
  whatsappNumber: string;
  onRequireAuth?: () => void;
  compact?: boolean;
}

export function InstallmentCalculatorPanel({
  vehicle,
  variantName,
  downPaymentPct,
  onDownPaymentChange,
  tenureMonths,
  onTenureChange,
  whatsappNumber,
  onRequireAuth,
  compact = false,
}: InstallmentCalculatorPanelProps) {
  const { user, dealershipSettings, saveInstallmentPlanRequest } = useFirebase();
  const [savingPlan, setSavingPlan] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const plan = calculateInstallmentPlan(
    vehicle.pricePkr,
    downPaymentPct,
    tenureMonths,
    dealershipSettings.annualMarkupRate,
  );
  const whatsappMessage = buildInstallmentPlanMessage(
    vehicle.name,
    variantName,
    plan,
  );
  const whatsappUrl = buildWhatsAppUrl(whatsappNumber, whatsappMessage);

  const handleSavePlan = async () => {
    if (!user || !user.emailVerified) {
      onRequireAuth?.();
      return;
    }
    setSavingPlan(true);
    setSavedNotice(null);
    try {
      await saveInstallmentPlanRequest({ vehicle, variantName, plan });
      setSavedNotice('Installment plan saved to your account for dealership review.');
    } finally {
      setSavingPlan(false);
    }
  };

  return (
    <div
      className={`rounded-2xl border border-slate-200 bg-white text-[#0F172A] shadow-[0_16px_42px_-16px_rgba(15,23,42,0.14)] ${
        compact ? 'p-4 sm:p-5' : 'p-6 sm:p-7'
      }`}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-4">
        <div>
          <h3 className="font-display text-lg font-bold tracking-wide uppercase text-[#0F172A]">
            Monthly Installment Estimator (PKR)
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Adjust down payment and tenure for indicative dealership financing.
          </p>
        </div>
        <span className="font-mono text-sm font-semibold text-[#D32F2F] tabular-nums">
          {formatPKR(vehicle.pricePkr)}
        </span>
      </div>

      {/* Down Payment Slider */}
      <div className="mt-5">
        <div className="flex items-center justify-between gap-4">
          <label
            htmlFor={compact ? 'modal-down-payment' : 'inline-down-payment'}
            className="text-sm font-semibold text-slate-700"
          >
            Down Payment (%)
          </label>
          <span className="font-mono text-sm font-semibold text-[#D32F2F] tabular-nums">
            {plan.downPaymentPct}% · {formatPKR(plan.downPaymentAmount)}
          </span>
        </div>

        <input
          id={compact ? 'modal-down-payment' : 'inline-down-payment'}
          type="range"
          min={20}
          max={70}
          step={5}
          value={downPaymentPct}
          onChange={(e) => {
            setSavedNotice(null);
            onDownPaymentChange(Number(e.target.value));
          }}
          className="mt-2.5 h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-[#D32F2F]"
        />

        <div className="mt-1.5 flex justify-between font-mono text-[11px] text-slate-500 tabular-nums">
          <span>20%</span>
          <span>35%</span>
          <span>50%</span>
          <span>70%</span>
        </div>
      </div>

      {/* Tenure Selector */}
      <div className="mt-5">
        <span className="block text-sm font-semibold text-slate-700">
          Tenure (Months)
        </span>
        <div
          role="group"
          aria-label="Select installment tenure in months"
          className="mt-2 grid grid-cols-5 gap-2"
        >
          {ALLOWED_TENURES.map((months) => {
            const isSelected = tenureMonths === months;
            return (
              <button
                key={months}
                type="button"
                aria-pressed={isSelected}
                onClick={() => {
                  setSavedNotice(null);
                  onTenureChange(months);
                }}
                className={`rounded-lg border px-2 py-2 font-mono text-xs font-semibold tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D32F2F] ${
                  isSelected
                    ? 'border-[#D32F2F] bg-[#D32F2F] text-white shadow-xs'
                    : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50'
                }`}
              >
                {months}m
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Output Breakdown */}
      <div className="mt-5 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Estimated Monthly Installment
            </p>
            <p
              data-testid={
                compact ? 'modal-monthly-installment' : 'inline-monthly-installment'
              }
              className="mt-0.5 font-display text-2xl font-bold text-[#D32F2F] tabular-nums sm:text-3xl"
            >
              {formatPKR(plan.monthlyInstallment)}{' '}
              <span className="text-sm font-medium text-slate-500">/ mo</span>
            </p>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-xs text-slate-500">Financed Balance</p>
            <p className="font-mono text-sm font-semibold text-[#0F172A] tabular-nums">
              {formatPKR(plan.financedPrincipal)}
            </p>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 text-xs text-slate-600">
          <span>
            Down Payment:{' '}
            <strong className="font-mono text-[#0F172A] tabular-nums">
              {formatPKR(plan.downPaymentAmount)}
            </strong>
          </span>
          <span>
            Tenure:{' '}
            <strong className="font-mono text-[#0F172A] tabular-nums">
              {plan.tenureMonths} Months
            </strong>
          </span>
          <span>
            Total Payable Balance:{' '}
            <strong className="font-mono text-[#0F172A] tabular-nums">
              {formatPKR(plan.totalPayable)}
            </strong>
          </span>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#D32F2F] px-4 py-3 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#B71C1C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D32F2F]"
        >
          <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Send This Installment Plan on WhatsApp</span>
        </a>

        <button
          type="button"
          disabled={savingPlan}
          onClick={handleSavePlan}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-3 text-xs font-semibold text-[#0F172A] transition-colors hover:border-slate-400 hover:bg-slate-50 disabled:opacity-60"
        >
          {savedNotice ? (
            <BookmarkCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          ) : (
            <BookmarkPlus className="h-4 w-4 text-[#D32F2F]" aria-hidden="true" />
          )}
          <span>
            {savingPlan
              ? 'Saving...'
              : user && user.emailVerified
                ? 'Save Plan to My Account'
                : 'Sign In to Save Plan'}
          </span>
        </button>
      </div>

      {savedNotice && (
        <p className="mt-2.5 text-xs font-semibold text-emerald-700">
          {savedNotice}
        </p>
      )}
    </div>
  );
}
