import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let display = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(display);
      if (parsed && parsed.error) {
        display = `${parsed.error} (${parsed.operationType || 'operation'} on ${parsed.path || 'data'})`;
      }
    } catch {
      // Keep raw error message
    }
    return { hasError: true, message: display };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F8F9FC] flex items-center justify-center p-6">
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h1 className="text-lg font-semibold text-[#172554]">Something went wrong</h1>
            <p className="mt-2 text-sm text-[#788195] leading-relaxed">{this.state.message}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-5 w-full min-h-[44px] rounded-xl bg-[#172554] text-white text-sm font-medium hover:bg-[#1e316e] transition-colors"
            >
              Reload Study Sathi
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
