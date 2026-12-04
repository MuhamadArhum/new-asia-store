import {
  ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { VEHICLE_LINEUP } from '../data/vehicles';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from '../firebase';
import {
  BookingFormData,
  DEFAULT_WHATSAPP_NUMBER,
  InstallmentResult,
  VehicleModel,
  WHATSAPP_STORAGE_KEY,
  normalizeWhatsAppNumber,
} from '../utils/dealership';
import {
  BookingRecord,
  BookingStatus,
  DealershipSettingsRecord,
  InstallmentRequestRecord,
  InstallmentStatus,
  UserProfileRecord,
  clampString,
  sanitizeBookingCreate,
  sanitizeDealershipSettings,
  sanitizeUserProfileCreate,
} from '../utils/firebaseHelpers';

export interface ShowroomVehicle extends VehicleModel {
  inStock: boolean;
}

interface SignUpPayload {
  displayName: string;
  email: string;
  password: string;
  phone?: string;
  city?: string;
}

interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  userProfile: UserProfileRecord | null;
  isAdmin: boolean;
  vehicles: ShowroomVehicle[];
  dealershipSettings: DealershipSettingsRecord;
  whatsappNumber: string;
  setLocalWhatsAppNumber: (num: string) => void;
  myBookings: BookingRecord[];
  myInstallmentRequests: InstallmentRequestRecord[];
  adminBookings: BookingRecord[];
  adminInstallmentRequests: InstallmentRequestRecord[];
  adminUsers: UserProfileRecord[];
  adminGrants: { uid: string; email: string; grantedBy: string }[];
  signInWithGoogle: () => Promise<void>;
  signUpWithEmail: (payload: SignUpPayload) => Promise<{ needsVerification: boolean }>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshUserVerification: () => Promise<boolean>;
  signOutUser: () => Promise<void>;
  updateOwnProfile: (updates: {
    displayName: string;
    phone?: string;
    city?: string;
  }) => Promise<void>;
  createBookingLead: (form: BookingFormData, vehicleName: string) => Promise<string | null>;
  cancelOwnBooking: (bookingId: string) => Promise<void>;
  saveInstallmentPlanRequest: (args: {
    vehicle: ShowroomVehicle;
    variantName?: string;
    plan: InstallmentResult;
  }) => Promise<string | null>;
  seedCatalogToFirestore: () => Promise<void>;
  updateVehicleAdmin: (
    vehicleId: string,
    updates: {
      pricePkr: number;
      inStock: boolean;
      badgeText: string;
      tagline: string;
    },
  ) => Promise<void>;
  saveDealershipSettingsAdmin: (settings: DealershipSettingsRecord) => Promise<void>;
  updateBookingStatusAdmin: (
    bookingId: string,
    status: BookingStatus,
    adminNotes: string,
  ) => Promise<void>;
  deleteBookingAdmin: (bookingId: string) => Promise<void>;
  updateInstallmentStatusAdmin: (
    requestId: string,
    status: InstallmentStatus,
  ) => Promise<void>;
  toggleUserAdminRole: (targetUser: UserProfileRecord, makeAdmin: boolean) => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

function readLocalWhatsAppFallback(): string {
  try {
    const stored = window.localStorage.getItem(WHATSAPP_STORAGE_KEY);
    if (stored) {
      const check = normalizeWhatsAppNumber(stored);
      if (check.valid) return check.normalized;
    }
  } catch {
    // Ignore storage errors in restricted frames
  }
  return DEFAULT_WHATSAPP_NUMBER;
}

export function FirebaseProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfileRecord | null>(null);
  const [hasAdminGrantDoc, setHasAdminGrantDoc] = useState(false);

  const [firestoreVehicleOverrides, setFirestoreVehicleOverrides] = useState<
    Record<string, Partial<ShowroomVehicle>>
  >({});

  const [localWhatsAppOverride, setLocalWhatsAppOverride] = useState<string | null>(
    () => {
      try {
        const stored = window.localStorage.getItem(WHATSAPP_STORAGE_KEY);
        if (stored) {
          const check = normalizeWhatsAppNumber(stored);
          if (check.valid) return check.normalized;
        }
      } catch {
        // Ignore
      }
      return null;
    },
  );

  const [dealershipSettings, setDealershipSettings] =
    useState<DealershipSettingsRecord>({
      whatsappNumber: readLocalWhatsAppFallback(),
      annualMarkupRate: 0.16,
      showroomNotice: '',
    });

  const [myBookings, setMyBookings] = useState<BookingRecord[]>([]);
  const [myInstallmentRequests, setMyInstallmentRequests] = useState<
    InstallmentRequestRecord[]
  >([]);

  const [adminBookings, setAdminBookings] = useState<BookingRecord[]>([]);
  const [adminInstallmentRequests, setAdminInstallmentRequests] = useState<
    InstallmentRequestRecord[]
  >([]);
  const [adminUsers, setAdminUsers] = useState<UserProfileRecord[]>([]);
  const [adminGrants, setAdminGrants] = useState<
    { uid: string; email: string; grantedBy: string }[]
  >([]);

  // 1. Auth state listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setUserProfile(null);
        setHasAdminGrantDoc(false);
        setMyBookings([]);
        setMyInstallmentRequests([]);
        setAdminBookings([]);
        setAdminInstallmentRequests([]);
        setAdminUsers([]);
        setAdminGrants([]);
      }
    });
    return () => unsubscribe();
  }, []);

  // 2. Public showroom catalog listener (/vehicles)
  useEffect(() => {
    const vehiclesRef = collection(db, 'vehicles');
    const unsubscribe = onSnapshot(
      vehiclesRef,
      (snapshot) => {
        const nextOverrides: Record<string, Partial<ShowroomVehicle>> = {};
        snapshot.forEach((docSnap) => {
          const data = docSnap.data() as Partial<ShowroomVehicle>;
          nextOverrides[docSnap.id] = data;
        });
        setFirestoreVehicleOverrides(nextOverrides);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'vehicles');
      },
    );
    return () => unsubscribe();
  }, []);

  // 3. Public dealership settings listener (/settings/dealership)
  useEffect(() => {
    const settingsRef = doc(db, 'settings', 'dealership');
    const unsubscribe = onSnapshot(
      settingsRef,
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data() as Partial<DealershipSettingsRecord>;
          setDealershipSettings({
            whatsappNumber:
              typeof data.whatsappNumber === 'string'
                ? data.whatsappNumber
                : DEFAULT_WHATSAPP_NUMBER,
            annualMarkupRate:
              typeof data.annualMarkupRate === 'number'
                ? data.annualMarkupRate
                : 0.16,
            showroomNotice:
              typeof data.showroomNotice === 'string' ? data.showroomNotice : '',
          });
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'settings/dealership');
      },
    );
    return () => unsubscribe();
  }, []);

  // 4. Verified user profile & admin grant listener
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) {
      setUserProfile(null);
      setHasAdminGrantDoc(false);
      return;
    }

    const userDocRef = doc(db, 'users', user.uid);
    const adminDocRef = doc(db, 'admins', user.uid);

    const unsubProfile = onSnapshot(
      userDocRef,
      async (docSnap) => {
        if (docSnap.exists()) {
          setUserProfile(docSnap.data() as UserProfileRecord);
        } else {
          // Auto-provision user profile on first verified sign-in
          const profilePayload = sanitizeUserProfileCreate({
            uid: user.uid,
            displayName:
              user.displayName || user.email?.split('@')[0] || 'Customer',
            email: user.email || '',
          });
          try {
            await setDoc(userDocRef, {
              ...profilePayload,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } catch (error) {
            handleFirestoreError(error, OperationType.CREATE, `users/${user.uid}`);
          }
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
      },
    );

    const unsubAdmin = onSnapshot(
      adminDocRef,
      (docSnap) => {
        setHasAdminGrantDoc(docSnap.exists());
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `admins/${user.uid}`);
      },
    );

    return () => {
      unsubProfile();
      unsubAdmin();
    };
  }, [authReady, user]);

  const isAdmin = Boolean(
    authReady &&
      user &&
      user.emailVerified &&
      (user.email === BOOTSTRAPPED_ADMIN_EMAIL || hasAdminGrantDoc),
  );

  // 5. Verified user's own bookings & installment requests
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) {
      setMyBookings([]);
      setMyInstallmentRequests([]);
      return;
    }

    const myBookingsQuery = query(
      collection(db, 'bookings'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc'),
    );
    const unsubBookings = onSnapshot(
      myBookingsQuery,
      (snap) => {
        const list: BookingRecord[] = [];
        snap.forEach((d) =>
          list.push({ id: d.id, ...(d.data() as Omit<BookingRecord, 'id'>) }),
        );
        setMyBookings(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'bookings');
      },
    );

    const myPlansQuery = query(
      collection(db, 'installmentRequests'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc'),
    );
    const unsubPlans = onSnapshot(
      myPlansQuery,
      (snap) => {
        const list: InstallmentRequestRecord[] = [];
        snap.forEach((d) =>
          list.push({
            id: d.id,
            ...(d.data() as Omit<InstallmentRequestRecord, 'id'>),
          }),
        );
        setMyInstallmentRequests(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'installmentRequests');
      },
    );

    return () => {
      unsubBookings();
      unsubPlans();
    };
  }, [authReady, user]);

  // 6. Admin console live listeners (only attached when isAdmin === true)
  useEffect(() => {
    if (!isAdmin) {
      setAdminBookings([]);
      setAdminInstallmentRequests([]);
      setAdminUsers([]);
      setAdminGrants([]);
      return;
    }

    const unsubAllBookings = onSnapshot(
      query(collection(db, 'bookings'), orderBy('createdAt', 'desc')),
      (snap) => {
        const list: BookingRecord[] = [];
        snap.forEach((d) =>
          list.push({ id: d.id, ...(d.data() as Omit<BookingRecord, 'id'>) }),
        );
        setAdminBookings(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'bookings'),
    );

    const unsubAllPlans = onSnapshot(
      query(collection(db, 'installmentRequests'), orderBy('createdAt', 'desc')),
      (snap) => {
        const list: InstallmentRequestRecord[] = [];
        snap.forEach((d) =>
          list.push({
            id: d.id,
            ...(d.data() as Omit<InstallmentRequestRecord, 'id'>),
          }),
        );
        setAdminInstallmentRequests(list);
      },
      (error) =>
        handleFirestoreError(error, OperationType.LIST, 'installmentRequests'),
    );

    const unsubAllUsers = onSnapshot(
      query(collection(db, 'users'), orderBy('createdAt', 'desc')),
      (snap) => {
        const list: UserProfileRecord[] = [];
        snap.forEach((d) => list.push(d.data() as UserProfileRecord));
        setAdminUsers(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'users'),
    );

    const unsubAdmins = onSnapshot(
      collection(db, 'admins'),
      (snap) => {
        const list: { uid: string; email: string; grantedBy: string }[] = [];
        snap.forEach((d) =>
          list.push(d.data() as { uid: string; email: string; grantedBy: string }),
        );
        setAdminGrants(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'admins'),
    );

    return () => {
      unsubAllBookings();
      unsubAllPlans();
      unsubAllUsers();
      unsubAdmins();
    };
  }, [isAdmin]);

  const vehicles = useMemo<ShowroomVehicle[]>(() => {
    return VEHICLE_LINEUP.map((base) => {
      const override = firestoreVehicleOverrides[base.id];
      return {
        ...base,
        shortTitle: override?.shortTitle ?? base.shortTitle,
        name: override?.name ?? base.name,
        badgeText: override?.badgeText ?? base.badgeText,
        tagline: override?.tagline ?? base.tagline,
        pricePkr:
          typeof override?.pricePkr === 'number'
            ? override.pricePkr
            : base.pricePkr,
        inStock:
          typeof override?.inStock === 'boolean' ? override.inStock : true,
      };
    });
  }, [firestoreVehicleOverrides]);

  const whatsappNumber =
    localWhatsAppOverride ?? dealershipSettings.whatsappNumber;

  const setLocalWhatsAppNumber = useCallback((num: string) => {
    setLocalWhatsAppOverride(num);
    try {
      window.localStorage.setItem(WHATSAPP_STORAGE_KEY, num);
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Auth Methods
  const signInWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
  }, []);

  const signUpWithEmail = useCallback(
    async (payload: SignUpPayload): Promise<{ needsVerification: boolean }> => {
      const credential = await createUserWithEmailAndPassword(
        auth,
        payload.email.trim(),
        payload.password,
      );

      const safeName = clampString(payload.displayName, 80);
      await updateProfile(credential.user, { displayName: safeName });

      if (!credential.user.emailVerified) {
        await sendEmailVerification(credential.user);
        return { needsVerification: true };
      }

      const profileData = sanitizeUserProfileCreate({
        uid: credential.user.uid,
        displayName: safeName,
        email: payload.email.trim(),
        phone: payload.phone,
        city: payload.city,
      });

      try {
        await setDoc(doc(db, 'users', credential.user.uid), {
          ...profileData,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.CREATE,
          `users/${credential.user.uid}`,
        );
      }
      return { needsVerification: false };
    },
    [],
  );

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    },
    [],
  );

  const resendVerificationEmail = useCallback(async () => {
    if (auth.currentUser && !auth.currentUser.emailVerified) {
      await sendEmailVerification(auth.currentUser);
    }
  }, []);

  const refreshUserVerification = useCallback(async () => {
    if (!auth.currentUser) return false;
    await reload(auth.currentUser);
    const refreshed = auth.currentUser;
    setUser(refreshed ? ({ ...refreshed } as User) : null);
    return Boolean(refreshed?.emailVerified);
  }, []);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
  }, []);

  // User Profile & Customer Data Mutations
  const updateOwnProfile = useCallback(
    async (updates: { displayName: string; phone?: string; city?: string }) => {
      if (!auth.currentUser) return;
      const uid = auth.currentUser.uid;
      const existingSnap = await getDoc(doc(db, 'users', uid));
      if (!existingSnap.exists()) return;

      const safeDisplayName = clampString(updates.displayName, 80);
      const safePhone = updates.phone ? clampString(updates.phone, 24) : '';
      const safeCity = updates.city ? clampString(updates.city, 50) : '';

      const patch: Record<string, unknown> = {
        displayName: safeDisplayName.length >= 2 ? safeDisplayName : 'Customer',
        updatedAt: serverTimestamp(),
      };
      if (safePhone) patch.phone = safePhone;
      if (safeCity) patch.city = safeCity;

      try {
        await updateDoc(doc(db, 'users', uid), patch);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
      }
    },
    [],
  );

  const createBookingLead = useCallback(
    async (form: BookingFormData, vehicleName: string): Promise<string | null> => {
      if (!auth.currentUser || !auth.currentUser.emailVerified) {
        return null;
      }
      const payload = sanitizeBookingCreate(
        auth.currentUser.uid,
        form,
        vehicleName,
      );
      try {
        const docRef = await addDoc(collection(db, 'bookings'), {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return docRef.id;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, 'bookings');
      }
    },
    [],
  );

  const cancelOwnBooking = useCallback(async (bookingId: string) => {
    try {
      await updateDoc(doc(db, 'bookings', bookingId), {
        status: 'cancelled',
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.UPDATE,
        `bookings/${bookingId}`,
      );
    }
  }, []);

  const saveInstallmentPlanRequest = useCallback(
    async ({
      vehicle,
      variantName,
      plan,
    }: {
      vehicle: ShowroomVehicle;
      variantName?: string;
      plan: InstallmentResult;
    }): Promise<string | null> => {
      if (!auth.currentUser || !auth.currentUser.emailVerified) {
        return null;
      }
      const payload: Record<string, unknown> = {
        userId: auth.currentUser.uid,
        customerEmail: clampString(auth.currentUser.email || 'customer@newasia.pk', 120),
        vehicleId: clampString(vehicle.id, 64),
        vehicleName: clampString(vehicle.name, 120),
        vehiclePricePkr: plan.vehiclePrice,
        downPaymentPct: plan.downPaymentPct,
        downPaymentAmount: plan.downPaymentAmount,
        financedPrincipal: plan.financedPrincipal,
        tenureMonths: plan.tenureMonths,
        monthlyInstallment: plan.monthlyInstallment,
        status: 'submitted',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (variantName) {
        payload.variantName = clampString(variantName, 80);
      }

      try {
        const docRef = await addDoc(collection(db, 'installmentRequests'), payload);
        return docRef.id;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, 'installmentRequests');
      }
    },
    [],
  );

  // Admin Operations
  const seedCatalogToFirestore = useCallback(async () => {
    if (!isAdmin) return;
    for (const v of VEHICLE_LINEUP) {
      try {
        await setDoc(doc(db, 'vehicles', v.id), {
          id: v.id,
          shortTitle: v.shortTitle,
          name: v.name,
          category: v.category,
          categoryLabel: v.categoryLabel,
          badgeText: v.badgeText,
          badgeTone: v.badgeTone,
          tagline: v.tagline,
          pricePkr: v.pricePkr,
          priceNote: v.priceNote,
          inStock: true,
          heroSummary: v.heroSummary,
          imageSlotId: v.imageSlotId,
          imageSrc: v.imageSrc,
          imageAlt: v.imageAlt,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `vehicles/${v.id}`);
      }
    }

    try {
      await setDoc(doc(db, 'settings', 'dealership'), {
        whatsappNumber: dealershipSettings.whatsappNumber,
        annualMarkupRate: dealershipSettings.annualMarkupRate,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'settings/dealership');
    }
  }, [isAdmin, dealershipSettings]);

  const updateVehicleAdmin = useCallback(
    async (
      vehicleId: string,
      updates: {
        pricePkr: number;
        inStock: boolean;
        badgeText: string;
        tagline: string;
      },
    ) => {
      if (!isAdmin) return;
      const base = vehicles.find((v) => v.id === vehicleId);
      if (!base) return;
      try {
        await setDoc(doc(db, 'vehicles', vehicleId), {
          id: base.id,
          shortTitle: base.shortTitle,
          name: base.name,
          category: base.category,
          categoryLabel: base.categoryLabel,
          badgeText: clampString(updates.badgeText, 32) || base.badgeText,
          badgeTone: base.badgeTone,
          tagline: clampString(updates.tagline, 140) || base.tagline,
          pricePkr: Math.max(1000, Math.round(updates.pricePkr)),
          priceNote: base.priceNote,
          inStock: updates.inStock,
          heroSummary: base.heroSummary,
          imageSlotId: base.imageSlotId,
          imageSrc: base.imageSrc,
          imageAlt: base.imageAlt,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.WRITE,
          `vehicles/${vehicleId}`,
        );
      }
    },
    [isAdmin, vehicles],
  );

  const saveDealershipSettingsAdmin = useCallback(
    async (input: DealershipSettingsRecord) => {
      if (!isAdmin) return;
      const check = sanitizeDealershipSettings(input);
      if (!check.valid || !check.payload) {
        throw new Error(check.error || 'Invalid dealership settings');
      }
      try {
        await setDoc(doc(db, 'settings', 'dealership'), {
          ...check.payload,
          updatedAt: serverTimestamp(),
        });
        setLocalWhatsAppOverride(null);
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.WRITE,
          'settings/dealership',
        );
      }
    },
    [isAdmin],
  );

  const updateBookingStatusAdmin = useCallback(
    async (bookingId: string, status: BookingStatus, adminNotes: string) => {
      if (!isAdmin) return;
      const patch: Record<string, unknown> = {
        status,
        adminNotes: clampString(adminNotes, 500),
        updatedAt: serverTimestamp(),
      };
      try {
        await updateDoc(doc(db, 'bookings', bookingId), patch);
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.UPDATE,
          `bookings/${bookingId}`,
        );
      }
    },
    [isAdmin],
  );

  const deleteBookingAdmin = useCallback(
    async (bookingId: string) => {
      if (!isAdmin) return;
      try {
        await deleteDoc(doc(db, 'bookings', bookingId));
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.DELETE,
          `bookings/${bookingId}`,
        );
      }
    },
    [isAdmin],
  );

  const updateInstallmentStatusAdmin = useCallback(
    async (requestId: string, status: InstallmentStatus) => {
      if (!isAdmin) return;
      try {
        await updateDoc(doc(db, 'installmentRequests', requestId), {
          status,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.UPDATE,
          `installmentRequests/${requestId}`,
        );
      }
    },
    [isAdmin],
  );

  const toggleUserAdminRole = useCallback(
    async (targetUser: UserProfileRecord, makeAdmin: boolean) => {
      if (!isAdmin || !auth.currentUser) return;
      if (targetUser.uid === auth.currentUser.uid) return;

      try {
        if (makeAdmin) {
          await setDoc(doc(db, 'admins', targetUser.uid), {
            uid: targetUser.uid,
            email: targetUser.email,
            grantedBy: auth.currentUser.uid,
            createdAt: serverTimestamp(),
          });
          await updateDoc(doc(db, 'users', targetUser.uid), {
            role: 'admin',
            updatedAt: serverTimestamp(),
          });
        } else {
          await deleteDoc(doc(db, 'admins', targetUser.uid));
          await updateDoc(doc(db, 'users', targetUser.uid), {
            role: 'customer',
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.WRITE,
          `admins/${targetUser.uid}`,
        );
      }
    },
    [isAdmin],
  );

  const value: FirebaseContextValue = {
    user,
    authReady,
    userProfile,
    isAdmin,
    vehicles,
    dealershipSettings,
    whatsappNumber,
    setLocalWhatsAppNumber,
    myBookings,
    myInstallmentRequests,
    adminBookings,
    adminInstallmentRequests,
    adminUsers,
    adminGrants,
    signInWithGoogle,
    signUpWithEmail,
    signInWithEmail,
    resendVerificationEmail,
    refreshUserVerification,
    signOutUser,
    updateOwnProfile,
    createBookingLead,
    cancelOwnBooking,
    saveInstallmentPlanRequest,
    seedCatalogToFirestore,
    updateVehicleAdmin,
    saveDealershipSettingsAdmin,
    updateBookingStatusAdmin,
    deleteBookingAdmin,
    updateInstallmentStatusAdmin,
    toggleUserAdminRole,
  };

  return (
    <FirebaseContext.Provider value={value}>{children}</FirebaseContext.Provider>
  );
}

export function useFirebase(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase must be used inside FirebaseProvider');
  }
  return ctx;
}
