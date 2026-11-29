import { Role, Grade, SubjectId } from '../types/waza';

export interface UserAccount {
  id: string;
  role: Role;
  name: string;
  firstName: string;
  lastName?: string;
  email?: string;
  phone?: string;
  guardianPhone?: string;
  guardianName?: string;
  password: string;
  mustChangePassword: boolean;
  schoolName: string;
  grade?: Grade;
  admissionNo?: string;
  profileImageUrl?: string;
  isTrialAccount?: boolean;
  daysRemaining?: number;
  subscriptionExpiresAt?: string;
  paymentStatus?: 'paid' | 'unpaid' | 'pending' | 'trial';
  isActive?: boolean;
  assignedTeacherName?: string;
  assignedSubjects?: SubjectId[];
  createdAt: string;
}

const AUTH_STORAGE_KEY = 'wazaschool_user_accounts_v2';

// The ONLY hardcoded account in the entire system per user specification is Super Admin!
export const HARDCODED_SUPER_ADMIN: UserAccount = {
  id: 'super-admin-1',
  role: 'super_admin',
  name: 'System Platform Governor',
  firstName: 'Super',
  lastName: 'Admin',
  email: 'wazaschool.cbe@gmail.com',
  phone: '+254700000000',
  password: '',
  mustChangePassword: false,
  schoolName: 'WazaSchool National Operations',
  admissionNo: 'GOV-2026-01',
  createdAt: '2026-01-01',
};

export const DEFAULT_ACCOUNTS: UserAccount[] = [HARDCODED_SUPER_ADMIN];

/**
 * Check if identifier is recognized as the platform Super Admin
 */
export function isSuperAdminIdentifier(raw: string): boolean {
  if (!raw) return false;
  const clean = raw.trim().toLowerCase();
  return (
    clean === 'wazaschool.cbe@gmail.com' ||
    clean === 'superadmin@wazaschool.ac.ke' ||
    clean === 'superadmin@waza.com' ||
    clean === 'superadmin' ||
    clean === 'super-admin' ||
    clean === 'super admin'
  );
}

/**
 * Check if password is valid for the platform Super Admin
 */
export function isSuperAdminPassword(_raw: string): boolean {
  // No built-in or shared Super Admin password is permitted in the client bundle.
  return false;
}
/**
 * Normalize phone numbers to facilitate matching (e.g. +254712345678 vs 0712345678)
 */
export function normalizePhone(raw: string): string {
  if (!raw) return '';
  const digits = raw.replace(/\D/g, '');
  if (digits.length >= 9) {
    return digits.slice(-9); // compare last 9 digits
  }
  return digits;
}

/**
 * Get stored user accounts from LocalStorage or initialize with Super Admin only
 */
export function getUserAccounts(): UserAccount[] {
  try {
    const stored = localStorage.getItem(AUTH_STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed) && parsed.length > 0) {
        // Ensure Super Admin is always present and in sync
        const hasSuperAdmin = parsed.some(
          (a) => a.role === 'super_admin' || a.email?.toLowerCase() === 'wazaschool.cbe@gmail.com'
        );
        if (!hasSuperAdmin) {
          return [HARDCODED_SUPER_ADMIN, ...parsed];
        }
        return parsed;
      }
    }
  } catch (e) {
    // fallback
  }
  saveUserAccounts(DEFAULT_ACCOUNTS);
  return DEFAULT_ACCOUNTS;
}

/**
 * Save user accounts to LocalStorage
 */
export function saveUserAccounts(accounts: UserAccount[]) {
  try {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(accounts));
  } catch (e) {
    // fallback
  }
}

/**
 * Check if password matches universal default passwords
 */
export function isDefaultPassword(pass: string, _role?: Role): boolean {
  return Boolean(pass && pass.trim() === '1234');
}
/**
 * Authenticate Learner: Flexible matching by Phone, Email, Admission No, and Student Name + Password
 */
