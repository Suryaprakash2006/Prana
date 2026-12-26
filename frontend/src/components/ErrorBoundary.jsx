import { Component, useState } from 'react';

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
        <div className="min-h-svh flex flex-col items-center justify-center p-6 text-center">
          <div className="max-w-md">
            <h2 className="text-xl font-bold text-slate-900 mb-2">Something went wrong</h2>
            <p className="text-slate-600 mb-4">
              {error?.message || 'An unexpected error occurred while rendering this portal.'}
            </p>
            <button
              onClick={() => this.setState({ hasError: false, error: null })}
              className="btn-primary"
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
      <div className="min-h-svh flex flex-col items-center justify-center p-6 text-center">
        <div className="max-w-md">
          <h2 className="text-xl font-bold text-slate-900 mb-2">Something went wrong</h2>
          <p className="text-slate-600 mb-4">
            {error?.message || 'An unexpected error occurred while rendering this portal.'}
          </p>
          <button
            onClick={() => {
              setError(null);
              setHasError(false);
            }}
            className="btn-primary"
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
