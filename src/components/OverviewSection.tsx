import { useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import {
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  HeartHandshake,
  Landmark,
  Megaphone,
  Pin,
  QrCode,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { db } from '../firebase';
import type {
  BereavementExpense,
  CommunityFund,
  CommunityPost,
} from '../types/membership';
import { formatDisplayDate } from '../utils/membershipId';

const HERO_HALL_IMAGE = '/src/assets/images/hero_civic_hall_1796454522503.jpg';
const MLS_LOGO_URL = '/assets/aistudio/file_000000009c3882078609661f9d218606_99eb8fa8.png';

export type AdminSectionTab = 'approvals' | 'fund' | 'expenses' | 'posts';

interface OverviewSectionProps {
  onApply: () => void;
  onVerify: () => void;
  onOpenAdmin: (tab: AdminSectionTab) => void;
}

export function OverviewSection({ onApply, onVerify, onOpenAdmin }: OverviewSectionProps) {
  const { isAdmin } = useAuth();
  const { lang } = useLanguage();
  const isUr = lang === 'ur';

  const [imgError, setImgError] = useState(false);

  const [fund, setFund] = useState<CommunityFund | null>(null);
  const [fundLoaded, setFundLoaded] = useState(false);

  const [expenses, setExpenses] = useState<BereavementExpense[]>([]);
  const [expensesLoaded, setExpensesLoaded] = useState(false);

  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [postsLoaded, setPostsLoaded] = useState(false);

  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, 'communitySettings', 'fund'),
      (snap) => {
        setFund(snap.exists() ? (snap.data() as CommunityFund) : null);
        setFundLoaded(true);
      },
      () => {
        setFundLoaded(true);
      },
    );
    return unsub;
  }, []);

  useEffect(() => {
    const q = query(
      collection(db, 'bereavementExpenses'),
      where('published', '==', true),
      limit(30),
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const items: BereavementExpense[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<BereavementExpense, 'id'>),
        }));
        items.sort((a, b) => {
          const dateCmp = b.expenseDate.localeCompare(a.expenseDate);
          if (dateCmp !== 0) return dateCmp;
          return (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0);
        });
        setExpenses(items);
        setExpensesLoaded(true);
      },
      () => {
        setExpensesLoaded(true);
      },
    );
    return unsub;
  }, []);

  useEffect(() => {
    const q = query(
      collection(db, 'communityPosts'),
      where('published', '==', true),
      limit(25),
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const items: CommunityPost[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CommunityPost, 'id'>),
        }));
        items.sort((a, b) => {
          if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
          return (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0);
        });
        setPosts(items);
        setPostsLoaded(true);
      },
      () => {
        setPostsLoaded(true);
      },
    );
    return unsub;
  }, []);

  const totalBereavementSpent = useMemo(
    () => expenses.reduce((sum, item) => sum + (Number(item.expenseAmountSr) || 0), 0),
    [expenses],
  );

  return (
    <div className="space-y-14">
      {/* Top Community Fund Custodian & Balance Bar */}
      <section
        aria-label="Community Fund Status"
        className="bg-white border border-[#C6932C]/70 rounded-xl p-5 sm:p-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-11 h-11 rounded-lg bg-[#0B2A5B] text-[#F3D58A] flex items-center justify-center shrink-0">
              <Landmark className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs uppercase tracking-widest text-stone-500 font-semibold">
                {isUr
                  ? 'کمیونٹی فنڈ کے نگران (رقم کس ممبر کے پاس ہے)'
                  : 'Community Fund Custodian'}
              </p>
              {!fundLoaded ? (
                <div className="h-7 w-48 bg-stone-200 rounded animate-pulse mt-1" />
              ) : (
                <p className="text-xl sm:text-2xl font-serif font-semibold text-stone-900 mt-0.5">
                  {fund?.holderName || (isUr ? 'ابھی مقرر نہیں کیا گیا' : 'Not assigned yet')}
                </p>
              )}
              {fund?.note && <p className="text-xs text-stone-600 mt-0.5">{fund.note}</p>}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between lg:justify-end gap-6 pt-4 lg:pt-0 border-t lg:border-t-0 border-stone-200">
            <div>
              <p className="text-xs uppercase tracking-widest text-stone-500 font-semibold">
                {isUr ? 'موجودہ کمیونٹی بیلنس' : 'Current Community Balance'}
              </p>
              {!fundLoaded ? (
                <div className="h-8 w-32 bg-stone-200 rounded animate-pulse mt-1" />
              ) : (
                <p className="text-2xl sm:text-3xl font-serif font-semibold text-[#0B2A5B] mt-0.5 tabular-nums">
                  {(fund?.balanceSr ?? 0).toLocaleString()} SR
                </p>
              )}
              {fund?.updatedAt && (
                <p className="text-[11px] text-stone-400 mt-0.5 tabular-nums">
                  {isUr ? 'آخری اپڈیٹ: ' : 'Updated '}
                  {formatDisplayDate(fund.updatedAt)}
                </p>
              )}
            </div>

            {isAdmin && (
              <button
                type="button"
                onClick={() => onOpenAdmin('fund')}
                className="px-4 py-2 text-xs font-medium bg-[#0B2A5B] text-white rounded-lg hover:bg-[#082047] transition-colors whitespace-nowrap shrink-0"
              >
                {isUr ? 'فنڈ اپڈیٹ کریں' : 'Update Fund'}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Split Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-between py-2 sm:py-6">
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <img
                src={MLS_LOGO_URL}
                alt="MLS Overseas Community Logo"
                referrerPolicy="no-referrer"
                className="w-14 h-14 rounded-full object-contain bg-white border border-[#C6932C]/60 p-0.5 shrink-0"
              />
              <div>
                <p className="text-xs uppercase tracking-widest text-[#0B2A5B] font-semibold">
                  {isUr
                    ? 'ایم ایل ایس اوورسیز کمیونٹی · 50 ریال ممبرشپ'
                    : 'MLS Overseas Community · 50 SR Membership'}
                </p>
                <p className="text-xs text-stone-500 mt-0.5">
                  {isUr
                    ? 'بہتر کل کے لیے ایک ساتھ · فلاح · تعاون · انسانیت'
                    : 'Together for a Better Tomorrow · Charity · Support · Humanity'}
                </p>
              </div>
            </div>

            <h1 className="text-4xl sm:text-5xl font-serif font-semibold text-stone-900 leading-[1.2] text-balance">
              {isUr
                ? 'ممبرشپ کے لیے درخواست دیں اور تصدیق شدہ ڈیجیٹل شناخت حاصل کریں'
                : 'Apply for membership and receive verified digital credentials'}
            </h1>
            <p className="text-base text-stone-600 leading-relaxed max-w-xl">
              {isUr
                ? 'اپنی ایم ایل ایس اوورسیز کمیونٹی کی رجسٹریشن آن لائن مکمل کریں۔ ایڈمن کی جانب سے 50 ریال فیس کی تصدیق اور منظوری کے فوراً بعد آپ کا منفرد ڈیجیٹل ممبرشپ آئی ڈی اور آفیشل پی ڈی ایف سرٹیفکیٹ خودکار طور پر جاری ہو جائے گا۔'
                : 'Complete your MLS Overseas Community registration online. Once your 50 SR contribution is confirmed by the administration, your unique Digital Membership ID and official PDF Certificate are issued immediately to your account.'}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={onApply}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium bg-[#0B2A5B] text-white rounded-lg hover:bg-[#082047] transition-colors whitespace-nowrap shrink-0"
              >
                {isUr ? 'ممبرشپ کے لیے اپلائی کریں' : 'Apply for Membership'}
                <ArrowRight className={`w-4 h-4 ${isUr ? 'rotate-180' : ''}`} />
              </button>
              <button
                type="button"
                onClick={onVerify}
                className="px-4 py-3 text-sm font-medium text-stone-700 hover:text-stone-900 underline underline-offset-4 decoration-stone-300 hover:decoration-stone-700 transition-colors whitespace-nowrap shrink-0"
              >
                {isUr ? 'موجودہ آئی ڈی کی تصدیق کریں' : 'Verify an existing ID'}
              </button>
            </div>
          </div>

          {/* 3-Step Workflow Summary */}
          <div className="mt-10 pt-8 border-t border-stone-200 grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div>
              <p className="text-xs font-mono text-stone-500 mb-1">01</p>
              <p className="text-sm font-semibold text-stone-900">
                {isUr ? 'فارم پُر کریں' : 'Submit Form'}
              </p>
              <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                {isUr
                  ? 'دو منٹ میں اپنا نام، رابطہ نمبر اور ادائیگی کی تفصیل درج کریں۔'
                  : 'Fill your member profile and payment details in two minutes.'}
              </p>
            </div>
            <div>
              <p className="text-xs font-mono text-stone-500 mb-1">02</p>
              <p className="text-sm font-semibold text-stone-900">
                {isUr ? '50 ریال کی منظوری' : '50 SR Approval'}
              </p>
              <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                {isUr
                  ? 'ایڈمن 50 ریال موصول ہونے کی تصدیق کر کے درخواست منظور کرے گا۔'
                  : 'Administrator verifies receipt of the 50 SR fee and approves.'}
              </p>
            </div>
            <div>
              <p className="text-xs font-mono text-stone-500 mb-1">03</p>
              <p className="text-sm font-semibold text-stone-900">
                {isUr ? 'آئی ڈی اور پی ڈی ایف تیار' : 'ID & PDF Ready'}
              </p>
              <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                {isUr
                  ? 'منظوری کے فوراً بعد منفرد ڈیجیٹل آئی ڈی اور پی ڈی ایف سرٹیفکیٹ ڈاؤن لوڈ کریں۔'
                  : 'Unique Digital ID and downloadable PDF Certificate unlock live.'}
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="h-72 sm:h-96 lg:h-full min-h-[380px] rounded-xl overflow-hidden border border-stone-200 bg-stone-100">
            {!imgError ? (
              <img
                src={HERO_HALL_IMAGE}
                alt="MLS Overseas Community members hall"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-stone-100">
                <UserCheck className="w-10 h-10 text-[#0B2A5B] mb-3" />
                <p className="font-serif text-xl text-stone-800">MLS Overseas Community</p>
                <p className="text-xs text-stone-500 mt-1">
                  {isUr ? 'آفیشل ڈیجیٹل آئی ڈی اور سرٹیفکیٹ پورٹل' : 'Official Digital ID & Certificate Issuance'}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Full-Width 4-Column Credential Specifications Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-stone-200 rounded-xl bg-white divide-y sm:divide-y-0 sm:divide-x rtl:sm:divide-x-reverse divide-stone-200">
        <div className="p-6">
          <div className="flex items-center justify-between text-stone-500 mb-2">
            <span className="text-xs uppercase tracking-wider">
              {isUr ? 'ممبرشپ فیس' : 'Membership Fee'}
            </span>
            <CheckCircle2 className="w-4 h-4 text-[#0B2A5B]" />
          </div>
          <p className="text-2xl font-serif font-semibold text-stone-900 tabular-nums">50 SR</p>
          <p className="text-xs text-stone-500 mt-1">
            {isUr ? 'سالانہ فیس · کیش، ایس ٹی سی پے، یا بینک' : 'Annual contribution · Cash, STC Pay, or Bank'}
          </p>
        </div>

        <div className="p-6">
          <div className="flex items-center justify-between text-stone-500 mb-2">
            <span className="text-xs uppercase tracking-wider">
              {isUr ? 'منفرد آئی ڈی فارمیٹ' : 'Unique ID Format'}
            </span>
            <UserCheck className="w-4 h-4 text-[#0B2A5B]" />
          </div>
          <p className="text-xl font-mono font-semibold text-stone-900 tabular-nums" dir="ltr">
            MTH-2026-XXXXXX
          </p>
          <p className="text-xs text-stone-500 mt-1">
            {isUr ? 'ایڈمن کی منظوری پر خودکار جاری ہوتا ہے' : 'Auto-generated upon admin approval'}
          </p>
        </div>

        <div className="p-6">
          <div className="flex items-center justify-between text-stone-500 mb-2">
            <span className="text-xs uppercase tracking-wider">
              {isUr ? 'سرٹیفکیٹ ایکسپورٹ' : 'Certificate Export'}
            </span>
            <FileCheck2 className="w-4 h-4 text-[#0B2A5B]" />
          </div>
          <p className="text-2xl font-serif font-semibold text-stone-900">
            {isUr ? 'A4 پی ڈی ایف سرٹیفکیٹ' : 'A4 Landscape PDF'}
          </p>
          <p className="text-xs text-stone-500 mt-1">
            {isUr ? 'پرنٹ کے قابل سرٹیفکیٹ اور ڈیجیٹل کارڈ' : 'Instant print-ready certificate & wallet card'}
          </p>
        </div>

        <div className="p-6">
          <div className="flex items-center justify-between text-stone-500 mb-2">
            <span className="text-xs uppercase tracking-wider">
              {isUr ? 'تصدیق کا نظام' : 'Authenticity'}
            </span>
            <QrCode className="w-4 h-4 text-[#0B2A5B]" />
          </div>
          <p className="text-2xl font-serif font-semibold text-stone-900">
            {isUr ? 'کیو آر تصدیق شدہ' : 'QR Verified'}
          </p>
          <p className="text-xs text-stone-500 mt-1">
            {isUr ? 'آن لائن فوری تصدیق کی سہولت' : 'Real-time public registry verification'}
          </p>
        </div>
      </section>

      {/* Public Community Posts & Bereavement Expense Ledger */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Community Posts Board */}
        <div className="lg:col-span-7 bg-white border border-stone-200 rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 pb-4">
            <div className="flex items-center gap-3">
              <Megaphone className="w-5 h-5 text-[#0B2A5B]" />
              <div>
                <h2 className="text-2xl font-serif font-semibold text-stone-900">
                  {isUr ? 'کمیونٹی پوسٹس اور اعلانات' : 'Community Updates & Announcements'}
                </h2>
                <p className="text-xs text-stone-500">
                  {isUr
                    ? 'ایڈمن کی جانب سے تمام ممبران کے لیے اہم پیغامات'
                    : 'Official posts published by the administration for all members'}
                </p>
              </div>
            </div>

            {isAdmin && (
              <button
                type="button"
                onClick={() => onOpenAdmin('posts')}
                className="px-3.5 py-1.5 text-xs font-medium bg-[#0B2A5B] text-white rounded-lg hover:bg-[#082047] transition-colors whitespace-nowrap shrink-0"
              >
                {isUr ? 'نئی پوسٹ لگائیں' : 'New Post'}
              </button>
            )}
          </div>

          {!postsLoaded ? (
            <div className="space-y-4">
              <div className="h-20 bg-stone-100 rounded-lg animate-pulse" />
              <div className="h-20 bg-stone-100 rounded-lg animate-pulse" />
            </div>
          ) : posts.length === 0 ? (
            <div className="py-8 text-center space-y-1">
              <p className="text-sm font-medium text-stone-700">
                {isUr ? 'ابھی کوئی پوسٹ شائع نہیں ہوئی' : 'No announcements published yet'}
              </p>
              <p className="text-xs text-stone-500">
                {isUr
                  ? 'ایڈمن جو بھی پوسٹ لگائے گا وہ یہاں تمام ممبران کو نظر آئے گی۔'
                  : 'Community updates posted by the admin will appear here automatically.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-stone-200">
              {posts.map((post) => (
                <article key={post.id} className="py-5 first:pt-0 last:pb-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
                    {post.pinned && (
                      <span className="inline-flex items-center gap-1 font-semibold text-[#0B2A5B]">
                        <Pin className="w-3 h-3" />
                        {isUr ? 'اہم' : 'Pinned'}
                      </span>
                    )}
                    {post.pinned && <span aria-hidden="true">·</span>}
                    <span className="font-medium text-stone-700">{post.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatDisplayDate(post.createdAt)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{post.authorName}</span>
                  </div>

                  <h3 className="text-xl font-serif font-semibold text-stone-900">
                    {post.title}
                  </h3>
                  <p className="text-sm text-stone-600 leading-relaxed whitespace-pre-line max-w-prose">
                    {post.content}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>

        {/* Bereavement / Death Expense Transparency Ledger */}
        <div className="lg:col-span-5 bg-white border border-stone-200 rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 pb-4">
            <div className="flex items-center gap-3">
              <HeartHandshake className="w-5 h-5 text-[#0B2A5B]" />
              <div>
                <h2 className="text-2xl font-serif font-semibold text-stone-900">
                  {isUr ? 'وفات اور تعزیتی اخراجات' : 'Bereavement Support Ledger'}
                </h2>
                <p className="text-xs text-stone-500">
                  {isUr
                    ? 'کسی ممبر یا اہلِ خانہ کی وفات پر ہونے والے اخراجات کا شفاف حساب'
                    : 'Transparent record of expenses upon member or family passing'}
                </p>
              </div>
            </div>

            {isAdmin && (
              <button
                type="button"
                onClick={() => onOpenAdmin('expenses')}
                className="px-3.5 py-1.5 text-xs font-medium bg-[#0B2A5B] text-white rounded-lg hover:bg-[#082047] transition-colors whitespace-nowrap shrink-0"
              >
                {isUr ? 'خرچ درج کریں' : 'Log Expense'}
              </button>
            )}
          </div>

          <div className="flex items-baseline justify-between bg-[#FBF9F5] border border-stone-200 rounded-lg px-4 py-3">
            <span className="text-xs uppercase tracking-wider text-stone-500 font-semibold">
              {isUr ? 'کل تعزیتی اخراجات' : 'Total Bereavement Expenses'}
            </span>
            <span className="text-lg font-mono font-semibold text-[#0B2A5B] tabular-nums" dir="ltr">
              {totalBereavementSpent.toLocaleString()} SR
            </span>
          </div>

          {!expensesLoaded ? (
            <div className="space-y-3">
              <div className="h-16 bg-stone-100 rounded-lg animate-pulse" />
              <div className="h-16 bg-stone-100 rounded-lg animate-pulse" />
            </div>
          ) : expenses.length === 0 ? (
            <div className="py-8 text-center space-y-1">
              <p className="text-sm font-medium text-stone-700">
                {isUr ? 'ابھی کوئی تعزیتی خرچ درج نہیں ہوا' : 'No bereavement expenses recorded'}
              </p>
              <p className="text-xs text-stone-500">
                {isUr
                  ? 'ایڈمن کی طرف سے درج کیے گئے تمام اخراجات یہاں تمام ممبران دیکھ سکیں گے۔'
                  : 'Any funeral or family support expenses logged by the admin appear here for transparency.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-stone-200">
              {expenses.map((item) => (
                <div key={item.id} className="py-4 first:pt-0 last:pb-0 space-y-1.5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-stone-900">{item.personName}</p>
                      <p className="text-xs text-stone-500 tabular-nums">
                        {formatDisplayDate(item.expenseDate)}
                      </p>
                    </div>
                    <span className="font-mono text-sm font-semibold text-[#0B2A5B] tabular-nums shrink-0" dir="ltr">
                      {item.expenseAmountSr.toLocaleString()} SR
                    </span>
                  </div>
                  {item.details && (
                    <p className="text-xs text-stone-600 leading-relaxed">{item.details}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
