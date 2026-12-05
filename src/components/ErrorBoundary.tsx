import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected application error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      let displayMessage = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string; operationType?: string };
        if (parsed.error) {
          displayMessage = `${parsed.error} (${parsed.operationType ?? 'operation'})`;
        }
      } catch {
        // Not JSON, keep raw message
      }

      const isUr =
        typeof document === 'undefined' || document.documentElement.lang !== 'en';

      return (
        <div
          dir={isUr ? 'rtl' : 'ltr'}
          className="min-h-screen bg-[#FBF9F5] text-[#1C1917] flex items-center justify-center p-6"
        >
          <div className="max-w-lg w-full bg-white border border-stone-200 rounded-xl p-8">
            <p className="text-xs uppercase tracking-widest text-stone-500 mb-2">
              {isUr ? 'سسٹم کی اطلاع' : 'System Notice'}
            </p>
            <h1 className="text-2xl font-serif font-semibold text-stone-900 mb-3">
              {isUr ? 'درخواست مکمل نہیں ہو سکی' : 'Unable to complete request'}
            </h1>
            <p className="text-sm text-stone-600 leading-relaxed mb-6 break-words" dir="ltr">
              {displayMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-sm font-medium bg-[#0B2A5B] text-white rounded-lg hover:bg-[#082047] transition-colors"
            >
              {isUr ? 'پورٹل دوبارہ لوڈ کریں' : 'Reload Portal'}
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
