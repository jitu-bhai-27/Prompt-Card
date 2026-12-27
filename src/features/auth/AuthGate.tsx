import type { ReactNode } from 'react';
import type { AuthSession } from '../../types';
import { LoginPage } from './LoginPage';

interface AuthGateProps {
  loading: boolean;
  session: AuthSession | null;
  onAuthenticated: () => void;
  children: ReactNode;
}

/**
 * Strictly blocks all pages and library data until an authenticated session exists.
 */
export function AuthGate({
  loading,
  session,
  onAuthenticated,
  children,
}: AuthGateProps) {
  if (loading) {
    return (
      <main className="min-h-screen bg-light-surface dark:bg-dark-surface flex items-center justify-center p-6">
        <div
          role="status"
          aria-live="polite"
          className="text-[14px] font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant"
        >
          Checking session...
        </div>
      </main>
    );
  }

  if (!session) {
    return <LoginPage onAuthenticated={onAuthenticated} />;
  }

  return <>{children}</>;
}
