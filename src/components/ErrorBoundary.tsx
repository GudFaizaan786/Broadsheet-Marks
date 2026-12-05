import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#E4D7C3] text-[#211812]">
          <div className="max-w-md w-full rounded-lg bg-[#F3EAD9] border border-[#211812]/25 p-6 space-y-4">
            <h1 className="font-display text-2xl font-semibold">
              Something went wrong on the press
            </h1>
            <p className="text-sm text-[#5B4A3B] leading-relaxed">
              We hit an unexpected issue connecting to your broadsheet. Reloading usually resolves it.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-md bg-[#211812] text-[#F3EAD9] text-sm font-medium hover:bg-[#3A2B21] transition-colors"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
