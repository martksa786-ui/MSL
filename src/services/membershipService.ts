import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  MEMBERSHIP_CURRENCY,
  MEMBERSHIP_FEE_SR,
  sanitizeAndValidateApplicationInput,
  VALIDATION_LIMITS,
  type ApplicationFormInput,
  type MembershipApplication,
  type MembershipVerification,
  type PaymentMethod,
} from '../types/membership';
import { computeExpiryIso, generateUniqueMembershipId } from '../utils/membershipId';

function generateApplicationDocId(): string {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `app_${Date.now()}_${hex}`;
}

export async function submitMembershipApplication(
  applicantUid: string,
  input: ApplicationFormInput,
): Promise<string> {
  const check = sanitizeAndValidateApplicationInput(input);
  if (!check.valid || !check.sanitized) {
    throw new Error(check.error || 'Invalid membership form data.');
  }

  const applicationId = generateApplicationDocId();
  const path = `applications/${applicationId}`;

  try {
    await setDoc(doc(db, 'applications', applicationId), {
      applicantUid,
      fullName: check.sanitized.fullName,
      email: check.sanitized.email,
      phone: check.sanitized.phone,
      city: check.sanitized.city,
      organization: check.sanitized.organization,
      nationalIdLast4: check.sanitized.nationalIdLast4,
      membershipType: check.sanitized.membershipType,
      feeAmount: MEMBERSHIP_FEE_SR,
      currency: MEMBERSHIP_CURRENCY,
      paymentMethod: check.sanitized.paymentMethod,
      paymentReference: check.sanitized.paymentReference,
      paymentStatus: check.sanitized.paymentStatus,
      status: 'pending',
      membershipId: '',
      adminNote: '',
      approvedBy: '',
      expiresAtIso: '',
      approvedAt: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return applicationId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updatePendingPaymentDetails(
  applicationId: string,
  paymentMethod: PaymentMethod,
  paymentReference: string,
): Promise<void> {
  const cleanRef = paymentReference.trim().slice(0, VALIDATION_LIMITS.paymentReferenceMax);
  const path = `applications/${applicationId}`;

  try {
    await updateDoc(doc(db, 'applications', applicationId), {
      paymentMethod,
      paymentReference: cleanRef,
      paymentStatus: cleanRef.length > 0 ? 'submitted' : 'unpaid',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

async function allocateUniqueMembershipId(): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const candidate = generateUniqueMembershipId();
    const existingSnap = await getDoc(doc(db, 'verifications', candidate));
    if (!existingSnap.exists()) {
      return candidate;
    }
  }
  throw new Error('Could not allocate a unique Membership ID. Please retry.');
}

export async function approveMembershipApplication(
  application: MembershipApplication,
  adminUid: string,
  adminNote = '',
): Promise<string> {
  const cleanNote = adminNote.trim().slice(0, VALIDATION_LIMITS.adminNoteMax);
  const membershipId = await allocateUniqueMembershipId();
  const expiresAtIso = computeExpiryIso(12);

  const batch = writeBatch(db);
  const appRef = doc(db, 'applications', application.id);
  const verifyRef = doc(db, 'verifications', membershipId);

  batch.update(appRef, {
    status: 'approved',
    paymentStatus: 'paid',
    membershipId,
    adminNote: cleanNote,
    approvedBy: adminUid,
    expiresAtIso,
    approvedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(verifyRef, {
    membershipId,
    applicationId: application.id,
    memberName: application.fullName,
    city: application.city,
    membershipType: application.membershipType,
    feeAmount: MEMBERSHIP_FEE_SR,
    currency: MEMBERSHIP_CURRENCY,
    status: 'active',
    expiresAtIso,
    issuedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return membershipId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `applications/${application.id}`);
  }
}

export async function rejectMembershipApplication(
  application: MembershipApplication,
  adminNote: string,
): Promise<void> {
  const cleanNote = (adminNote.trim() || '50 SR payment verification incomplete.').slice(
    0,
    VALIDATION_LIMITS.adminNoteMax,
  );

  const batch = writeBatch(db);
  const appRef = doc(db, 'applications', application.id);

  batch.update(appRef, {
    status: 'rejected',
    membershipId: '',
    adminNote: cleanNote,
    approvedBy: '',
    expiresAtIso: '',
    approvedAt: null,
    updatedAt: serverTimestamp(),
  });

  if (application.membershipId && VALIDATION_LIMITS.membershipIdRegex.test(application.membershipId)) {
    const verifyRef = doc(db, 'verifications', application.membershipId);
    batch.update(verifyRef, {
      status: 'revoked',
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `applications/${application.id}`);
  }
}

export async function verifyMembershipById(
  rawId: string,
): Promise<MembershipVerification | null> {
  const normalized = rawId.trim().toUpperCase();
  if (!VALIDATION_LIMITS.membershipIdRegex.test(normalized)) {
    return null;
  }

  const path = `verifications/${normalized}`;
  try {
    const snap = await getDoc(doc(db, 'verifications', normalized));
    if (!snap.exists()) {
      return null;
    }
    return snap.data() as MembershipVerification;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}
