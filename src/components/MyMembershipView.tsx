import React, { useEffect, useState } from 'react';
import {
  collection,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import { AlertCircle, ArrowRight, Clock, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { updatePendingPaymentDetails } from '../services/membershipService';
import type { MembershipApplication, PaymentMethod } from '../types/membership';
import { formatDisplayDate } from '../utils/membershipId';
import { DigitalIdCard } from './DigitalIdCard';

interface MyMembershipViewProps {
  onApply: () => void;
}

export function MyMembershipView({ onApply }: MyMembershipViewProps) {
  const { user, authReady, signingIn, signInWithGoogle } = useAuth();
  const { lang } = useLanguage();
  const isUr = lang === 'ur';

  const [applications, setApplications] = useState<MembershipApplication[]>([]);
  const [loading, setLoading] = useState(true);

  const [editingPaymentId, setEditingPaymentId] = useState<string | null>(null);
  const [editMethod, setEditMethod] = useState<PaymentMethod>('STC Pay');
  const [editRef, setEditRef] = useState('');
  const [savingPayment, setSavingPayment] = useState(false);

  const uid = user?.uid;

  useEffect(() => {
    if (!authReady) return;
    if (!uid) {
      setApplications([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const path = 'applications';
    const q = query(
      collection(db, path),
      where('applicantUid', '==', uid),
      limit(20),
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items: MembershipApplication[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<MembershipApplication, 'id'>),
        }));
        items.sort((a, b) => {
          const tA = a.createdAt?.toMillis?.() ?? 0;
          const tB = b.createdAt?.toMillis?.() ?? 0;
          return tB - tA;
        });
        setApplications(items);
        setLoading(false);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      },
    );

    return unsubscribe;
  }, [authReady, uid]);

  const handleSavePayment = async (e: React.FormEvent, appId: string) => {
    e.preventDefault();
    setSavingPayment(true);
    try {
      await updatePendingPaymentDetails(appId, editMethod, editRef);
      setEditingPaymentId(null);
      setEditRef('');
    } finally {
      setSavingPayment(false);
    }
  };

  if (!authReady || loading) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="h-8 w-56 bg-stone-200 rounded animate-pulse" />
        <div className="h-52 bg-white border border-stone-200 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-2xl mx-auto bg-white border border-stone-200 rounded-xl p-8 sm:p-10 space-y-5">
        <p className="text-xs uppercase tracking-widest text-[#0B2A5B] font-semibold">
          {isUr ? 'ممبرشپ اسٹیٹس' : 'Member Credentials'}
        </p>
        <h2 className="text-3xl font-serif font-semibold text-stone-900">
          {isUr
            ? 'اپنا ڈیجیٹل آئی ڈی اور پی ڈی ایف سرٹیفکیٹ دیکھنے کے لیے لاگ ان کریں'
            : 'Sign in to view your Digital ID and PDF Certificate'}
        </h2>
        <p className="text-sm text-stone-600 leading-relaxed">
          {isUr
            ? 'اپنی جمع کرائی گئی ممبرشپ کی درخواستوں، 50 ریال کی تصدیق کا اسٹیٹس دیکھیں اور اپنا سرٹیفکیٹ ڈاؤن لوڈ کریں۔'
            : 'Access your submitted membership applications, check 50 SR approval status, and download your official PDF Certificate.'}
        </p>
        <button
          type="button"
          onClick={signInWithGoogle}
          disabled={signingIn}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#0B2A5B] text-white rounded-lg hover:bg-[#082047] disabled:opacity-60 transition-colors"
        >
          {signingIn
            ? isUr
              ? 'لاگ ان ہو رہا ہے...'
              : 'Signing in...'
            : isUr
              ? 'گوگل سے لاگ ان کریں'
              : 'Sign in with Google'}
          <ArrowRight className={`w-4 h-4 ${isUr ? 'rotate-180' : ''}`} />
        </button>
      </div>
    );
  }

  if (applications.length === 0) {
    return (
      <div className="max-w-2xl mx-auto bg-white border border-stone-200 rounded-xl p-8 sm:p-10 space-y-5">
        <p className="text-xs uppercase tracking-widest text-stone-500 font-semibold">
          {isUr ? 'ابھی کوئی درخواست نہیں' : 'No Applications Yet'}
        </p>
        <h2 className="text-3xl font-serif font-semibold text-stone-900">
          {isUr ? 'آپ نے ابھی تک ممبرشپ کے لیے اپلائی نہیں کیا' : 'You have not applied for membership yet'}
        </h2>
        <p className="text-sm text-stone-600 leading-relaxed">
          {isUr
            ? 'ممبرشپ حاصل کرنے کے لیے رجسٹریشن فارم پُر کریں۔ ایڈمن کی جانب سے 50 ریال کی تصدیق کے بعد آپ کا ڈیجیٹل ممبرشپ آئی ڈی اور پی ڈی ایف سرٹیفکیٹ یہاں جاری ہو جائے گا۔'
            : 'Complete the registration form to request your membership. Once your 50 SR fee is verified by the administrator, your Digital Membership ID and PDF Certificate will be issued here.'}
        </p>
        <button
          type="button"
          onClick={onApply}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#0B2A5B] text-white rounded-lg hover:bg-[#082047] transition-colors"
        >
          {isUr ? 'ممبرشپ کے لیے اپلائی کریں' : 'Apply for Membership'}
          <ArrowRight className={`w-4 h-4 ${isUr ? 'rotate-180' : ''}`} />
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-200 pb-6">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#0B2A5B] font-semibold mb-1">
            {isUr ? 'ممبر اکاؤنٹ' : 'Member Account'}
          </p>
          <h2 className="text-3xl sm:text-4xl font-serif font-semibold text-stone-900">
            {isUr ? 'میری ممبرشپ اور سرٹیفکیٹس' : 'My Membership & Certificates'}
          </h2>
        </div>
        <button
          type="button"
          onClick={onApply}
          className="px-4 py-2 text-sm font-medium bg-white border border-stone-300 text-stone-900 rounded-lg hover:bg-stone-50 transition-colors whitespace-nowrap shrink-0"
        >
          {isUr ? 'نئی درخواست' : 'New Application'}
        </button>
      </div>

      <div className="space-y-8">
        {applications.map((app) => {
          if (app.status === 'approved') {
            return (
              <div key={app.id} className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-600">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#0B2A5B]">
                    <ShieldCheck className="w-4 h-4" />
                    {isUr ? 'منظور شدہ اور فعال' : 'Approved & Active'}
                  </span>
                  <span>
                    {app.membershipType} ·{' '}
                    {isUr ? `منظوری: ${formatDisplayDate(app.approvedAt)}` : `Approved ${formatDisplayDate(app.approvedAt)}`} ·{' '}
                    {isUr ? '50 ریال ادا شدہ' : '50 SR Paid'}
                  </span>
                </div>
                <DigitalIdCard application={app} />
              </div>
            );
          }

          if (app.status === 'rejected') {
            return (
              <div
                key={app.id}
                className="bg-white border border-red-200 rounded-xl p-6 sm:p-8 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 uppercase tracking-wider">
                    <AlertCircle className="w-4 h-4" />
                    {isUr ? 'درخواست منظور نہیں ہوئی' : 'Application Not Approved'}
                  </span>
                  <span className="text-xs text-stone-500">
                    {isUr ? 'جمع کرانے کی تاریخ: ' : 'Submitted '}
                    {formatDisplayDate(app.createdAt)}
                  </span>
                </div>
                <div>
                  <h3 className="text-xl font-serif font-semibold text-stone-900">
                    {app.fullName}
                  </h3>
                  <p className="text-sm text-stone-600 mt-1">
                    {app.adminNote ||
                      (isUr
                        ? 'آپ کی 50 ریال ممبرشپ کی تصدیق مکمل نہیں ہو سکی۔'
                        : 'Your 50 SR membership application could not be verified.')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onApply}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-stone-900 text-white rounded-lg hover:bg-stone-800 transition-colors"
                >
                  {isUr ? 'دوبارہ درخواست جمع کروائیں' : 'Submit Updated Application'}
                </button>
              </div>
            );
          }

          const isEditingThis = editingPaymentId === app.id;
          return (
            <div
              key={app.id}
              className="bg-white border border-stone-200 rounded-xl p-6 sm:p-8 space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 uppercase tracking-wider">
                  <Clock className="w-4 h-4" />
                  {isUr ? '50 ریال ادائیگی کی تصدیق زیرِ غور ہے' : 'Pending 50 SR Payment Verification'}
                </span>
                <span className="text-xs text-stone-500 tabular-nums">
                  {isUr ? 'جمع کرانے کی تاریخ: ' : 'Submitted '}
                  {formatDisplayDate(app.createdAt)}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-stone-100">
                <div>
                  <p className="text-xs text-stone-500">{isUr ? 'درخواست گزار' : 'Applicant'}</p>
                  <p className="text-sm font-semibold text-stone-900 mt-0.5">{app.fullName}</p>
                  <p className="text-xs text-stone-600">{app.city}</p>
                </div>
                <div>
                  <p className="text-xs text-stone-500">{isUr ? 'ممبرشپ اور فیس' : 'Membership & Fee'}</p>
                  <p className="text-sm font-semibold text-stone-900 mt-0.5">{app.membershipType}</p>
                  <p className="text-xs text-stone-600 tabular-nums">50 SR · {app.paymentMethod}</p>
                </div>
                <div>
                  <p className="text-xs text-stone-500">{isUr ? 'ادائیگی کا حوالہ نمبر' : 'Payment Reference'}</p>
                  <p className="text-sm font-mono text-stone-900 mt-0.5" dir="ltr">
                    {app.paymentReference || (isUr ? '50 ریال کی ادائیگی باقی ہے' : 'Awaiting 50 SR payment')}
                  </p>
                </div>
              </div>

              <p className="text-xs text-stone-600 leading-relaxed bg-[#FBF9F5] border border-stone-200 rounded-lg px-4 py-3">
                {isUr
                  ? 'جب آپ 50 ریال ادا کر دیں گے اور ایڈمن آپ کی درخواست منظور کر لے گا، تو آپ کا منفرد ڈیجیٹل ممبرشپ آئی ڈی اور پی ڈی ایف سرٹیفکیٹ خودکار طور پر یہاں ظاہر ہو جائے گا۔'
                  : 'Once you complete the 50 SR payment and the administrator approves your request, your unique Digital Membership ID and downloadable PDF Certificate will appear here automatically without refreshing.'}
              </p>

              {isEditingThis ? (
                <form
                  onSubmit={(e) => handleSavePayment(e, app.id)}
                  className="pt-2 flex flex-col sm:flex-row gap-3 items-stretch sm:items-end"
                >
                  <div className="sm:w-44">
                    <label className="block text-xs font-medium text-stone-700 mb-1">
                      {isUr ? 'طریقہ' : 'Method'}
                    </label>
                    <select
                      value={editMethod}
                      onChange={(e) => setEditMethod(e.target.value as PaymentMethod)}
                      className="w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-stone-300 rounded-lg"
                    >
                      <option value="STC Pay">STC Pay</option>
                      <option value="Bank Transfer">{isUr ? 'بینک ٹرانسفر' : 'Bank Transfer'}</option>
                      <option value="Cash">{isUr ? 'کیش' : 'Cash'}</option>
                      <option value="Mada / Card">Mada / Card</option>
                    </select>
                  </div>
                  <div className="flex-1">
                    <label className="block text-xs font-medium text-stone-700 mb-1">
                      {isUr ? '50 ریال رسید / ٹرانزیکشن نمبر' : '50 SR Receipt / Transaction Reference'}
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={editRef}
                      onChange={(e) => setEditRef(e.target.value)}
                      placeholder={isUr ? 'رسید یا ٹرانسفر نمبر لکھیں' : 'Enter transfer or receipt reference'}
                      dir="ltr"
                      className="w-full px-3 py-2 text-sm bg-[#FBF9F5] border border-stone-300 rounded-lg font-mono"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      disabled={savingPayment}
                      className="px-4 py-2 text-sm font-medium bg-[#0B2A5B] text-white rounded-lg hover:bg-[#082047] disabled:opacity-60 whitespace-nowrap"
                    >
                      {savingPayment
                        ? isUr
                          ? 'محفوظ ہو رہا ہے...'
                          : 'Saving...'
                        : isUr
                          ? 'محفوظ کریں'
                          : 'Save Reference'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingPaymentId(null)}
                      className="px-3 py-2 text-sm text-stone-600 hover:text-stone-900"
                    >
                      {isUr ? 'منسوخ' : 'Cancel'}
                    </button>
                  </div>
                </form>
              ) : (
                <div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingPaymentId(app.id);
                      setEditMethod(app.paymentMethod);
                      setEditRef(app.paymentReference);
                    }}
                    className="text-xs font-medium text-[#0B2A5B] hover:underline underline-offset-4"
                  >
                    {app.paymentReference
                      ? isUr
                        ? '50 ریال ادائیگی کا حوالہ نمبر تبدیل کریں'
                        : 'Update 50 SR payment reference'
                      : isUr
                        ? '50 ریال ادائیگی کا حوالہ نمبر درج کریں'
                        : 'Add 50 SR payment reference'}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
