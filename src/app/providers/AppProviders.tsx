import type { ReactNode } from 'react';
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts';

export function AppProviders({ children }: { children: ReactNode }) {
  useKeyboardShortcuts();
  return <>{children}</>;
}