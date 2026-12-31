import { Component, useState } from 'react';
import { AlertTriangle } from 'lucide-react';

/**
 * Class-based ErrorBoundary (React does not support error boundaries as
 * function components). Catches rendering errors in its subtree and shows
 * a clear message instead of a blank page.
 */
class ErrorBoundary extends Component {
  state = { hasError: false, error: null, errorInfo: null };

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    this.setState({ errorInfo });
    console.error('[PRANA ErrorBoundary] caught error:', error, errorInfo);
  }

  render() {
    const { hasError, error } = this.state;
    if (hasError) {
      return (
        <div className="min-h-[60vh] flex flex-col items-center justify-center p-4 sm:p-6 text-center">
          <div className="card max-w-md w-full space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-prana-900 mb-1.5">Something went wrong</h2>
              <p className="text-sm text-ink-muted leading-relaxed">
                {error?.message || 'An unexpected error occurred while rendering this portal.'}
              </p>
            </div>
            <button
              onClick={() => this.setState({ hasError: false, error: null })}
              className="btn-primary w-full"
            >
              Try again
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

/**
 * Hook-based wrapper that resets the boundary via a key when needed.
 */
export function ErrorBoundaryFallback({ children, resetKey }) {
  const [hasError, setHasError] = useState(false);
  const [error, setError] = useState(null);

  if (hasError) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-4 sm:p-6 text-center">
        <div className="card max-w-md w-full space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-prana-900 mb-1.5">Something went wrong</h2>
            <p className="text-sm text-ink-muted leading-relaxed">
              {error?.message || 'An unexpected error occurred while rendering this portal.'}
            </p>
          </div>
          <button
            onClick={() => {
              setError(null);
              setHasError(false);
            }}
            className="btn-primary w-full"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  return children;
}

export default ErrorBoundary;
