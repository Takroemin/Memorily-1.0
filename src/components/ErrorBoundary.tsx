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
    return { hasError: true, message: error.message || 'Er is een onverwachte fout opgetreden.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF8F5] text-[#1F1D1A] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E6E1D8] rounded-3xl p-8 space-y-4">
            <h1 className="font-display text-2xl font-semibold">Er ging onverwacht iets mis</h1>
            <p className="text-sm text-[#686259] leading-relaxed">
              Je stemopnames en familieherinneringen blijven veilig bewaard. Laad de app opnieuw om verder te gaan.
            </p>
            <p className="text-xs font-mono-num text-[#8C3B4A] bg-[#F2EFE9] p-3 rounded-xl break-words">
              {this.state.message}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="w-full min-h-[44px] rounded-xl bg-[#8C3B4A] text-white text-sm font-medium hover:bg-[#76303D] transition-colors"
            >
              App opnieuw laden
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
