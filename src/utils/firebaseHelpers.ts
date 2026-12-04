import { BookingFormData, CareeraColorId, normalizeWhatsAppNumber } from './dealership';

export type UserRole = 'customer' | 'admin';
export type BookingStatus =
  | 'pending'
  | 'contacted'
  | 'scheduled'
  | 'completed'
  | 'cancelled';
export type InstallmentStatus =
  | 'submitted'
  | 'reviewed'
  | 'approved'
  | 'declined';

export interface UserProfileRecord {
  uid: string;
  displayName: string;
  email: string;
  phone?: string;
  city?: string;
  role: UserRole;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BookingRecord {
  id: string;
  userId: string;
  customerName: string;
  phone: string;
  city: string;
  vehicleId: string;
  vehicleName: string;
  careeraColorId: CareeraColorId;
  purpose: 'Personal' | 'Commercial Fleet';
  status: BookingStatus;
  adminNotes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface InstallmentRequestRecord {
  id: string;
  userId: string;
  customerEmail: string;
  vehicleId: string;
  vehicleName: string;
  variantName?: string;
  vehiclePricePkr: number;
  downPaymentPct: number;
  downPaymentAmount: number;
  financedPrincipal: number;
  tenureMonths: number;
  monthlyInstallment: number;
  status: InstallmentStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DealershipSettingsRecord {
  whatsappNumber: string;
  annualMarkupRate: number;
  showroomNotice?: string;
}

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

export function isValidFirestoreDocId(id: string): boolean {
  return id.length >= 1 && id.length <= 128 && VALID_ID_REGEX.test(id);
}

export function clampString(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function sanitizeUserProfileCreate(input: {
  uid: string;
  displayName: string;
  email: string;
  phone?: string;
  city?: string;
}): {
  uid: string;
  displayName: string;
  email: string;
  role: 'customer';
  phone?: string;
  city?: string;
} {
  const displayName = clampString(input.displayName || 'Customer', 80);
  const safeName = displayName.length >= 2 ? displayName : 'Customer';
  const email = clampString(input.email, 120);
  const phone = input.phone ? clampString(input.phone, 24) : '';
  const city = input.city ? clampString(input.city, 50) : '';

  const payload: {
    uid: string;
    displayName: string;
    email: string;
    role: 'customer';
    phone?: string;
    city?: string;
  } = {
    uid: clampString(input.uid, 128),
    displayName: safeName,
    email,
    role: 'customer',
  };

  if (phone) payload.phone = phone;
  if (city) payload.city = city;
  return payload;
}

export function sanitizeBookingCreate(
  userId: string,
  form: BookingFormData,
  vehicleName: string,
): {
  userId: string;
  customerName: string;
  phone: string;
  city: string;
  vehicleId: string;
  vehicleName: string;
  careeraColorId: CareeraColorId;
  purpose: 'Personal' | 'Commercial Fleet';
  status: 'pending';
} {
  return {
    userId: clampString(userId, 128),
    customerName: clampString(form.customerName, 80),
    phone: clampString(form.phone, 24),
    city: clampString(form.city, 50),
    vehicleId: clampString(form.vehicleId, 64),
    vehicleName: clampString(vehicleName, 120),
    careeraColorId: form.careeraColorId,
    purpose: form.purpose,
    status: 'pending',
  };
}

export function sanitizeDealershipSettings(input: {
  whatsappNumber: string;
  annualMarkupRate: number;
  showroomNotice?: string;
}): {
  valid: boolean;
  error?: string;
  payload?: DealershipSettingsRecord;
} {
  const numCheck = normalizeWhatsAppNumber(input.whatsappNumber);
  if (!numCheck.valid) {
    return { valid: false, error: numCheck.error };
  }

  const clampedRate = Math.min(
    0.6,
    Math.max(0, Number(input.annualMarkupRate.toFixed(4))),
  );
  const notice = input.showroomNotice
    ? clampString(input.showroomNotice, 200)
    : '';

  const payload: DealershipSettingsRecord = {
    whatsappNumber: numCheck.normalized,
    annualMarkupRate: clampedRate,
  };
  if (notice) {
    payload.showroomNotice = notice;
  }

  return { valid: true, payload };
}

export function formatFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';

  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Please sign in instead.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Please verify your credentials.';
    case 'auth/popup-closed-by-user':
      return 'Sign-in popup was closed before completing login.';
    case 'auth/popup-blocked':
      return 'Sign-in popup was blocked by your browser. Please allow popups and try again.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-up is not yet enabled in Firebase Console (Authentication -> Sign-in method -> Email/Password). You can sign in immediately with Google or enable Email/Password in Firebase Console.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    default:
      return error instanceof Error
        ? error.message
        : 'Authentication failed. Please try again.';
  }
}

export function formatFirestoreTimestamp(value: unknown): string {
  if (!value) return 'Just now';
  if (
    typeof value === 'object' &&
    value !== null &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate().toLocaleDateString('en-PK', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
  return 'Just now';
}
