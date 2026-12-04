export type VehicleCategory =
  | 'all'
  | 'commercial'
  | 'electric'
  | 'scooter'
  | 'adventure';

export type CareeraColorId = 'red' | 'green' | 'yellow';

export interface VehicleColorVariant {
  id: CareeraColorId;
  name: string;
  swatchHex: string;
  accentHex: string;
  forkNote: string;
  imageSlotId: string;
  imageSrc: string;
  imageAlt: string;
}

export interface VehicleSpecRow {
  label: string;
  value: string;
}

export interface VehicleModel {
  id: string;
  shortTitle: string;
  name: string;
  category: Exclude<VehicleCategory, 'all'>;
  categoryLabel: string;
  badgeText: string;
  badgeTone: 'crimson' | 'emerald' | 'amber';
  tagline: string;
  pricePkr: number;
  priceNote: string;
  heroSummary: string;
  highlights: string[];
  heroMetrics: { label: string; value: string }[];
  imageSlotId: string;
  imageSrc: string;
  imageAlt: string;
  imageFit?: 'cover' | 'contain';
  specs: VehicleSpecRow[];
  colorVariants?: VehicleColorVariant[];
}

export interface InstallmentResult {
  vehiclePrice: number;
  downPaymentPct: number;
  downPaymentAmount: number;
  financedPrincipal: number;
  tenureMonths: number;
  annualMarkupRate: number;
  totalMarkup: number;
  totalPayable: number;
  monthlyInstallment: number;
}

export type BookingPurpose = 'Personal' | 'Commercial Fleet';

export interface BookingFormData {
  customerName: string;
  phone: string;
  city: string;
  vehicleId: string;
  careeraColorId: CareeraColorId;
  purpose: BookingPurpose;
  notes?: string;
}

export interface BookingErrors {
  customerName?: string;
  phone?: string;
  city?: string;
  vehicleId?: string;
}

export const DEFAULT_WHATSAPP_NUMBER = '923001234567';
export const WHATSAPP_STORAGE_KEY = 'new_asia_whatsapp_number';

export const ALLOWED_TENURES = [6, 12, 18, 24, 36] as const;

export const PAKISTAN_CITIES = [
  'Lahore',
  'Faisalabad',
  'Karachi',
  'Rawalpindi',
  'Islamabad',
  'Multan',
  'Gujranwala',
  'Sialkot',
  'Peshawar',
  'Quetta',
] as const;

export function normalizeWhatsAppNumber(rawInput: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const digits = rawInput.replace(/[^\d]/g, '');

  if (!digits) {
    return {
      valid: false,
      normalized: '',
      error: 'Enter a valid Pakistani WhatsApp number (e.g. 923001234567).',
    };
  }

  let normalized = digits;
  if (normalized.startsWith('0092')) {
    normalized = normalized.slice(2);
  } else if (normalized.startsWith('03') && normalized.length === 11) {
    normalized = `92${normalized.slice(1)}`;
  } else if (normalized.startsWith('3') && normalized.length === 10) {
    normalized = `92${normalized}`;
  }

  if (!/^923\d{9}$/.test(normalized)) {
    return {
      valid: false,
      normalized: '',
      error: 'Use format 923XXXXXXXXX (12 digits starting with 923).',
    };
  }

  return { valid: true, normalized };
}

export function formatPKR(amount: number): string {
  const rounded = Math.round(amount);
  return `PKR ${rounded.toLocaleString('en-PK')}`;
}

