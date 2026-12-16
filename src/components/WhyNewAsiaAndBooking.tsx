import { useEffect, useState } from 'react';
import {
  BatteryCharging,
  CheckCircle2,
  Copy,
  Landmark,
  MessageCircle,
  ShieldCheck,
  UserPlus,
  Wrench,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useFirebase } from '../contexts/FirebaseContext';
import {
  BookingErrors,
  BookingFormData,
  BookingPurpose,
  CareeraColorId,
  PAKISTAN_CITIES,
  buildBookingMessage,
  buildWhatsAppUrl,
  validateBookingForm,
} from '../utils/dealership';
import { Tilt3DCard } from './Tilt3DCard';

interface WhyNewAsiaAndBookingProps {
  whatsappNumber: string;
  selectedCareeraColor: CareeraColorId;
  onSelectCareeraColor: (colorId: CareeraColorId) => void;
  onOpenAuth: (tab?: 'signin' | 'signup') => void;
}

const VALUE_PILLARS = [
  {
    icon: Wrench,
    title: 'Nationwide Spare Parts',
    description:
      'Genuine OEM engine, body, and drivetrain components stocked across major Pakistani dealership hubs.',
  },
  {
    icon: BatteryCharging,
    title: 'High Fuel & Battery Economy',
    description:
      'Euro-2 water-cooled efficiency and 100% electric RAMZA drivetrains engineered to maximize daily net earnings.',
  },
  {
    icon: ShieldCheck,
    title: 'Heavy-Duty Pakistani Road Suspension',
    description:
      'Reinforced tubular frames, inverted USD forks, and commercial shock absorbers tuned for rough urban and northern terrain.',
  },
  {
    icon: Landmark,
    title: 'Easy Dealership Financing',
    description:
      'Transparent PKR installment plans from 6 to 36 months with rapid dealership verification for personal and fleet buyers.',
  },
] as const;

