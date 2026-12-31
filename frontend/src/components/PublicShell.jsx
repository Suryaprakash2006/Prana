import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Shield, Menu, X, Building2 } from 'lucide-react';
import { PranaMark } from './Layout.jsx';

export default function PublicShell({ children, showHomeLink = true, compact = false }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-white overflow-x-hidden">
      {/* Slim deep-emerald top utility bar */}
      <div className="bg-prana-900 text-prana-100 text-[11px] sm:text-xs">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-8 flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 truncate font-medium">
            <Shield className="w-3.5 h-3.5 text-prana-gold shrink-0" />
            Consent-gated clinical records &amp; verified hospital access
          </span>
          <div className="hidden sm:flex items-center gap-4 shrink-0 font-display text-prana-200">
            <Link to="/hospital/login" className="hover:text-white transition-colors">
              Hospital Sign In
            </Link>
            <Link to="/admin/login" className="hover:text-white transition-colors">
              Admin
            </Link>
          </div>
        </div>
      </div>

      {/* Crisp white sticky header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-prana-border">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-3">
            <Link
              to="/"
              className="flex items-center gap-2.5 shrink-0 focus-outline rounded-lg py-1"
            >
              <PranaMark />
              <div className="flex flex-col leading-none">
                <span className="font-display font-extrabold text-lg sm:text-xl tracking-[-0.03em] text-prana-900">
                  PRANA
                </span>
                <span className="text-[10px] font-display font-medium text-prana-600">
                  Health Access
                </span>
              </div>
            </Link>

            <nav className="hidden md:flex items-center gap-1">
              {showHomeLink && (
                <Link
                  to="/"
                  className="px-3.5 py-2 rounded-full text-sm font-display font-medium text-ink-muted hover:text-prana-900 hover:bg-prana-50 transition-colors"
                >
                  Home
                </Link>
              )}
              <Link
                to="/register/patient"
                className="px-3.5 py-2 rounded-full text-sm font-display font-medium text-ink-muted hover:text-prana-900 hover:bg-prana-50 transition-colors"
              >
                Patient
              </Link>
              <Link
                to="/register/doctor"
                className="px-3.5 py-2 rounded-full text-sm font-display font-medium text-ink-muted hover:text-prana-900 hover:bg-prana-50 transition-colors"
              >
                Doctor
              </Link>
              <Link
                to="/hospital/login"
                className="px-3.5 py-2 rounded-full text-sm font-display font-medium text-ink-muted hover:text-prana-900 hover:bg-prana-50 transition-colors"
              >
                Hospital
              </Link>
              <Link to="/login" className="btn-primary btn-sm min-h-[40px] px-5 ml-2">
                Sign in
              </Link>
            </nav>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-full border border-prana-border bg-white text-prana-900 hover:bg-prana-50 focus-outline"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-prana-border bg-white shadow-card">
            <div className="max-w-7xl mx-auto px-3 sm:px-6 py-3 flex flex-col gap-1">
              <Link
                to="/"
                onClick={() => setMobileOpen(false)}
                className="min-h-[42px] flex items-center px-3.5 rounded-xl text-sm font-display font-medium text-ink-muted hover:bg-prana-50 hover:text-prana-900"
              >
                Home
              </Link>
              <Link
                to="/register/patient"
                onClick={() => setMobileOpen(false)}
                className="min-h-[42px] flex items-center px-3.5 rounded-xl text-sm font-display font-medium text-ink-muted hover:bg-prana-50 hover:text-prana-900"
              >
                Register as Patient
              </Link>
              <Link
                to="/register/doctor"
                onClick={() => setMobileOpen(false)}
                className="min-h-[42px] flex items-center px-3.5 rounded-xl text-sm font-display font-medium text-ink-muted hover:bg-prana-50 hover:text-prana-900"
              >
                Register as Doctor
              </Link>
              <Link
                to="/hospital/login"
                onClick={() => setMobileOpen(false)}
                className="min-h-[42px] flex items-center px-3.5 rounded-xl text-sm font-display font-medium text-ink-muted hover:bg-prana-50 hover:text-prana-900"
              >
                Hospital Portal
              </Link>
              <Link
                to="/admin/login"
                onClick={() => setMobileOpen(false)}
                className="min-h-[42px] flex items-center px-3.5 rounded-xl text-sm font-display font-medium text-ink-muted hover:bg-prana-50 hover:text-prana-900"
              >
                Admin Portal
              </Link>
              <div className="pt-2 mt-1 border-t border-prana-border">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="btn-primary w-full min-h-[42px]"
                >
                  Sign in
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>

      <main className={`flex-grow w-full overflow-x-hidden ${compact ? 'bg-prana-mint' : ''}`}>
        {children}
      </main>

      {/* Grounded emerald footer inspired by reference */}
      <footer className="bg-prana-600 text-white relative overflow-hidden">
        <div
          className="pointer-events-none absolute -top-24 -left-16 w-72 h-72 rounded-full bg-white/[0.06]"
          aria-hidden="true"
        />
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-8 sm:py-10 relative">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="space-y-3 sm:col-span-2 lg:col-span-2">
              <div className="flex items-center gap-3">
                <PranaMark inverted className="w-10 h-10" />
                <div>
                  <p className="font-display font-extrabold text-xl tracking-[-0.02em] leading-none">
                    PRANA
                  </p>
                  <p className="text-xs text-prana-100 mt-1">Health Access Network</p>
                </div>
              </div>
              <p className="text-sm text-prana-50/90 max-w-md leading-relaxed">
                Quiet, dependable digital health records built around patient consent, verified
                clinicians, and accredited hospitals.
              </p>
            </div>

            <div>
              <h3 className="text-sm font-display font-bold text-white mb-3">Portals</h3>
              <ul className="space-y-2 text-sm text-prana-50/90">
                <li>
                  <Link to="/login" className="hover:text-white hover:underline underline-offset-4">
                    Patient &amp; Doctor Sign In
                  </Link>
                </li>
                <li>
                  <Link to="/hospital/login" className="hover:text-white hover:underline underline-offset-4">
                    Hospital Sign In
                  </Link>
                </li>
                <li>
                  <Link to="/admin/login" className="hover:text-white hover:underline underline-offset-4">
                    Admin Sign In
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-display font-bold text-white mb-3">Registration</h3>
              <ul className="space-y-2 text-sm text-prana-50/90">
                <li>
                  <Link to="/register/patient" className="hover:text-white hover:underline underline-offset-4">
                    Register as Patient
                  </Link>
                </li>
                <li>
                  <Link to="/register/doctor" className="hover:text-white hover:underline underline-offset-4">
                    Register as Doctor
                  </Link>
                </li>
                <li>
                  <Link to="/register/hospital" className="hover:text-white hover:underline underline-offset-4 inline-flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5" /> Register Hospital
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-8 pt-5 border-t border-white/20 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-prana-100">
            <span>PRANA Health Access &copy; {new Date().getFullYear()}. All rights reserved.</span>
            <span>Built for clear, consent-based care.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