export function calculateInstallmentPlan(
  pricePkr: number,
  downPaymentPct: number,
  tenureMonths: number,
  annualMarkupRate = 0.16,
): InstallmentResult {
  const safePrice = Math.max(0, pricePkr);
  const clampedDownPct = Math.min(70, Math.max(20, downPaymentPct));
  const safeTenure = Math.max(1, Math.round(tenureMonths));

  const downPaymentAmount = Math.round((safePrice * clampedDownPct) / 100);
  const financedPrincipal = Math.max(0, safePrice - downPaymentAmount);
  const totalMarkup = Math.round(
    financedPrincipal * annualMarkupRate * (safeTenure / 12),
  );
  const totalPayable = financedPrincipal + totalMarkup;
  const monthlyInstallment = Math.round(totalPayable / safeTenure);

  return {
    vehiclePrice: safePrice,
    downPaymentPct: clampedDownPct,
    downPaymentAmount,
    financedPrincipal,
    tenureMonths: safeTenure,
    annualMarkupRate,
    totalMarkup,
    totalPayable,
    monthlyInstallment,
  };
}

export function validateBookingForm(data: BookingFormData): BookingErrors {
  const errors: BookingErrors = {};

  if (!data.customerName.trim() || data.customerName.trim().length < 2) {
    errors.customerName = 'Please enter your full name (at least 2 characters).';
  }

  const phoneDigits = data.phone.replace(/[^\d]/g, '');
  const isValidPkMobile =
    /^03\d{9}$/.test(phoneDigits) ||
    /^923\d{9}$/.test(phoneDigits) ||
    /^3\d{9}$/.test(phoneDigits);

  if (!isValidPkMobile) {
    errors.phone = 'Enter a valid Pakistani mobile number (e.g. 0300-1234567).';
  }

  if (!data.city.trim()) {
    errors.city = 'Please select your city.';
  }

  if (!data.vehicleId.trim()) {
    errors.vehicleId = 'Please choose a vehicle model.';
  }

  return errors;
}

export function buildWhatsAppUrl(whatsappNumber: string, message: string): string {
  const check = normalizeWhatsAppNumber(whatsappNumber);
  const targetNumber = check.valid ? check.normalized : DEFAULT_WHATSAPP_NUMBER;
  return `https://wa.me/${targetNumber}?text=${encodeURIComponent(message)}`;
}

export function buildVehicleInquiryMessage(
  vehicleName: string,
  variantName?: string,
): string {
  const variantLine = variantName ? ` (${variantName})` : '';
  return `Assalam-o-Alaikum NEW ASIA VEHICLE, I would like to inquire about the ${vehicleName}${variantLine}. Please share current showroom availability, pricing, and delivery timeline.`;
}

export function buildInstallmentPlanMessage(
  vehicleName: string,
  variantName: string | undefined,
  plan: InstallmentResult,
): string {
  const variantLine = variantName ? ` - ${variantName}` : '';
  return [
    `Assalam-o-Alaikum NEW ASIA VEHICLE, please share formal financing details for this installment estimate:`,
    `• Model: ${vehicleName}${variantLine}`,
    `• Vehicle Price: ${formatPKR(plan.vehiclePrice)}`,
    `• Down Payment (${plan.downPaymentPct}%): ${formatPKR(plan.downPaymentAmount)}`,
    `• Financed Amount: ${formatPKR(plan.financedPrincipal)}`,
    `• Tenure: ${plan.tenureMonths} Months`,
    `• Est. Monthly Installment: ${formatPKR(plan.monthlyInstallment)} / month`,
  ].join('\n');
}

export function buildBookingMessage(
  data: BookingFormData,
  vehicleName: string,
  variantName?: string,
): string {
  const variantLine = variantName ? ` (${variantName})` : '';
  const lines = [
    `Assalam-o-Alaikum NEW ASIA VEHICLE Dealership Desk,`,
    `I want to book a Test Ride / Request an Official Quotation:`,
    `• Customer Name: ${data.customerName.trim()}`,
    `• Phone: ${data.phone.trim()}`,
    `• City: ${data.city}`,
    `• Vehicle: ${vehicleName}${variantLine}`,
    `• Purpose: ${data.purpose}`,
  ];
  if (data.notes?.trim()) {
    lines.push(`• Notes: ${data.notes.trim()}`);
  }
  return lines.join('\n');
}
