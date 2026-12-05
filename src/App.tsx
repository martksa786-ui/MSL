import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { AdminDashboard } from './components/AdminDashboard';
import { ApplyForm } from './components/ApplyForm';
import { MyMembershipView } from './components/MyMembershipView';
import { OverviewSection, type AdminSectionTab } from './components/OverviewSection';
import { VerifyIdView } from './components/VerifyIdView';
import { useAuth } from './context/AuthContext';
import { useLanguage } from './context/LanguageContext';

type PageView = 'overview' | 'apply' | 'my-membership' | 'verify' | 'admin';

export default function App() {
  const { user, signingIn, signInWithGoogle, signOut } = useAuth();
  const { lang, setLang } = useLanguage();
  const [view, setView] = useState<PageView>('overview');
  const [adminTab, setAdminTab] = useState<AdminSectionTab>('approvals');
  const [initialVerifyId, setInitialVerifyId] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isUr = lang === 'ur';

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const verifyParam = params.get('verify');
    if (verifyParam) {
      setInitialVerifyId(verifyParam.toUpperCase());
      setView('verify');
    }
  }, []);

  const navigate = (next: PageView) => {
    setView(next);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openAdminTab = (tab: AdminSectionTab) => {
    setAdminTab(tab);
    navigate('admin');
  };

  const navItems: { id: PageView; label: string }[] = isUr
    ? [
        { id: 'overview', label: 'صفحہ اول' },
        { id: 'apply', label: 'ممبرشپ فارم' },
        { id: 'my-membership', label: 'میری ممبرشپ' },
        { id: 'verify', label: 'آئی ڈی تصدیق' },
        { id: 'admin', label: 'ایڈمن پینل' },
      ]
    : [
        { id: 'overview', label: 'Overview' },
        { id: 'apply', label: 'Apply' },
        { id: 'my-membership', label: 'My Membership' },
        { id: 'verify', label: 'Verify ID' },
        { id: 'admin', label: 'Admin Console' },
      ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5] text-[#1C1917]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="border-b border-stone-200 bg-[#FBF9F5]/95 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line brand mark with official MLS logo */}
          <button
            type="button"
            onClick={() => navigate('overview')}
            className="inline-flex items-center gap-2.5 font-serif text-lg sm:text-xl font-semibold tracking-tight text-stone-900 whitespace-nowrap shrink-0 text-start"
          >
            <img
              src="/assets/aistudio/file_000000009c3882078609661f9d218606_99eb8fa8.png"
              alt="MLS Overseas Community"
              className="w-8 h-8 rounded-full object-contain shrink-0"
            />
            <span>MLS Overseas Community</span>
          </button>

          {/* Zone 2: Clean single-line navigation links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-stone-600">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                  view === item.id
                    ? 'text-[#0B2A5B] border-[#0B2A5B]'
                    : 'border-transparent hover:text-stone-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex items-center gap-3 shrink-0">
            {user ? (
              <button
                type="button"
                onClick={signOut}
                className="hidden md:inline-flex px-4 py-2 text-xs font-medium text-stone-800 bg-white border border-stone-300 rounded-lg hover:bg-stone-50 transition-colors whitespace-nowrap shrink-0"
              >
                {isUr ? 'لاگ آؤٹ' : 'Sign Out'}
              </button>
            ) : (
              <button
                type="button"
                onClick={signInWithGoogle}
                disabled={signingIn}
                className="hidden md:inline-flex px-4 py-2 text-xs font-medium text-white bg-[#0B2A5B] rounded-lg hover:bg-[#082047] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
              >
                {signingIn
                  ? isUr
                    ? 'لاگ ان ہو رہا ہے...'
                    : 'Signing in...'
                  : isUr
                    ? 'لاگ ان کریں'
                    : 'Sign In'}
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="md:hidden p-2 rounded-lg text-stone-700 hover:bg-stone-200/60"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-stone-200 bg-[#FBF9F5] px-4 py-4 space-y-2">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`block w-full text-start px-3 py-2.5 text-sm font-medium rounded-lg ${
                  view === item.id
                    ? 'bg-[#0B2A5B]/10 text-[#0B2A5B]'
                    : 'text-stone-700 hover:bg-stone-200/50'
                }`}
              >
                {item.label}
              </button>
            ))}
            <div className="pt-2 border-t border-stone-200">
              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    void signOut();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full px-4 py-2.5 text-sm font-medium text-stone-800 bg-white border border-stone-300 rounded-lg"
                >
                  {isUr ? `لاگ آؤٹ (${user.email})` : `Sign Out (${user.email})`}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    void signInWithGoogle();
                    setMobileMenuOpen(false);
                  }}
                  disabled={signingIn}
                  className="w-full px-4 py-2.5 text-sm font-medium text-white bg-[#0B2A5B] rounded-lg"
                >
                  {signingIn
                    ? isUr
                      ? 'لاگ ان ہو رہا ہے...'
                      : 'Signing in...'
                    : isUr
                      ? 'گوگل سے لاگ ان کریں'
                      : 'Sign in with Google'}
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-6 sm:py-10">
        {/* Language Bar above page content */}
        <div className="flex items-center justify-between gap-4 mb-6 pb-4 border-b border-stone-200/80">
          <p className="text-xs text-stone-500">
            {isUr
              ? 'ایم ایل ایس اوورسیز کمیونٹی · بہتر کل کے لیے ایک ساتھ'
              : 'MLS Overseas Community · Together for a Better Tomorrow'}
          </p>
          <div className="inline-flex items-center gap-1 p-1 bg-stone-200/70 rounded-lg shrink-0">
            <button
              type="button"
              onClick={() => setLang('ur')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                isUr ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              اردو
            </button>
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                !isUr ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              English
            </button>
          </div>
        </div>

        {view === 'overview' && (
          <OverviewSection
            onApply={() => navigate('apply')}
            onVerify={() => navigate('verify')}
            onOpenAdmin={openAdminTab}
          />
        )}
        {view === 'apply' && (
          <ApplyForm onSubmitted={() => navigate('my-membership')} />
        )}
        {view === 'my-membership' && (
          <MyMembershipView onApply={() => navigate('apply')} />
        )}
        {view === 'verify' && <VerifyIdView initialId={initialVerifyId} />}
        {view === 'admin' && <AdminDashboard initialTab={adminTab} />}
      </main>

      {/* Clean Institutional Footer */}
      <footer className="border-t border-stone-200 py-8 px-4 sm:px-8 mt-auto">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-500">
          <p>
            {isUr
              ? 'ایم ایل ایس اوورسیز کمیونٹی · 50 ریال آفیشل ممبرشپ پورٹل'
              : 'MLS Overseas Community · Together for a Better Tomorrow · 50 SR Official Credential Portal'}
          </p>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => navigate('apply')}
              className="hover:text-stone-900 transition-colors"
            >
              {isUr ? 'ممبرشپ فارم' : 'Apply'}
            </button>
            <button
              type="button"
              onClick={() => navigate('verify')}
              className="hover:text-stone-900 transition-colors"
            >
              {isUr ? 'آئی ڈی تصدیق' : 'Verify ID'}
            </button>
            <button
              type="button"
              onClick={() => navigate('admin')}
              className="hover:text-stone-900 transition-colors"
            >
              {isUr ? 'ایڈمن پینل' : 'Admin Console'}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