export function authenticateLearner(
  identifier1: string,
  identifier2: string,
  pass: string
): { success: boolean; account?: UserAccount; error?: string } {
  if (!identifier1.trim() || !pass) {
    return { success: false, error: 'Please enter your Parent/Guardian Phone or Email, and Student Name.' };
  }

  const accounts = getUserAccounts();
  const cleanPhone = normalizePhone(identifier1);
  const cleanId1 = identifier1.trim().toLowerCase();
  const cleanId2 = identifier2.trim().toLowerCase();

  const match = accounts.find((acc) => {
    if (acc.role !== 'learner') return false;

    // Direct match by admission number
    if (acc.admissionNo && (acc.admissionNo.toLowerCase() === cleanId1 || acc.admissionNo.toLowerCase() === cleanId2)) {
      return true;
    }

    // Direct match by email
    if (acc.email && (acc.email.toLowerCase() === cleanId1 || acc.email.toLowerCase() === cleanId2)) {
      return true;
    }

    // Match by phone and student name
    const accPhone = normalizePhone(acc.guardianPhone || acc.phone || '');
    const accFirst = (acc.firstName || acc.name.split(' ')[0] || '').toLowerCase();
    const accFull = acc.name.toLowerCase();

    const phoneMatches =
      (cleanPhone && accPhone && (accPhone.endsWith(cleanPhone) || cleanPhone.endsWith(accPhone))) ||
      accPhone === cleanPhone ||
      (acc.guardianPhone && acc.guardianPhone.toLowerCase() === cleanId1);

    // If identifier2 (name) is provided, check if it matches first name or full name
    if (cleanId2) {
      const nameMatches =
        accFirst.includes(cleanId2) ||
        cleanId2.includes(accFirst) ||
        accFull.includes(cleanId2) ||
        cleanId2.includes(accFull);
      return phoneMatches && nameMatches;
    }

    // If only identifier1 was given, check if phone matches
    return phoneMatches;
  });

  if (!match) {
    return {
      success: false,
      error: 'No learner account found matching those credentials. Please check your phone number and student name.',
    };
  }

    if (match.password !== pass) {
    return {
      success: false,
      error: 'Incorrect password.',
    };
  }

  const mustForceChange = match.mustChangePassword || isDefaultPassword(pass, match.role);
  return { success: true, account: { ...match, mustChangePassword: mustForceChange } };
}

/**
 * Authenticate Teacher: Teacher Phone OR Email + Password
 */
export function authenticateTeacher(
  identifier: string,
  pass: string
): { success: boolean; account?: UserAccount; error?: string } {
  if (!identifier.trim() || !pass) {
    return { success: false, error: 'Please enter Teacher Phone Number or Email and Password.' };
  }

  const accounts = getUserAccounts();
  const cleanInput = identifier.trim().toLowerCase();
  const cleanPhone = normalizePhone(identifier);
  const cleanPass = pass.trim();

  // If Super Admin credentials entered in teacher box, allow graceful super admin login
  if (isSuperAdminIdentifier(cleanInput)) {
    const superAdmin =
      accounts.find((a) => a.role === 'super_admin' || isSuperAdminIdentifier(a.email || '')) ||
      HARDCODED_SUPER_ADMIN;
    if (isSuperAdminPassword(cleanPass) || (superAdmin.password || '').trim() === cleanPass) {
      return { success: true, account: superAdmin };
    }
  }

  const match = accounts.find((acc) => {
    const isTeacher =
      acc.role === 'teacher' ||
      (acc.role as string) === 'teacher_lead' ||
      (acc.role as string) === 'educator';
    if (!isTeacher) return false;

    // Match by email
    if (acc.email && acc.email.trim().toLowerCase() === cleanInput) return true;

    // Match by phone
    if (cleanPhone && acc.phone) {
      const accPhone = normalizePhone(acc.phone);
      if (
        accPhone &&
        (accPhone.endsWith(cleanPhone) ||
          cleanPhone.endsWith(accPhone) ||
          accPhone.includes(cleanPhone) ||
          cleanPhone.includes(accPhone))
      ) {
        return true;
      }
    }

    // Match by TSC / admission number / ID
    if (acc.admissionNo && acc.admissionNo.trim().toLowerCase() === cleanInput) return true;
    if (acc.id && acc.id.trim().toLowerCase() === cleanInput) return true;

    // Match by full name, first name, or last name
    if (acc.name && acc.name.trim().toLowerCase() === cleanInput) return true;
    if (acc.firstName && acc.firstName.trim().toLowerCase() === cleanInput) return true;
    if (acc.lastName && acc.lastName.trim().toLowerCase() === cleanInput) return true;
    if (acc.name && cleanInput.includes(acc.name.trim().toLowerCase())) return true;

    return false;
  });

  if (!match) {
    return {
      success: false,
      error: 'No teacher account found matching phone number or email address.',
    };
  }

  const storedPass = (match.password || '').trim();
  // Valid if password matches exactly OR if default password '1234' is entered for initial accounts
  const isPassValid =
    storedPass === cleanPass ||
    (storedPass === '' && cleanPass === '1234') ||
    (storedPass === '1234' && (cleanPass === '1234' || cleanPass === 'passwords'));

  if (!isPassValid) {
    return {
      success: false,
      error: 'Incorrect password. Default initial password for faculty is 1234.',
    };
  }

  const mustForceChange = match.mustChangePassword || isDefaultPassword(cleanPass, match.role);
  return { success: true, account: { ...match, mustChangePassword: mustForceChange } };
}

/**
 * Authenticate Admin / Super Admin: Email + Password
 */
