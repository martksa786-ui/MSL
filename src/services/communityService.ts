import {
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { COMMUNITY_LIMITS, type PostCategory } from '../types/membership';

function generateRecordId(prefix: string): string {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${prefix}_${Date.now()}_${hex}`;
}

export async function saveCommunityFund(
  adminUid: string,
  input: { holderName: string; balanceSr: number; note: string },
): Promise<void> {
  const holderName = input.holderName.trim().slice(0, COMMUNITY_LIMITS.holderNameMax);
  const note = input.note.trim().slice(0, COMMUNITY_LIMITS.fundNoteMax);
  const balanceSr = Number(input.balanceSr);

  if (holderName.length < COMMUNITY_LIMITS.holderNameMin) {
    throw new Error('Please enter the member name holding the community funds.');
  }
  if (!Number.isFinite(balanceSr) || balanceSr < 0 || balanceSr > 100000000) {
    throw new Error('Please enter a valid non-negative balance in SR.');
  }

  const path = 'communitySettings/fund';
  try {
    await setDoc(doc(db, 'communitySettings', 'fund'), {
      holderName,
      balanceSr,
      note,
      updatedBy: adminUid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createBereavementExpense(
  adminUid: string,
  input: {
    personName: string;
    expenseAmountSr: number;
    expenseDate: string;
    details: string;
    published: boolean;
  },
): Promise<string> {
  const personName = input.personName.trim().slice(0, COMMUNITY_LIMITS.personNameMax);
  const expenseDate = input.expenseDate.trim().slice(0, COMMUNITY_LIMITS.expenseDateMax);
  const details = input.details.trim().slice(0, COMMUNITY_LIMITS.expenseDetailsMax);
  const expenseAmountSr = Number(input.expenseAmountSr);

  if (personName.length < COMMUNITY_LIMITS.personNameMin) {
    throw new Error('Please enter the deceased member or case name.');
  }
  if (expenseDate.length < COMMUNITY_LIMITS.expenseDateMin) {
    throw new Error('Please enter the expense date.');
  }
  if (!Number.isFinite(expenseAmountSr) || expenseAmountSr < 0 || expenseAmountSr > 10000000) {
    throw new Error('Please enter a valid expense amount in SR.');
  }

  const id = generateRecordId('exp');
  const path = `bereavementExpenses/${id}`;

  try {
    await setDoc(doc(db, 'bereavementExpenses', id), {
      personName,
      expenseAmountSr,
      expenseDate,
      details,
      published: Boolean(input.published),
      createdBy: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleBereavementExpenseVisibility(
  expenseId: string,
  published: boolean,
): Promise<void> {
  const path = `bereavementExpenses/${expenseId}`;
  try {
    await updateDoc(doc(db, 'bereavementExpenses', expenseId), {
      published,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteBereavementExpense(expenseId: string): Promise<void> {
  const path = `bereavementExpenses/${expenseId}`;
  try {
    await deleteDoc(doc(db, 'bereavementExpenses', expenseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createCommunityPost(
  adminUid: string,
  authorName: string,
  input: {
    title: string;
    category: PostCategory;
    content: string;
    pinned: boolean;
    published: boolean;
  },
): Promise<string> {
  const title = input.title.trim().slice(0, COMMUNITY_LIMITS.postTitleMax);
  const content = input.content.trim().slice(0, COMMUNITY_LIMITS.postContentMax);
  const safeAuthor = (authorName.trim() || 'Community Admin').slice(0, COMMUNITY_LIMITS.authorNameMax);

  if (title.length < COMMUNITY_LIMITS.postTitleMin) {
    throw new Error('Please enter a post title.');
  }
  if (content.length < COMMUNITY_LIMITS.postContentMin) {
    throw new Error('Please enter the post message.');
  }

  const id = generateRecordId('post');
  const path = `communityPosts/${id}`;

  try {
    await setDoc(doc(db, 'communityPosts', id), {
      title,
      category: input.category,
      content,
      pinned: Boolean(input.pinned),
      published: Boolean(input.published),
      authorName: safeAuthor,
      createdBy: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleCommunityPostVisibility(
  postId: string,
  published: boolean,
): Promise<void> {
  const path = `communityPosts/${postId}`;
  try {
    await updateDoc(doc(db, 'communityPosts', postId), {
      published,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleCommunityPostPinned(
  postId: string,
  pinned: boolean,
): Promise<void> {
  const path = `communityPosts/${postId}`;
  try {
    await updateDoc(doc(db, 'communityPosts', postId), {
      pinned,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCommunityPost(postId: string): Promise<void> {
  const path = `communityPosts/${postId}`;
  try {
    await deleteDoc(doc(db, 'communityPosts', postId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
