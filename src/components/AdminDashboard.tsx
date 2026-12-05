import React, { useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
} from 'firebase/firestore';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Pin,
  Search,
  ShieldAlert,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  createBereavementExpense,
  createCommunityPost,
  deleteBereavementExpense,
  deleteCommunityPost,
  saveCommunityFund,
  toggleBereavementExpenseVisibility,
  toggleCommunityPostPinned,
  toggleCommunityPostVisibility,
} from '../services/communityService';
import {
  approveMembershipApplication,
  rejectMembershipApplication,
} from '../services/membershipService';
import {
  COMMUNITY_LIMITS,
  type ApplicationStatus,
  type BereavementExpense,
  type CommunityFund,
  type CommunityPost,
  type MembershipApplication,
  type PostCategory,
} from '../types/membership';
import { formatDisplayDate } from '../utils/membershipId';
import { DigitalIdCard } from './DigitalIdCard';
import type { AdminSectionTab } from './OverviewSection';

type FilterTab = 'all' | ApplicationStatus;

export function AdminDashboard({ initialTab = 'approvals' }: { initialTab?: AdminSectionTab }) {
  const { user, authReady, isAdmin, signingIn, signInWithGoogle } = useAuth();
  const { lang } = useLanguage();
  const isUr = lang === 'ur';

  const [sectionTab, setSectionTab] = useState<AdminSectionTab>(initialTab);

  // Membership Applications state
  const [applications, setApplications] = useState<MembershipApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const [adminNote, setAdminNote] = useState('');
  const [processing, setProcessing] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  // Community Fund state
  const [holderName, setHolderName] = useState('');
  const [balanceSr, setBalanceSr] = useState('0');
  const [fundNote, setFundNote] = useState('');
  const [savingFund, setSavingFund] = useState(false);
  const [fundStatusMsg, setFundStatusMsg] = useState<string | null>(null);
  const [fundError, setFundError] = useState<string | null>(null);

  // Bereavement Expenses state
  const [expenses, setExpenses] = useState<BereavementExpense[]>([]);
  const [personName, setPersonName] = useState('');
  const [expenseAmountSr, setExpenseAmountSr] = useState('');
  const [expenseDate, setExpenseDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [expenseDetails, setExpenseDetails] = useState('');
  const [expensePublished, setExpensePublished] = useState(true);
  const [savingExpense, setSavingExpense] = useState(false);
  const [expenseError, setExpenseError] = useState<string | null>(null);

  // Community Posts state
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [postTitle, setPostTitle] = useState('');
  const [postCategory, setPostCategory] = useState<PostCategory>('Announcement');
  const [postContent, setPostContent] = useState('');
  const [postPinned, setPostPinned] = useState(false);
  const [postPublished, setPostPublished] = useState(true);
  const [savingPost, setSavingPost] = useState(false);
  const [postError, setPostError] = useState<string | null>(null);

  useEffect(() => {
    setSectionTab(initialTab);
  }, [initialTab]);

  const uid = user?.uid;

  useEffect(() => {
    if (!authReady) return;
    if (!uid || !isAdmin) {
      setApplications([]);
      setExpenses([]);
      setPosts([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const unsubApps = onSnapshot(
      query(collection(db, 'applications'), orderBy('createdAt', 'desc'), limit(100)),
      (snapshot) => {
        const rows: MembershipApplication[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<MembershipApplication, 'id'>),
        }));
        setApplications(rows);
        setLoading(false);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'applications');
      },
    );

    const unsubFund = onSnapshot(
      doc(db, 'communitySettings', 'fund'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as CommunityFund;
          setHolderName(data.holderName);
          setBalanceSr(String(data.balanceSr));
          setFundNote(data.note);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'communitySettings/fund');
      },
    );

    const unsubExpenses = onSnapshot(
      query(collection(db, 'bereavementExpenses'), orderBy('createdAt', 'desc'), limit(50)),
      (snap) => {
        setExpenses(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<BereavementExpense, 'id'>),
          })),
        );
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'bereavementExpenses');
      },
    );

    const unsubPosts = onSnapshot(
      query(collection(db, 'communityPosts'), orderBy('createdAt', 'desc'), limit(50)),
      (snap) => {
        setPosts(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<CommunityPost, 'id'>),
          })),
        );
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'communityPosts');
      },
    );

    return () => {
      unsubApps();
      unsubFund();
      unsubExpenses();
      unsubPosts();
    };
  }, [authReady, uid, isAdmin]);

  const selectedApp = useMemo(
    () => applications.find((a) => a.id === selectedAppId) ?? null,
    [applications, selectedAppId],
  );

  const stats = useMemo(() => {
    const total = applications.length;
    const pending = applications.filter((a) => a.status === 'pending').length;
    const approved = applications.filter((a) => a.status === 'approved').length;
    const collectedSr = approved * 50;
    return { total, pending, approved, collectedSr };
  }, [applications]);

  const filteredApplications = useMemo(() => {
    const term = searchQuery.trim().toLowerCase();
    return applications.filter((app) => {
      if (filterTab !== 'all' && app.status !== filterTab) return false;
      if (!term) return true;
      return (
        app.fullName.toLowerCase().includes(term) ||
        app.email.toLowerCase().includes(term) ||
        app.phone.toLowerCase().includes(term) ||
        app.city.toLowerCase().includes(term) ||
        app.membershipId.toLowerCase().includes(term) ||
        app.paymentReference.toLowerCase().includes(term)
      );
    });
  }, [applications, filterTab, searchQuery]);

  const openReviewModal = (app: MembershipApplication) => {
    setSelectedAppId(app.id);
    setAdminNote(app.adminNote || '');
    setActionError(null);
  };

  const handleApprove = async () => {
    if (!selectedApp || !user) return;
    setProcessing(true);
    setActionError(null);
    try {
      await approveMembershipApplication(selectedApp, user.uid, adminNote);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Approval failed.');
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!selectedApp) return;
    setProcessing(true);
    setActionError(null);
    try {
      await rejectMembershipApplication(selectedApp, adminNote);
      setSelectedAppId(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Rejection failed.');
    } finally {
      setProcessing(false);
    }
  };

  const handleSaveFund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingFund(true);
    setFundError(null);
    setFundStatusMsg(null);
    try {
      await saveCommunityFund(user.uid, {
        holderName,
        balanceSr: Number(balanceSr),
        note: fundNote,
      });
      setFundStatusMsg(
        isUr
          ? 'کمیونٹی فنڈ کی تفصیل مین پیج پر اپڈیٹ کر دی گئی ہے۔'
          : 'Community fund status updated on the main page.',
      );
    } catch (err) {
      setFundError(err instanceof Error ? err.message : 'Failed to update fund.');
    } finally {
      setSavingFund(false);
    }
  };

  const handleCreateExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingExpense(true);
    setExpenseError(null);
    try {
      await createBereavementExpense(user.uid, {
        personName,
        expenseAmountSr: Number(expenseAmountSr),
        expenseDate,
        details: expenseDetails,
        published: expensePublished,
      });
      setPersonName('');
      setExpenseAmountSr('');
      setExpenseDetails('');
    } catch (err) {
      setExpenseError(err instanceof Error ? err.message : 'Failed to record expense.');
    } finally {
      setSavingExpense(false);
    }
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingPost(true);
    setPostError(null);
    try {
      await createCommunityPost(user.uid, user.displayName || 'MLS Admin', {
        title: postTitle,
        category: postCategory,
        content: postContent,
        pinned: postPinned,
        published: postPublished,
      });
      setPostTitle('');
      setPostContent('');
      setPostPinned(false);
    } catch (err) {
      setPostError(err instanceof Error ? err.message : 'Failed to publish post.');
    } finally {
      setSavingPost(false);
    }
  };

  if (!authReady || loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-64 bg-stone-200 rounded animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 bg-white border border-stone-200 rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="h-72 bg-white border border-stone-200 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-xl mx-auto bg-white border border-stone-200 rounded-xl p-8 sm:p-10 space-y-5">
        <div className="flex items-center gap-2 text-stone-500 text-xs uppercase tracking-widest font-semibold">
          <Lock className="w-4 h-4 text-[#0B2A5B]" />
          {isUr ? 'انتظامیہ' : 'Administration'}
        </div>
        <h2 className="text-3xl font-serif font-semibold text-stone-900">
          {isUr ? 'ایڈمن لاگ ان درکار ہے' : 'Administrator Sign In Required'}
        </h2>
        <p className="text-sm text-stone-600 leading-relaxed">
          {isUr ? (
            <>
              50 ریال کی ممبرشپ درخواستوں کی منظوری، کمیونٹی فنڈ، تعزیتی اخراجات اور مین پیج
              پوسٹس کو کنٹرول کرنے کے لیے اپنی ایڈمن گوگل ای میل (<strong dir="ltr">martksa786@gmail.com</strong>) سے لاگ ان کریں۔
            </>
          ) : (
            'Sign in with your authorized administrator Google account to review 50 SR membership requests, update community fund holdings, log bereavement expenses, and publish posts.'
          )}
        </p>
        <button
          type="button"
          onClick={signInWithGoogle}
          disabled={signingIn}
          className="px-5 py-2.5 text-sm font-medium bg-[#0B2A5B] text-white rounded-lg hover:bg-[#082047] disabled:opacity-60 transition-colors"
        >
          {signingIn
            ? isUr
              ? 'لاگ ان ہو رہا ہے...'
              : 'Signing in...'
            : isUr
              ? 'گوگل سے لاگ ان کریں'
              : 'Sign in with Google'}
        </button>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto bg-white border border-stone-200 rounded-xl p-8 sm:p-10 space-y-4">
        <div className="flex items-center gap-2 text-amber-800 text-xs uppercase tracking-widest font-semibold">
          <ShieldAlert className="w-4 h-4" />
          {isUr ? 'محدود رسائی' : 'Restricted Area'}
        </div>
        <h2 className="text-3xl font-serif font-semibold text-stone-900">
          {isUr ? 'ایڈمن کی اجازت درکار ہے' : 'Administrator privileges required'}
        </h2>
        <p className="text-sm text-stone-600 leading-relaxed">
          {isUr ? (
            <>
              آپ فی الحال <strong className="text-stone-900" dir="ltr">{user.email}</strong> سے لاگ ان
              ہیں، جس کے پاس ایڈمن اختیارات نہیں ہیں۔ براہِ کرم{' '}
              <strong dir="ltr">martksa786@gmail.com</strong> سے لاگ ان کریں۔
            </>
          ) : (
            <>
              You are currently signed in as <strong className="text-stone-900">{user.email}</strong>,
              which does not have administrator approval permissions. Please sign in with the
              authorized administrator account to manage the portal.
            </>
          )}
        </p>
      </div>
    );
  }

  const sectionTabs: { id: AdminSectionTab; label: string }[] = isUr
    ? [
        { id: 'approvals', label: 'ممبرشپ منظوری' },
        { id: 'fund', label: 'کمیونٹی فنڈ' },
        { id: 'expenses', label: 'وفات کے اخراجات' },
        { id: 'posts', label: 'مین پیج پوسٹس' },
      ]
    : [
        { id: 'approvals', label: 'Membership Approvals' },
        { id: 'fund', label: 'Community Fund' },
        { id: 'expenses', label: 'Death Expenses' },
        { id: 'posts', label: 'Main Page Posts' },
      ];

  const filterLabels: Record<FilterTab, string> = isUr
    ? { all: 'تمام', pending: 'زیرِ غور', approved: 'منظور شدہ', rejected: 'مسترد' }
    : { all: 'All', pending: 'Pending', approved: 'Approved', rejected: 'Rejected' };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-stone-200 pb-6">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#0B2A5B] font-semibold mb-1">
            {isUr ? 'ایم ایل ایس ایڈمن کنسول' : 'MLS Administration Console'}
          </p>
          <h2 className="text-3xl sm:text-4xl font-serif font-semibold text-stone-900">
            {isUr ? 'کمیونٹی مینجمنٹ اور منظوری' : 'Community Management & Approvals'}
          </h2>
        </div>
        <p className="text-xs text-stone-500">
          {isUr ? 'ایڈمن اکاؤنٹ: ' : 'Signed in as '}
          <span className="font-medium text-stone-800" dir="ltr">
            {user.email}
          </span>
        </p>
      </div>

      {/* Admin Management Section Switcher */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-stone-200/70 rounded-lg self-start w-fit">
        {sectionTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSectionTab(tab.id)}
            className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              sectionTab === tab.id
                ? 'bg-white text-stone-900 shadow-sm'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: MEMBERSHIP APPROVALS */}
      {sectionTab === 'approvals' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-stone-200 rounded-xl bg-white divide-y sm:divide-y-0 sm:divide-x rtl:sm:divide-x-reverse divide-stone-200">
            <div className="p-5">
              <p className="text-xs text-stone-500 uppercase tracking-wider">
                {isUr ? 'کل درخواستیں' : 'Total Requests'}
              </p>
              <p className="text-3xl font-serif font-semibold text-stone-900 mt-1 tabular-nums">
                {stats.total}
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs text-amber-800 uppercase tracking-wider">
                {isUr ? 'زیرِ غور (50 ریال)' : 'Pending 50 SR'}
              </p>
              <p className="text-3xl font-serif font-semibold text-amber-800 mt-1 tabular-nums">
                {stats.pending}
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs text-[#0B2A5B] uppercase tracking-wider">
                {isUr ? 'منظور شدہ ممبران' : 'Approved Members'}
              </p>
              <p className="text-3xl font-serif font-semibold text-[#0B2A5B] mt-1 tabular-nums">
                {stats.approved}
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs text-stone-500 uppercase tracking-wider">
                {isUr ? 'موصول شدہ فیس' : 'Verified Revenue'}
              </p>
              <p className="text-3xl font-serif font-semibold text-stone-900 mt-1 tabular-nums" dir="ltr">
                {stats.collectedSr.toLocaleString()} SR
              </p>
            </div>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="inline-flex items-center gap-1 p-1 bg-stone-200/70 rounded-lg self-start">
              {(['all', 'pending', 'approved', 'rejected'] as FilterTab[]).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilterTab(tab)}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    filterTab === tab
                      ? 'bg-white text-stone-900 shadow-sm'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {filterLabels[tab]}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-stone-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isUr ? 'نام، فون، شہر یا آئی ڈی تلاش کریں...' : 'Search name, phone, city, or ID...'}
                className="w-full ps-9 pe-3.5 py-2 text-sm bg-white border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B2A5B]/20 focus:border-[#0B2A5B]"
              />
            </div>
          </div>

          {filteredApplications.length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-xl p-10 text-center space-y-2">
              <p className="text-base font-medium text-stone-800">
                {isUr ? 'کوئی درخواست موجود نہیں' : 'No matching membership requests'}
              </p>
              <p className="text-xs text-stone-500">
                {isUr
                  ? 'ممبران کی نئی درخواستیں جمع ہونے کے فوراً بعد یہاں نظر آئیں گی۔'
                  : 'New applications submitted by members will appear here in real time.'}
              </p>
            </div>
          ) : (
            <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-start border-collapse">
                  <thead>
                    <tr className="border-b border-stone-200 bg-[#FBF9F5] text-[11px] uppercase tracking-wider text-stone-500">
                      <th className="py-3 px-4 font-semibold text-start">
                        {isUr ? 'درخواست گزار' : 'Applicant'}
                      </th>
                      <th className="py-3 px-4 font-semibold text-start">
                        {isUr ? 'رابطہ' : 'Contact'}
                      </th>
                      <th className="py-3 px-4 font-semibold text-start">
                        {isUr ? '50 ریال تفصیل' : '50 SR Settlement'}
                      </th>
                      <th className="py-3 px-4 font-semibold text-start">
                        {isUr ? 'اسٹیٹس' : 'Status'}
                      </th>
                      <th className="py-3 px-4 font-semibold text-start">
                        {isUr ? 'ڈیجیٹل آئی ڈی' : 'Digital ID'}
                      </th>
                      <th className="py-3 px-4 font-semibold text-end">
                        {isUr ? 'کارروائی' : 'Action'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200 text-sm">
                    {filteredApplications.map((app) => (
                      <tr key={app.id} className="hover:bg-stone-50/70 transition-colors">
                        <td className="py-3.5 px-4 align-top">
                          <p className="font-semibold text-stone-900">{app.fullName}</p>
                          <p className="text-xs text-stone-500">
                            {app.city} · {app.membershipType}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 align-top">
                          <p className="text-xs text-stone-800 tabular-nums" dir="ltr">
                            {app.phone}
                          </p>
                          <p className="text-xs text-stone-500" dir="ltr">
                            {app.email}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 align-top">
                          <p className="text-xs font-medium text-stone-900 tabular-nums">
                            50 SR · {app.paymentMethod}
                          </p>
                          <p className="text-xs font-mono text-stone-500" dir="ltr">
                            {app.paymentReference || (app.paymentStatus === 'paid' ? 'Confirmed' : 'No ref')}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 align-top">
                          {app.status === 'approved' && (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B2A5B]">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {isUr ? 'منظور شدہ' : 'Approved'}
                            </span>
                          )}
                          {app.status === 'pending' && (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800">
                              {isUr ? 'زیرِ غور (50 ریال)' : 'Pending 50 SR'}
                            </span>
                          )}
                          {app.status === 'rejected' && (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700">
                              <XCircle className="w-3.5 h-3.5" />
                              {isUr ? 'مسترد' : 'Rejected'}
                            </span>
                          )}
                          <p className="text-[11px] text-stone-400 mt-0.5 tabular-nums">
                            {formatDisplayDate(app.createdAt)}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 align-top font-mono text-xs text-stone-800 tabular-nums" dir="ltr">
                          {app.membershipId || '—'}
                        </td>
                        <td className="py-3.5 px-4 align-top text-end">
                          {app.status === 'pending' ? (
                            <button
                              type="button"
                              onClick={() => openReviewModal(app)}
                              className="px-3.5 py-1.5 text-xs font-medium bg-[#0B2A5B] text-white rounded-md hover:bg-[#082047] transition-colors whitespace-nowrap shrink-0"
                            >
                              {isUr ? 'منظور کریں' : 'Review & Approve'}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openReviewModal(app)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-stone-300 text-stone-800 rounded-md hover:bg-stone-50 transition-colors whitespace-nowrap shrink-0"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              {app.status === 'approved'
                                ? isUr
                                  ? 'آئی ڈی اور PDF'
                                  : 'ID & PDF'
                                : isUr
                                  ? 'جائزہ'
                                  : 'Review'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: COMMUNITY FUND HOLDER & BALANCE */}
      {sectionTab === 'fund' && (
        <div className="max-w-2xl bg-white border border-stone-200 rounded-xl p-6 sm:p-8 space-y-6">
          <div>
            <h3 className="text-2xl font-serif font-semibold text-stone-900">
              {isUr ? 'کمیونٹی فنڈ کے نگران اور بیلنس' : 'Community Fund Custodian & Balance'}
            </h3>
            <p className="text-sm text-stone-600 mt-1">
              {isUr
                ? 'یہاں سیٹ کریں کہ کمیونٹی کا پیسہ اس وقت کس ممبر کے پاس ہے اور کل کتنی رقم موجود ہے۔ یہ تفصیل مین پیج کے سب سے اوپر تمام ممبران کو نظر آئے گی۔'
                : 'Set the member currently holding the community funds and the exact available amount in SR. This displays at the top of the main page for all members to see.'}
            </p>
          </div>

          {fundError && (
            <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
              {fundError}
            </div>
          )}
          {fundStatusMsg && (
            <div className="text-sm text-[#0B2A5B] bg-blue-50 border border-blue-200 rounded-lg px-4 py-3">
              {fundStatusMsg}
            </div>
          )}

          <form onSubmit={handleSaveFund} className="space-y-5">
            <div>
              <label htmlFor="holderName" className="block text-xs font-semibold text-stone-700 mb-1.5">
                {isUr ? 'جس ممبر کے پاس پیسہ ہے اس کا نام *' : 'Member Name Holding Funds *'}
              </label>
              <input
                id="holderName"
                type="text"
                required
                minLength={COMMUNITY_LIMITS.holderNameMin}
                maxLength={COMMUNITY_LIMITS.holderNameMax}
                value={holderName}
                onChange={(e) => setHolderName(e.target.value)}
                placeholder={isUr ? 'مثلاً: محمد طارق (خزانچی)' : 'e.g., Muhammad Tariq (Treasurer)'}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B2A5B]/20 focus:border-[#0B2A5B]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="balanceSr" className="block text-xs font-semibold text-stone-700">
                  {isUr ? 'موجودہ کمیونٹی رقم (SR) *' : 'Current Community Balance (SR) *'}
                </label>
                <button
                  type="button"
                  onClick={() => setBalanceSr(String(stats.collectedSr))}
                  className="text-xs font-medium text-[#0B2A5B] hover:underline"
                >
                  {isUr
                    ? `منظور شدہ 50 ریال کل رقم بھریں (${stats.collectedSr.toLocaleString()} SR)`
                    : `Use approved 50 SR total (${stats.collectedSr.toLocaleString()} SR)`}
                </button>
              </div>
              <input
                id="balanceSr"
                type="number"
                required
                min={0}
                step="0.01"
                value={balanceSr}
                onChange={(e) => setBalanceSr(e.target.value)}
                dir="ltr"
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#FBF9F5] border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B2A5B]/20 focus:border-[#0B2A5B] tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="fundNote" className="block text-xs font-semibold text-stone-700 mb-1.5">
                {isUr ? 'اختیاری نوٹ' : 'Optional Note'}
              </label>
              <input
                id="fundNote"
                type="text"
                maxLength={COMMUNITY_LIMITS.fundNoteMax}
                value={fundNote}
                onChange={(e) => setFundNote(e.target.value)}
                placeholder={isUr ? 'مثلاً: دسمبر کے چندے کے بعد کل بیلنس' : 'e.g., Cash & bank balance verified after December contributions'}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B2A5B]/20 focus:border-[#0B2A5B]"
              />
            </div>

            <button
              type="submit"
              disabled={savingFund}
              className="px-6 py-2.5 text-sm font-medium bg-[#0B2A5B] text-white rounded-lg hover:bg-[#082047] disabled:opacity-60 transition-colors"
            >
              {savingFund
                ? isUr
                  ? 'مین پیج اپڈیٹ ہو رہا ہے...'
                  : 'Updating Main Page...'
                : isUr
                  ? 'مین پیج پر محفوظ کریں'
                  : 'Save Fund Status to Main Page'}
            </button>
          </form>
        </div>
      )}

      {/* TAB 3: DEATH / BEREAVEMENT EXPENSES */}
      {sectionTab === 'expenses' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 bg-white border border-stone-200 rounded-xl p-6 sm:p-8 space-y-5">
            <div>
              <h3 className="text-2xl font-serif font-semibold text-stone-900">
                {isUr ? 'وفات / تعزیتی خرچ درج کریں' : 'Record Bereavement Expense'}
              </h3>
              <p className="text-xs text-stone-600 mt-1">
                {isUr
                  ? 'اگر کمیونٹی میں کسی کی وفات ہو تو اس پر ہونے والے اخراجات یہاں درج کریں تاکہ ہر ممبر مین پیج پر دیکھ سکے۔'
                  : 'Log expenses spent when a community member or family passes away so every member can view it transparently on the main page.'}
              </p>
            </div>

            {expenseError && (
              <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
                {expenseError}
              </div>
            )}

            <form onSubmit={handleCreateExpense} className="space-y-4">
              <div>
                <label htmlFor="personName" className="block text-xs font-semibold text-stone-700 mb-1.5">
                  {isUr ? 'مرحوم کا نام / تفصیل *' : 'Deceased Person / Case Name *'}
                </label>
                <input
                  id="personName"
                  type="text"
                  required
                  minLength={COMMUNITY_LIMITS.personNameMin}
                  maxLength={COMMUNITY_LIMITS.personNameMax}
                  value={personName}
                  onChange={(e) => setPersonName(e.target.value)}
                  placeholder={isUr ? 'مثلاً: مرحوم احمد خان' : 'e.g., Late Brother Ahmad Khan'}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B2A5B]/20 focus:border-[#0B2A5B]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="expenseAmountSr" className="block text-xs font-semibold text-stone-700 mb-1.5">
                    {isUr ? 'کل خرچ (SR) *' : 'Total Expense (SR) *'}
                  </label>
                  <input
                    id="expenseAmountSr"
                    type="number"
                    required
                    min={0}
                    step="0.01"
                    value={expenseAmountSr}
                    onChange={(e) => setExpenseAmountSr(e.target.value)}
                    placeholder="1500"
                    dir="ltr"
                    className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#FBF9F5] border border-stone-300 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="expenseDate" className="block text-xs font-semibold text-stone-700 mb-1.5">
                    {isUr ? 'تاریخ *' : 'Date *'}
                  </label>
                  <input
                    id="expenseDate"
                    type="date"
                    required
                    value={expenseDate}
                    onChange={(e) => setExpenseDate(e.target.value)}
                    dir="ltr"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-stone-300 rounded-lg tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="expenseDetails" className="block text-xs font-semibold text-stone-700 mb-1.5">
                  {isUr ? 'اخراجات کی تفصیل' : 'Expense Breakdown / Details'}
                </label>
                <textarea
                  id="expenseDetails"
                  rows={3}
                  maxLength={COMMUNITY_LIMITS.expenseDetailsMax}
                  value={expenseDetails}
                  onChange={(e) => setExpenseDetails(e.target.value)}
                  placeholder={isUr ? 'مثلاً: تدفین، کاغذی کارروائی اور اہلِ خانہ کی مالی معاونت' : 'e.g., Burial arrangements, repatriation paperwork, and family assistance'}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B2A5B]/20 focus:border-[#0B2A5B]"
                />
              </div>

              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={expensePublished}
                  onChange={(e) => setExpensePublished(e.target.checked)}
                  className="w-4 h-4 rounded border-stone-300 text-[#0B2A5B]"
                />
                <span className="text-xs text-stone-700">
                  {isUr ? 'مین پیج پر فوری دکھائیں' : 'Display immediately on main page'}
                </span>
              </label>

              <button
                type="submit"
                disabled={savingExpense}
                className="w-full px-5 py-2.5 text-sm font-medium bg-[#0B2A5B] text-white rounded-lg hover:bg-[#082047] disabled:opacity-60 transition-colors"
              >
                {savingExpense
                  ? isUr
                    ? 'محفوظ ہو رہا ہے...'
                    : 'Saving Expense...'
                  : isUr
                    ? 'خرچ محفوظ کریں'
                    : 'Save Bereavement Expense'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 bg-white border border-stone-200 rounded-xl p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between border-b border-stone-200 pb-4">
              <h3 className="text-xl font-serif font-semibold text-stone-900">
                {isUr
                  ? `درج شدہ تعزیتی اخراجات (${expenses.length})`
                  : `Recorded Bereavement Expenses (${expenses.length})`}
              </h3>
              <span className="font-mono text-sm font-semibold text-[#0B2A5B] tabular-nums" dir="ltr">
                {expenses.reduce((s, e) => s + e.expenseAmountSr, 0).toLocaleString()} SR
              </span>
            </div>

            {expenses.length === 0 ? (
              <p className="text-sm text-stone-500 py-6 text-center">
                {isUr ? 'ابھی کوئی تعزیتی خرچ درج نہیں ہوا۔' : 'No bereavement expenses recorded yet.'}
              </p>
            ) : (
              <div className="divide-y divide-stone-200">
                {expenses.map((item) => (
                  <div key={item.id} className="py-4 first:pt-0 last:pb-0 flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-stone-900">{item.personName}</p>
                      <p className="text-xs text-stone-500 tabular-nums">
                        {formatDisplayDate(item.expenseDate)} ·{' '}
                        <span className="font-mono font-semibold text-[#0B2A5B]" dir="ltr">
                          {item.expenseAmountSr.toLocaleString()} SR
                        </span>{' '}
                        · {item.published ? (isUr ? 'مین پیج پر موجود' : 'Visible') : isUr ? 'پوشیدہ' : 'Hidden'}
                      </p>
                      {item.details && <p className="text-xs text-stone-600">{item.details}</p>}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleBereavementExpenseVisibility(item.id, !item.published)}
                        title={item.published ? 'Hide from main page' : 'Show on main page'}
                        className="p-2 rounded-lg border border-stone-200 text-stone-600 hover:text-stone-900 hover:bg-stone-50"
                      >
                        {item.published ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteBereavementExpense(item.id)}
                        title="Delete record"
                        className="p-2 rounded-lg border border-red-200 text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: MAIN PAGE COMMUNITY POSTS */}
      {sectionTab === 'posts' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 bg-white border border-stone-200 rounded-xl p-6 sm:p-8 space-y-5">
            <div>
              <h3 className="text-2xl font-serif font-semibold text-stone-900">
                {isUr ? 'مین پیج پر پوسٹ لگائیں' : 'Publish Main Page Post'}
              </h3>
              <p className="text-xs text-stone-600 mt-1">
                {isUr
                  ? 'یہاں سے پوسٹ شائع کریں تاکہ تمام ممبران مین پیج پر پڑھ سکیں۔'
                  : 'Write announcements, charity updates, or notices for all members on the main page.'}
              </p>
            </div>

            {postError && (
              <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
                {postError}
              </div>
            )}

            <form onSubmit={handleCreatePost} className="space-y-4">
              <div>
                <label htmlFor="postTitle" className="block text-xs font-semibold text-stone-700 mb-1.5">
                  {isUr ? 'پوسٹ کا عنوان *' : 'Post Title *'}
                </label>
                <input
                  id="postTitle"
                  type="text"
                  required
                  minLength={COMMUNITY_LIMITS.postTitleMin}
                  maxLength={COMMUNITY_LIMITS.postTitleMax}
                  value={postTitle}
                  onChange={(e) => setPostTitle(e.target.value)}
                  placeholder={isUr ? 'مثلاً: ماہانہ کمیونٹی اجلاس و فنڈ اپڈیٹ' : 'e.g., Monthly Community Gathering & Fund Update'}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B2A5B]/20 focus:border-[#0B2A5B]"
                />
              </div>

              <div>
                <label htmlFor="postCategory" className="block text-xs font-semibold text-stone-700 mb-1.5">
                  {isUr ? 'زمرہ (کیٹیگری)' : 'Category'}
                </label>
                <select
                  id="postCategory"
                  value={postCategory}
                  onChange={(e) => setPostCategory(e.target.value as PostCategory)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-stone-300 rounded-lg"
                >
                  <option value="Announcement">{isUr ? 'اعلان (Announcement)' : 'Announcement'}</option>
                  <option value="Charity Update">{isUr ? 'فلاحی اپڈیٹ (Charity)' : 'Charity Update'}</option>
                  <option value="Community Meeting">{isUr ? 'کمیونٹی میٹنگ' : 'Community Meeting'}</option>
                  <option value="Urgent Notice">{isUr ? 'اہم اطلاع (Urgent)' : 'Urgent Notice'}</option>
                </select>
              </div>

              <div>
                <label htmlFor="postContent" className="block text-xs font-semibold text-stone-700 mb-1.5">
                  {isUr ? 'پیغام *' : 'Message *'}
                </label>
                <textarea
                  id="postContent"
                  rows={5}
                  required
                  minLength={COMMUNITY_LIMITS.postContentMin}
                  maxLength={COMMUNITY_LIMITS.postContentMax}
                  value={postContent}
                  onChange={(e) => setPostContent(e.target.value)}
                  placeholder={isUr ? 'تمام ممبران کے لیے اپنا پیغام یہاں لکھیں...' : 'Write your message for all MLS Overseas Community members...'}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B2A5B]/20 focus:border-[#0B2A5B]"
                />
              </div>

              <div className="flex flex-col gap-2">
                <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={postPinned}
                    onChange={(e) => setPostPinned(e.target.checked)}
                    className="w-4 h-4 rounded border-stone-300 text-[#0B2A5B]"
                  />
                  <span className="text-xs text-stone-700">
                    {isUr ? 'سب سے اوپر پن کریں' : 'Pin post to top'}
                  </span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={postPublished}
                    onChange={(e) => setPostPublished(e.target.checked)}
                    className="w-4 h-4 rounded border-stone-300 text-[#0B2A5B]"
                  />
                  <span className="text-xs text-stone-700">
                    {isUr ? 'فوری طور پر مین پیج پر شائع کریں' : 'Publish immediately on main page'}
                  </span>
                </label>
              </div>

              <button
                type="submit"
                disabled={savingPost}
                className="w-full px-5 py-2.5 text-sm font-medium bg-[#0B2A5B] text-white rounded-lg hover:bg-[#082047] disabled:opacity-60 transition-colors"
              >
                {savingPost
                  ? isUr
                    ? 'شائع ہو رہا ہے...'
                    : 'Publishing...'
                  : isUr
                    ? 'مین پیج پر پوسٹ لگائیں'
                    : 'Publish Post to Main Page'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 bg-white border border-stone-200 rounded-xl p-6 sm:p-8 space-y-5">
            <div className="border-b border-stone-200 pb-4">
              <h3 className="text-xl font-serif font-semibold text-stone-900">
                {isUr ? `تمام کمیونٹی پوسٹس (${posts.length})` : `All Community Posts (${posts.length})`}
              </h3>
            </div>

            {posts.length === 0 ? (
              <p className="text-sm text-stone-500 py-6 text-center">
                {isUr ? 'ابھی کوئی پوسٹ نہیں لگائی گئی۔' : 'No community posts created yet.'}
              </p>
            ) : (
              <div className="divide-y divide-stone-200">
                {posts.map((post) => (
                  <div key={post.id} className="py-4 first:pt-0 last:pb-0 flex items-start justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
                        <span className="font-medium text-stone-700">{post.category}</span>
                        <span>·</span>
                        <span>{formatDisplayDate(post.createdAt)}</span>
                        <span>·</span>
                        <span>{post.published ? (isUr ? 'شائع شدہ' : 'Published') : isUr ? 'ڈرافٹ' : 'Draft'}</span>
                        {post.pinned && (
                          <>
                            <span>·</span>
                            <span className="font-semibold text-[#0B2A5B]">
                              {isUr ? 'پن شدہ' : 'Pinned'}
                            </span>
                          </>
                        )}
                      </div>
                      <p className="text-base font-serif font-semibold text-stone-900">{post.title}</p>
                      <p className="text-xs text-stone-600 line-clamp-2">{post.content}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleCommunityPostPinned(post.id, !post.pinned)}
                        title={post.pinned ? 'Unpin' : 'Pin to top'}
                        className={`p-2 rounded-lg border transition-colors ${
                          post.pinned
                            ? 'border-[#0B2A5B] text-[#0B2A5B] bg-[#0B2A5B]/5'
                            : 'border-stone-200 text-stone-600 hover:bg-stone-50'
                        }`}
                      >
                        <Pin className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleCommunityPostVisibility(post.id, !post.published)}
                        title={post.published ? 'Unpublish' : 'Publish'}
                        className="p-2 rounded-lg border border-stone-200 text-stone-600 hover:text-stone-900 hover:bg-stone-50"
                      >
                        {post.published ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteCommunityPost(post.id)}
                        title="Delete post"
                        className="p-2 rounded-lg border border-red-200 text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Review / Approval / Certificate Modal */}
      {selectedApp && (
        <div
          className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-[1px] flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[#FBF9F5] border border-stone-200 rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-6">
            <div className="flex items-start justify-between gap-4 border-b border-stone-200 pb-4">
              <div>
                <p className="text-xs uppercase tracking-widest text-[#0B2A5B] font-semibold">
                  {isUr ? 'ممبرشپ کا جائزہ' : 'Membership Review'}
                </p>
                <h3 className="text-2xl font-serif font-semibold text-stone-900 mt-0.5">
                  {selectedApp.fullName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAppId(null)}
                aria-label="Close review modal"
                className="p-2 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-200/60 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {actionError && (
              <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
                {actionError}
              </div>
            )}

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white border border-stone-200 rounded-lg p-5 text-sm">
              <div>
                <dt className="text-xs text-stone-500">{isUr ? 'ای میل' : 'Email'}</dt>
                <dd className="font-medium text-stone-900 mt-0.5 break-all" dir="ltr">
                  {selectedApp.email}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-stone-500">{isUr ? 'فون / واٹس ایپ' : 'Phone / WhatsApp'}</dt>
                <dd className="font-medium text-stone-900 mt-0.5 tabular-nums" dir="ltr">
                  {selectedApp.phone}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-stone-500">{isUr ? 'شہر اور ادارہ' : 'City & Organization'}</dt>
                <dd className="font-medium text-stone-900 mt-0.5">
                  {selectedApp.city}
                  {selectedApp.organization ? ` · ${selectedApp.organization}` : ''}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-stone-500">{isUr ? 'اقامہ / شناختی آخری 4 ہندسے' : 'ID / Iqama Last 4'}</dt>
                <dd className="font-mono text-stone-900 mt-0.5" dir="ltr">
                  {selectedApp.nationalIdLast4 || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-stone-500">{isUr ? 'فیس اور طریقہ' : 'Fee & Method'}</dt>
                <dd className="font-medium text-stone-900 mt-0.5 tabular-nums">
                  50 SR · {selectedApp.paymentMethod}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-stone-500">{isUr ? 'رسید / حوالہ نمبر' : 'Submitted Reference'}</dt>
                <dd className="font-mono text-stone-900 mt-0.5" dir="ltr">
                  {selectedApp.paymentReference || (isUr ? 'کوئی نمبر درج نہیں' : 'None provided')}
                </dd>
              </div>
            </dl>

            {selectedApp.status === 'approved' ? (
              <div className="space-y-6">
                <DigitalIdCard application={selectedApp} />
                <div className="pt-4 border-t border-stone-200 flex items-center justify-between gap-4">
                  <p className="text-xs text-stone-500">
                    {isUr ? 'کیا اس ممبرشپ کو منسوخ کرنا ہے؟' : 'Need to revoke this credential?'}
                  </p>
                  <button
                    type="button"
                    onClick={handleReject}
                    disabled={processing}
                    className="px-4 py-2 text-xs font-medium text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50 disabled:opacity-60 transition-colors"
                  >
                    {processing
                      ? isUr
                        ? 'اپڈیٹ ہو رہا ہے...'
                        : 'Updating...'
                      : isUr
                        ? 'ممبرشپ منسوخ کریں'
                        : 'Revoke Membership'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label htmlFor="adminNote" className="block text-xs font-semibold text-stone-700 mb-1.5">
                    {isUr
                      ? 'تصدیقی نوٹ (منظوری کے لیے اختیاری، مسترد کرنے کی صورت میں وجہ لکھیں)'
                      : 'Verification / Receipt Note (Optional for approval, reason if rejecting)'}
                  </label>
                  <input
                    id="adminNote"
                    type="text"
                    maxLength={300}
                    value={adminNote}
                    onChange={(e) => setAdminNote(e.target.value)}
                    placeholder={isUr ? 'مثلاً: 50 ریال کیش موصول ہوئے' : 'e.g., 50 SR received via STC Pay on 4 Dec'}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B2A5B]/20 focus:border-[#0B2A5B]"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleApprove}
                    disabled={processing}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-[#0B2A5B] text-white rounded-lg hover:bg-[#082047] disabled:opacity-60 transition-colors"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {processing
                      ? isUr
                        ? 'آئی ڈی جاری ہو رہا ہے...'
                        : 'Generating ID & Approving...'
                      : isUr
                        ? '50 ریال موصول ہونے کی تصدیق و منظوری'
                        : 'Confirm 50 SR Received & Approve'}
                  </button>

                  {selectedApp.status === 'pending' && (
                    <button
                      type="button"
                      onClick={handleReject}
                      disabled={processing}
                      className="px-4 py-2.5 text-sm font-medium text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50 disabled:opacity-60 transition-colors"
                    >
                      {isUr ? 'درخواست مسترد کریں' : 'Reject Request'}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
