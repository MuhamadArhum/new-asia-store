import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Database,
  MessageCircle,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { ShowroomVehicle, useFirebase } from '../contexts/FirebaseContext';
import { buildWhatsAppUrl, formatPKR } from '../utils/dealership';
import {
  BookingRecord,
  BookingStatus,
  InstallmentStatus,
  UserProfileRecord,
  formatFirestoreTimestamp,
} from '../utils/firebaseHelpers';

interface AdminConsoleModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type AdminTab = 'bookings' | 'plans' | 'vehicles' | 'users' | 'settings';

export function AdminConsoleModal({ isOpen, onClose }: AdminConsoleModalProps) {
  const {
    user,
    isAdmin,
    vehicles,
    dealershipSettings,
    adminBookings,
    adminInstallmentRequests,
    adminUsers,
    adminGrants,
    seedCatalogToFirestore,
    updateVehicleAdmin,
    saveDealershipSettingsAdmin,
    updateBookingStatusAdmin,
    deleteBookingAdmin,
    updateInstallmentStatusAdmin,
    toggleUserAdminRole,
  } = useFirebase();

  const [activeTab, setActiveTab] = useState<AdminTab>('bookings');
  const [bookingFilter, setBookingFilter] = useState<'all' | BookingStatus>('all');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Settings draft state
  const [waInput, setWaInput] = useState(dealershipSettings.whatsappNumber);
  const [markupPctInput, setMarkupPctInput] = useState(
    String(Math.round(dealershipSettings.annualMarkupRate * 100)),
  );
  const [noticeInput, setNoticeInput] = useState(
    dealershipSettings.showroomNotice || '',
  );

  useEffect(() => {
    if (isOpen) {
      setWaInput(dealershipSettings.whatsappNumber);
      setMarkupPctInput(
        String(Math.round(dealershipSettings.annualMarkupRate * 100)),
      );
      setNoticeInput(dealershipSettings.showroomNotice || '');
      setFeedback(null);
      setErrorMsg(null);
    }
  }, [isOpen, dealershipSettings]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen || !isAdmin) return null;

  const filteredBookings =
    bookingFilter === 'all'
      ? adminBookings
      : adminBookings.filter((b) => b.status === bookingFilter);

  const pendingBookingsCount = adminBookings.filter(
    (b) => b.status === 'pending',
  ).length;

  const handleSeedCatalog = async () => {
    setBusy(true);
    setFeedback(null);
    setErrorMsg(null);
    try {
      await seedCatalogToFirestore();
      setFeedback(
        'Showroom vehicle catalog & dealership settings synced to Firestore.',
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Sync failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    setErrorMsg(null);
    try {
      const rateDecimal = Math.max(0, Number(markupPctInput) || 0) / 100;
      await saveDealershipSettingsAdmin({
        whatsappNumber: waInput,
        annualMarkupRate: rateDecimal,
        showroomNotice: noticeInput,
      });
      setFeedback('Global dealership settings saved to Firestore.');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to save settings.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-console-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative max-h-[92vh] w-full max-w-6xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-[#0F172A] px-6 py-4 text-white">
          <div>
            <p className="text-xs font-semibold tracking-wider text-[#F59E0B] uppercase">
              Dealership Command Center · {user?.email}
            </p>
            <h2
              id="admin-console-title"
              className="font-display text-2xl font-bold uppercase text-white"
            >
              NEW ASIA VEHICLE — Admin Console
            </h2>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={busy}
              onClick={handleSeedCatalog}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-700 disabled:opacity-60"
            >
              <Database className="h-3.5 w-3.5 text-[#F59E0B]" />
              <span>Sync Catalog to Firestore</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close admin console"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="p-6">
          {/* KPI Summary Strip */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
              <p className="text-xs font-medium text-slate-500">Total Bookings</p>
              <p className="mt-1 font-display text-2xl font-bold text-[#0F172A] tabular-nums">
                {adminBookings.length}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
              <p className="text-xs font-medium text-slate-500">Pending Leads</p>
              <p className="mt-1 font-display text-2xl font-bold text-[#D32F2F] tabular-nums">
                {pendingBookingsCount}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
              <p className="text-xs font-medium text-slate-500">
                Installment Plans
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-[#0F172A] tabular-nums">
                {adminInstallmentRequests.length}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
              <p className="text-xs font-medium text-slate-500">
                Registered Users
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-[#0F172A] tabular-nums">
                {adminUsers.length}
              </p>
            </div>
          </div>

          {feedback && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
              <span>{feedback}</span>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-[#B71C1C]"
            >
              {errorMsg}
            </div>
          )}

          {/* Navigation Tabs */}
          <div
            role="tablist"
            aria-label="Admin console sections"
            className="mt-6 flex flex-wrap gap-1.5 rounded-xl bg-slate-100 p-1.5"
          >
            {(
              [
                { id: 'bookings', label: 'Bookings & Leads' },
                { id: 'plans', label: 'Installment Plans' },
                { id: 'vehicles', label: 'Vehicles & Pricing' },
                { id: 'users', label: 'Users & Roles' },
                { id: 'settings', label: 'Dealership Settings' },
              ] as { id: AdminTab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  setFeedback(null);
                  setErrorMsg(null);
                }}
                className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-[#0F172A] text-white shadow-xs'
                    : 'text-slate-700 hover:bg-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab 1: Bookings & Leads */}
          {activeTab === 'bookings' && (
            <div className="mt-6 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    'all',
                    'pending',
                    'contacted',
                    'scheduled',
                    'completed',
                    'cancelled',
                  ] as const
                ).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setBookingFilter(st)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold capitalize ${
                      bookingFilter === st
                        ? 'border-[#D32F2F] bg-[#D32F2F] text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              {filteredBookings.length === 0 ? (
                <p className="rounded-xl border border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-600">
                  No booking leads match this filter yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {filteredBookings.map((booking) => (
                    <AdminBookingRow
                      key={booking.id}
                      booking={booking}
                      onSave={async (status, notes) => {
                        await updateBookingStatusAdmin(booking.id, status, notes);
                        setFeedback(`Updated booking for ${booking.customerName}.`);
                      }}
                      onDelete={async () => {
                        await deleteBookingAdmin(booking.id);
                        setFeedback(`Removed booking for ${booking.customerName}.`);
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Tab 2: Installment Plans */}
          {activeTab === 'plans' && (
            <div className="mt-6 space-y-3">
              {adminInstallmentRequests.length === 0 ? (
                <p className="rounded-xl border border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-600">
                  No customer installment plans submitted yet.
                </p>
              ) : (
                adminInstallmentRequests.map((plan) => (
                  <div
                    key={plan.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4"
                  >
                    <div>
                      <p className="font-display text-base font-bold uppercase text-[#0F172A]">
                        {plan.vehicleName}
                        {plan.variantName ? ` (${plan.variantName})` : ''}
                      </p>
                      <p className="text-xs text-slate-600">
                        {plan.customerEmail} · Down {plan.downPaymentPct}% (
                        {formatPKR(plan.downPaymentAmount)}) · {plan.tenureMonths}{' '}
                        Months ·{' '}
                        <strong className="font-mono text-[#D32F2F]">
                          {formatPKR(plan.monthlyInstallment)}/mo
                        </strong>
                      </p>
                    </div>

                    <select
                      aria-label={`Status for ${plan.customerEmail}`}
                      value={plan.status}
                      onChange={async (e) => {
                        await updateInstallmentStatusAdmin(
                          plan.id,
                          e.target.value as InstallmentStatus,
                        );
                        setFeedback('Updated installment request status.');
                      }}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#0F172A]"
                    >
                      <option value="submitted">submitted</option>
                      <option value="reviewed">reviewed</option>
                      <option value="approved">approved</option>
                      <option value="declined">declined</option>
                    </select>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Tab 3: Vehicles & Pricing */}
          {activeTab === 'vehicles' && (
            <div className="mt-6 space-y-4">
              {vehicles.map((vehicle) => (
                <AdminVehicleRow
                  key={vehicle.id}
                  vehicle={vehicle}
                  onSave={async (updates) => {
                    await updateVehicleAdmin(vehicle.id, updates);
                    setFeedback(`Updated ${vehicle.shortTitle} pricing & stock.`);
                  }}
                />
              ))}
            </div>
          )}

          {/* Tab 4: Users & Roles */}
          {activeTab === 'users' && (
            <div className="mt-6 space-y-3">
              {adminUsers.length === 0 ? (
                <p className="rounded-xl border border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-600">
                  No registered user profiles found yet.
                </p>
              ) : (
                adminUsers.map((u) => {
                  const isGrantedAdmin =
                    u.role === 'admin' ||
                    adminGrants.some((g) => g.uid === u.uid);
                  const isSelf = u.uid === user?.uid;

                  return (
                    <div
                      key={u.uid}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4"
                    >
                      <div>
                        <p className="text-sm font-bold text-[#0F172A]">
                          {u.displayName}{' '}
                          <span className="font-mono text-xs font-normal text-slate-500">
                            ({u.email})
                          </span>
                        </p>
                        <p className="text-xs text-slate-600">
                          {u.city || 'Pakistan'} {u.phone ? `· ${u.phone}` : ''}{' '}
                          · Joined {formatFirestoreTimestamp(u.createdAt)}
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        <span
                          className={`font-mono text-xs font-semibold uppercase ${
                            isGrantedAdmin ? 'text-[#D32F2F]' : 'text-slate-600'
                          }`}
                        >
                          {isGrantedAdmin ? 'Admin' : 'Customer'}
                        </span>

                        {!isSelf && (
                          <button
                            type="button"
                            onClick={async () => {
                              await toggleUserAdminRole(u, !isGrantedAdmin);
                              setFeedback(
                                `${u.displayName} is now ${
                                  !isGrantedAdmin ? 'Admin' : 'Customer'
                                }.`,
                              );
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
                          >
                            <ShieldCheck className="h-3.5 w-3.5" />
                            <span>
                              {isGrantedAdmin ? 'Revoke Admin' : 'Make Admin'}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* Tab 5: Dealership Settings */}
          {activeTab === 'settings' && (
            <form
              onSubmit={handleSaveSettings}
              className="mt-6 max-w-xl space-y-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-6"
            >
              <div>
                <label
                  htmlFor="admin-wa-number"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
                >
                  Global Dealership WhatsApp Number (923XXXXXXXXX)
                </label>
                <input
                  id="admin-wa-number"
                  type="text"
                  required
                  value={waInput}
                  onChange={(e) => setWaInput(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-[#0F172A]"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-markup-rate"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
                >
                  Annual Financing Markup Rate (%)
                </label>
                <input
                  id="admin-markup-rate"
                  type="number"
                  min={0}
                  max={60}
                  step={1}
                  required
                  value={markupPctInput}
                  onChange={(e) => setMarkupPctInput(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-[#0F172A]"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-showroom-notice"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
                >
                  Showroom Notice (Optional)
                </label>
                <input
                  id="admin-showroom-notice"
                  type="text"
                  maxLength={200}
                  placeholder="e.g. Booking open across Lahore, Faisalabad & Karachi showrooms"
                  value={noticeInput}
                  onChange={(e) => setNoticeInput(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A]"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-[#D32F2F] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#B71C1C] disabled:opacity-60"
              >
                Save Global Settings
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

function AdminBookingRow({
  booking,
  onSave,
  onDelete,
}: {
  booking: BookingRecord;
  onSave: (status: BookingStatus, notes: string) => Promise<void>;
  onDelete: () => Promise<void>;
}) {
  const [status, setStatus] = useState<BookingStatus>(booking.status);
  const [notes, setNotes] = useState(booking.adminNotes || '');
  const [saving, setSaving] = useState(false);

  const customerWaUrl = buildWhatsAppUrl(
    booking.phone,
    `Assalam-o-Alaikum ${booking.customerName}, thank you for contacting NEW ASIA VEHICLE (${booking.city}) regarding the ${booking.vehicleName}.`,
  );

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-bold text-[#0F172A]">
            {booking.customerName}{' '}
            <span className="font-mono text-xs font-normal text-slate-600">
              · {booking.phone}
            </span>
          </p>
          <p className="mt-0.5 text-xs text-slate-600">
            {booking.vehicleName} · {booking.city} · {booking.purpose} ·{' '}
            {formatFirestoreTimestamp(booking.createdAt)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={customerWaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-100"
          >
            <MessageCircle className="h-3.5 w-3.5 text-[#D32F2F]" />
            <span>WhatsApp Customer</span>
          </a>

          <button
            type="button"
            onClick={onDelete}
            aria-label={`Delete booking for ${booking.customerName}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-red-50 hover:text-[#D32F2F]"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-12">
        <select
          aria-label={`Booking status for ${booking.customerName}`}
          value={status}
          onChange={(e) => setStatus(e.target.value as BookingStatus)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] sm:col-span-3"
        >
          <option value="pending">pending</option>
          <option value="contacted">contacted</option>
          <option value="scheduled">scheduled</option>
          <option value="completed">completed</option>
          <option value="cancelled">cancelled</option>
        </select>

        <input
          type="text"
          placeholder="Add dealership follow-up note..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-xs text-[#0F172A] sm:col-span-7"
        />

        <button
          type="button"
          disabled={saving}
          onClick={async () => {
            setSaving(true);
            try {
              await onSave(status, notes);
            } finally {
              setSaving(false);
            }
          }}
          className="rounded-lg bg-[#0F172A] px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 sm:col-span-2"
        >
          {saving ? 'Saving...' : 'Update'}
        </button>
      </div>
    </div>
  );
}

function AdminVehicleRow({
  vehicle,
  onSave,
}: {
  vehicle: ShowroomVehicle;
  onSave: (updates: {
    pricePkr: number;
    inStock: boolean;
    badgeText: string;
    tagline: string;
  }) => Promise<void>;
}) {
  const [pricePkr, setPricePkr] = useState(String(vehicle.pricePkr));
  const [inStock, setInStock] = useState(vehicle.inStock);
  const [badgeText, setBadgeText] = useState(vehicle.badgeText);
  const [tagline, setTagline] = useState(vehicle.tagline);
  const [saving, setSaving] = useState(false);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-lg font-bold uppercase text-[#0F172A]">
          {vehicle.name}
        </h3>
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
          <input
            type="checkbox"
            checked={inStock}
            onChange={(e) => setInStock(e.target.checked)}
            className="h-4 w-4 accent-[#D32F2F]"
          />
          <span>{inStock ? 'In Stock' : 'Out of Stock'}</span>
        </label>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-12">
        <div className="sm:col-span-3">
          <label className="block text-[11px] font-semibold text-slate-500">
            Ex-Showroom Price (PKR)
          </label>
          <input
            type="number"
            min={1000}
            step={1000}
            value={pricePkr}
            onChange={(e) => setPricePkr(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-[#0F172A]"
          />
        </div>

        <div className="sm:col-span-3">
          <label className="block text-[11px] font-semibold text-slate-500">
            Badge Label
          </label>
          <input
            type="text"
            value={badgeText}
            onChange={(e) => setBadgeText(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-[#0F172A]"
          />
        </div>

        <div className="sm:col-span-4">
          <label className="block text-[11px] font-semibold text-slate-500">
            Tagline
          </label>
          <input
            type="text"
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-[#0F172A]"
          />
        </div>

        <div className="flex items-end sm:col-span-2">
          <button
            type="button"
            disabled={saving}
            onClick={async () => {
              setSaving(true);
              try {
                await onSave({
                  pricePkr: Number(pricePkr) || vehicle.pricePkr,
                  inStock,
                  badgeText,
                  tagline,
                });
              } finally {
                setSaving(false);
              }
            }}
            className="w-full rounded-lg bg-[#D32F2F] px-3 py-2 text-xs font-semibold text-white hover:bg-[#B71C1C]"
          >
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
}