export function WhyNewAsiaAndBooking({
  whatsappNumber,
  selectedCareeraColor,
  onSelectCareeraColor,
  onOpenAuth,
}: WhyNewAsiaAndBookingProps) {
  const { user, userProfile, vehicles, createBookingLead } = useFirebase();

  const [formData, setFormData] = useState<BookingFormData>({
    customerName: '',
    phone: '',
    city: 'Lahore',
    vehicleId: 'careera-250',
    careeraColorId: selectedCareeraColor,
    purpose: 'Personal',
  });

  const [errors, setErrors] = useState<BookingErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState<{
    message: string;
    waUrl: string;
    savedToCloud: boolean;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (userProfile) {
      setFormData((prev) => ({
        ...prev,
        customerName: prev.customerName || userProfile.displayName || '',
        phone: prev.phone || userProfile.phone || '',
        city: userProfile.city || prev.city,
      }));
    }
  }, [userProfile]);

  const selectedVehicle =
    vehicles.find((v) => v.id === formData.vehicleId) ?? vehicles[0];

  const activeVariant =
    selectedVehicle.id === 'careera-250'
      ? selectedVehicle.colorVariants?.find(
          (c) => c.id === selectedCareeraColor,
        ) ?? selectedVehicle.colorVariants?.[0]
      : undefined;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const payload: BookingFormData = {
      ...formData,
      careeraColorId: selectedCareeraColor,
    };

    const validationErrors = validateBookingForm(payload);
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      setSubmittedResult(null);
      return;
    }

    setSubmitting(true);
    let savedToCloud = false;
    try {
      if (user && user.emailVerified) {
        const docId = await createBookingLead(payload, selectedVehicle.name);
        savedToCloud = Boolean(docId);
      }

      const message = buildBookingMessage(
        payload,
        selectedVehicle.name,
        activeVariant?.name,
      );
      const waUrl = buildWhatsAppUrl(whatsappNumber, message);
      setSubmittedResult({ message, waUrl, savedToCloud });
      setCopied(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyMessage = async () => {
    if (!submittedResult) return;
    try {
      await navigator.clipboard.writeText(submittedResult.message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <>
      {/* 4-Column Engineering Pavilion Strip */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-white py-16 text-[#0F172A] sm:py-20">
        <div
          aria-hidden="true"
          className="showroom-floor-perspective pointer-events-none absolute inset-x-0 bottom-0 h-28 opacity-55"
        >
          <div className="showroom-floor-grid h-40 w-full" />
        </div>

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0.96, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.02 }}
            transition={{ duration: 0.35 }}
            className="max-w-2xl"
          >
            <p className="text-xs font-bold tracking-[0.16em] text-[#D32F2F] uppercase">
              Why Choose NEW ASIA VEHICLE
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight uppercase text-[#0F172A] sm:text-4xl">
              Engineered for Reliability Across Pakistan
            </h2>
          </motion.div>

          <div className="showroom-card-perspective mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {VALUE_PILLARS.map((pillar, index) => {
              const Icon = pillar.icon;
              return (
                <motion.div
                  key={pillar.title}
                  initial={{ opacity: 0.96, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.02 }}
                  transition={{
                    duration: 0.3,
                    delay: index * 0.04,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="showroom-card-perspective"
                >
                  <Tilt3DCard
                    maxTilt={7}
                    className="h-full rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:border-slate-300"
                  >
                    <div className="spatial-depth-md inline-flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-[#D32F2F] ring-1 ring-red-200">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="spatial-depth-sm mt-4 font-display text-xl font-bold tracking-wide uppercase text-[#0F172A]">
                      {pillar.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {pillar.description}
                    </p>
                  </Tilt3DCard>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Dealership Booking Form (#dealerships) */}
      <section
        id="dealerships"
        className="overflow-x-clip bg-[#F8FAFC] py-16 text-[#0F172A] sm:py-20"
      >
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-5">
            <p className="text-xs font-bold tracking-[0.16em] text-[#D32F2F] uppercase">
              Direct Dealership Desk
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight uppercase text-[#0F172A] sm:text-4xl">
              Book a Test Ride / Request Quotation
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              Submit your inquiry below to generate an instant formatted
              dealership quotation for personal ownership or commercial fleet
              deployment in Lahore, Faisalabad, Karachi, Rawalpindi, and
              nationwide hubs.
            </p>

            <div className="mt-8 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Active Dealership WhatsApp Desk
                </p>
                <p className="mt-1 font-mono text-base font-semibold text-[#D32F2F] tabular-nums">
                  +{whatsappNumber}
                </p>
              </div>
              <div className="border-t border-slate-200 pt-4 text-xs leading-relaxed text-slate-600">
                {user && user.emailVerified ? (
                  <span>
                    Signed in as <strong className="text-[#0F172A]">{user.email}</strong> — your bookings
                    automatically sync to your account and our Dealership Admin
                    Desk.
                  </span>
                ) : (
                  <span>
                    Want to track your booking status online?{' '}
                    <button
                      type="button"
                      onClick={() => onOpenAuth('signup')}
                      className="font-semibold text-[#D32F2F] underline-offset-2 hover:underline"
                    >
                      Create a free customer account
                    </button>{' '}
                    before or after submitting.
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="showroom-card-perspective lg:col-span-7">
            <Tilt3DCard maxTilt={2.5} className="rounded-2xl">
              <form
                noValidate
                onSubmit={handleSubmit}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_18px_48px_-16px_rgba(15,23,42,0.14)] sm:p-8"
              >
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  {/* Customer Name */}
                  <div>
                    <label
                      htmlFor="booking-name"
                      className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
                    >
                      Customer Name
                    </label>
                    <input
                      id="booking-name"
                      type="text"
                      required
                      placeholder="e.g. Muhammad Usman"
                      value={formData.customerName}
                      onChange={(e) => {
                        setFormData((prev) => ({
                          ...prev,
                          customerName: e.target.value,
                        }));
                        if (errors.customerName) {
                          setErrors((prev) => ({ ...prev, customerName: undefined }));
                        }
                      }}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#D32F2F] focus:outline-none focus:ring-2 focus:ring-[#D32F2F]/20"
                    />
                    {errors.customerName && (
                      <p role="alert" className="mt-1.5 text-xs font-medium text-[#D32F2F]">
                        {errors.customerName}
                      </p>
                    )}
                  </div>

                  {/* Phone Number */}
                  <div>
                    <label
                      htmlFor="booking-phone"
                      className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
                    >
                      Phone Number
                    </label>
                    <input
                      id="booking-phone"
                      type="tel"
                      required
                      placeholder="e.g. 0300-1234567"
                      value={formData.phone}
                      onChange={(e) => {
                        setFormData((prev) => ({ ...prev, phone: e.target.value }));
                        if (errors.phone) {
                          setErrors((prev) => ({ ...prev, phone: undefined }));
                        }
                      }}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-[#0F172A] placeholder:font-sans placeholder:text-slate-400 focus:border-[#D32F2F] focus:outline-none focus:ring-2 focus:ring-[#D32F2F]/20"
                    />
                    {errors.phone && (
                      <p role="alert" className="mt-1.5 text-xs font-medium text-[#D32F2F]">
                        {errors.phone}
                      </p>
                    )}
                  </div>

                  {/* City */}
                  <div>
                    <label
                      htmlFor="booking-city"
                      className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
                    >
                      City
                    </label>
                    <select
                      id="booking-city"
                      value={formData.city}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, city: e.target.value }))
                      }
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#D32F2F] focus:outline-none focus:ring-2 focus:ring-[#D32F2F]/20"
                    >
                      {PAKISTAN_CITIES.map((city) => (
                        <option key={city} value={city}>
                          {city}
                        </option>
                      ))}
                    </select>
                    {errors.city && (
                      <p role="alert" className="mt-1.5 text-xs font-medium text-[#D32F2F]">
                        {errors.city}
                      </p>
                    )}
                  </div>

                  {/* Selected Vehicle */}
                  <div>
                    <label
                      htmlFor="booking-vehicle"
                      className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
                    >
                      Selected Vehicle
                    </label>
                    <select
                      id="booking-vehicle"
                      value={formData.vehicleId}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          vehicleId: e.target.value,
                        }))
                      }
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#D32F2F] focus:outline-none focus:ring-2 focus:ring-[#D32F2F]/20"
                    >
                      {vehicles.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.shortTitle}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Conditional Color Selection when Careera 250CC is chosen */}
                {selectedVehicle.colorVariants && (
                  <div className="mt-5">
                    <span className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                      CAREERA 250CC Color Preference
                    </span>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {selectedVehicle.colorVariants.map((variant) => {
                        const isActive = variant.id === selectedCareeraColor;
                        return (
                          <button
                            key={variant.id}
                            type="button"
                            aria-pressed={isActive}
                            onClick={() => onSelectCareeraColor(variant.id)}
                            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D32F2F] ${
                              isActive
                                ? 'border-[#D32F2F] bg-red-50 text-[#0F172A]'
                                : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400'
                            }`}
                          >
                            <span
                              className="h-3 w-3 rounded-full"
                              style={{ backgroundColor: variant.swatchHex }}
                              aria-hidden="true"
                            />
                            <span>{variant.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Purpose: Personal / Commercial Fleet */}
                <div className="mt-5">
                  <span className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                    Purpose
                  </span>
                  <div
                    role="radiogroup"
                    aria-label="Booking purpose"
                    className="mt-2 grid grid-cols-2 gap-3"
                  >
                    {(['Personal', 'Commercial Fleet'] as BookingPurpose[]).map(
                      (purposeOption) => {
                        const isSelected = formData.purpose === purposeOption;
                        return (
                          <button
                            key={purposeOption}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            onClick={() =>
                              setFormData((prev) => ({
                                ...prev,
                                purpose: purposeOption,
                              }))
                            }
                            className={`rounded-lg border px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D32F2F] ${
                              isSelected
                                ? 'border-[#D32F2F] bg-red-50 text-[#B71C1C]'
                                : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400'
                            }`}
                          >
                            {purposeOption}
                          </button>
                        );
                      },
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#D32F2F] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#B71C1C] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D32F2F]"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {submitting
                      ? 'Saving & Preparing Quotation...'
                      : 'Prepare WhatsApp Test Ride / Quotation'}
                  </span>
                </button>

                {/* Confirmation Summary + Direct WhatsApp Link */}
                {submittedResult && (
                  <div
                    data-testid="booking-confirmation"
                    className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-5"
                  >
                    <div className="flex items-start gap-3">
                      <CheckCircle2
                        className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
                        aria-hidden="true"
                      />
                      <div className="flex-1">
                        <h3 className="text-sm font-bold text-emerald-950">
                          {submittedResult.savedToCloud
                            ? 'Booking Saved to Account & Ready for WhatsApp'
                            : 'Quotation Message Ready for WhatsApp'}
                        </h3>
                        <pre className="mt-2 whitespace-pre-wrap rounded-lg border border-emerald-200 bg-white p-3 font-sans text-xs leading-relaxed text-[#0F172A]">
                          {submittedResult.message}
                        </pre>
                        <div className="mt-4 flex flex-wrap items-center gap-3">
                          <a
                            href={submittedResult.waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 rounded-lg bg-[#D32F2F] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#B71C1C]"
                          >
                            <MessageCircle className="h-4 w-4" aria-hidden="true" />
                            <span>Send on WhatsApp Now</span>
                          </a>

                          <button
                            type="button"
                            onClick={handleCopyMessage}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-[#0F172A] transition-colors hover:bg-slate-50"
                          >
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{copied ? 'Copied' : 'Copy Message'}</span>
                          </button>

                          {!submittedResult.savedToCloud && (
                            <button
                              type="button"
                              onClick={() => onOpenAuth('signup')}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100"
                            >
                              <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Sign Up to Track Status</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </form>
            </Tilt3DCard>
          </div>
        </div>
      </section>
    </>
  );
}