export function authenticateAdmin(
  email: string,
  pass: string
): { success: boolean; account?: UserAccount; error?: string } {
  if (!email.trim() || !pass) {
    return { success: false, error: 'Please enter Email Address and Password.' };
  }

  const accounts = getUserAccounts();
  const cleanEmail = email.trim().toLowerCase();

  const cleanPass = pass.trim();

  // Super Admin check: wazaschool.cbe@gmail.com, superadmin@wazaschool.ac.ke, etc.
  if (isSuperAdminIdentifier(cleanEmail)) {
    const superAdmin =
      accounts.find((a) => a.role === 'super_admin' || isSuperAdminIdentifier(a.email || '')) ||
      HARDCODED_SUPER_ADMIN;
    if (isSuperAdminPassword(cleanPass) || (superAdmin.password || '').trim() === cleanPass) {
      return { success: true, account: superAdmin };
    } else {
      return { success: false, error: 'Incorrect super admin password.' };
    }
  }

  const cleanPhone = normalizePhone(email);

  const match = accounts.find((acc) => {
    if (acc.role !== 'admin' && acc.role !== 'super_admin') return false;
    if ((acc.email || '').toLowerCase() === cleanEmail) return true;
    if (cleanPhone && acc.phone && normalizePhone(acc.phone) === cleanPhone) return true;
    if (acc.name && acc.name.toLowerCase() === cleanEmail) return true;
    return false;
  });

  if (!match) {
    return {
      success: false,
      error: 'No administrator account found matching email address.',
    };
  }

  if ((match.password || '').trim() !== cleanPass) {
    return {
      success: false,
      error: 'Incorrect password.',
    };
  }

  const mustForceChange = match.mustChangePassword || isDefaultPassword(cleanPass, match.role);
  return { success: true, account: { ...match, mustChangePassword: mustForceChange } };
}

/**
 * Register any user account into local/persistent accounts registry
 */
export function registerUserAccount(account: UserAccount): UserAccount {
  const isDefault = isDefaultPassword(account.password, account.role);
  const normalizedAccount: UserAccount = {
    ...account,
    mustChangePassword: account.mustChangePassword ?? isDefault,
  };
  const accounts = getUserAccounts();
  const existingFiltered = accounts.filter(
    (a) => a.id !== normalizedAccount.id && (!normalizedAccount.email || a.email?.toLowerCase() !== normalizedAccount.email.toLowerCase())
  );
  const updated = [normalizedAccount, ...existingFiltered];
  saveUserAccounts(updated);
  return normalizedAccount;
}

/**
 * Self-Register a new Learner with a 1-Day Free Trial
 */
export function registerLearnerSelfTrial(details: {
  firstName: string;
  lastName: string;
  grade: Grade;
  guardianName: string;
  guardianPhone: string;
  schoolName?: string;
  password?: string;
}): UserAccount {
  const accounts = getUserAccounts();
  const pass = details.password && details.password.trim() ? details.password.trim() : '1234';

  const newAccount: UserAccount = {
    id: `learner-${Date.now()}`,
    role: 'learner',
    name: `${details.firstName.trim()} ${details.lastName.trim()}`.trim(),
    firstName: details.firstName.trim(),
    lastName: details.lastName.trim(),
    email: `${details.firstName.toLowerCase()}.${details.lastName.toLowerCase()}@wazaschool.ac.ke`,
    guardianPhone: details.guardianPhone.trim(),
    guardianName: details.guardianName.trim(),
    password: pass,
    mustChangePassword: false,
    schoolName: details.schoolName?.trim() || 'Self-Registered Learner',
    grade: details.grade || 7,
    admissionNo: `WZA-${Math.floor(1000 + Math.random() * 9000)}`,
    isTrialAccount: true,
    daysRemaining: 1, // 1 Day Free Trial
    assignedTeacherName: 'Unassigned',
    assignedSubjects: ['mathematics', 'pre_technical', 'integrated_science'],
    createdAt: new Date().toISOString().split('T')[0],
  };

  const updated = [newAccount, ...accounts];
  saveUserAccounts(updated);
  return newAccount;
}

/**
 * Update user account password
 */
export function updateUserPassword(
  accountId: string,
  newPass: string
): UserAccount | null {
  const accounts = getUserAccounts();
  let updatedAccount: UserAccount | null = null;

  const updatedList = accounts.map((acc) => {
    if (acc.id === accountId || (acc.role === 'super_admin' && (accountId === HARDCODED_SUPER_ADMIN.id || acc.email?.toLowerCase() === 'wazaschool.cbe@gmail.com'))) {
      updatedAccount = {
        ...acc,
        password: newPass,
        mustChangePassword: false,
      };
      return updatedAccount;
    }
    return acc;
  });

  if (updatedAccount) {
    saveUserAccounts(updatedList);
  }
  return updatedAccount;
}

/**
 * Reset user password to default
 */
export function resetUserPassword(
  accountId: string,
  defaultPass?: string
): UserAccount | null {
  const accounts = getUserAccounts();
  const target = accounts.find((a) => a.id === accountId);
  const passToSet = defaultPass || (target?.role === 'super_admin' ? 'passwords' : '1234');
  return updateUserPassword(accountId, passToSet);
}
