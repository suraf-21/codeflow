import type { RawImportedFile } from '../../src/types/file';

export const SAMPLE_PROJECT_FILES: RawImportedFile[] = [
  {
    path: 'package.json',
    name: 'package.json',
    extension: '.json',
    sizeBytes: 240,
    content: JSON.stringify(
      {
        name: 'sample-project',
        version: '1.0.0',
        private: true,
        dependencies: {
          react: '^18.3.1',
        },
      },
      null,
      2
    ),
  },
  {
    path: 'src/App.tsx',
    name: 'App.tsx',
    extension: '.tsx',
    sizeBytes: 340,
    content: `import React from 'react';
import { Header } from './components/Header';
import { useUser } from './hooks/useUser';

export function App() {
  const user = useUser('usr_101');
  return (
    <div>
      <Header title="User Dashboard" />
      <p>{user.displayName}</p>
    </div>
  );
}
`,
  },
  {
    path: 'src/components/Header.tsx',
    name: 'Header.tsx',
    extension: '.tsx',
    sizeBytes: 180,
    content: `import React from 'react';

export interface HeaderProps {
  title: string;
}

export const Header = ({ title }: HeaderProps) => {
  return <header><h1>{title}</h1></header>;
};
`,
  },
  {
    path: 'src/hooks/useUser.ts',
    name: 'useUser.ts',
    extension: '.ts',
    sizeBytes: 220,
    content: `import { fetchUserProfile } from '../services/userService';

export function useUser(userId: string) {
  return fetchUserProfile(userId);
}
`,
  },
  {
    path: 'src/services/userService.ts',
    name: 'userService.ts',
    extension: '.ts',
    sizeBytes: 310,
    content: `import { formatDate } from '../utils/formatDate';

export function fetchUserProfile(userId: string) {
  const joinedLabel = formatDate(new Date('2026-01-15'));
  return {
    id: userId,
    displayName: 'Ada Lovelace',
    joinedLabel,
  };
}
`,
  },
  {
    path: 'src/utils/formatDate.ts',
    name: 'formatDate.ts',
    extension: '.ts',
    sizeBytes: 175,
    content: `export function formatDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function unusedHelperNote(): string {
  return 'Not imported internally';
}
`,
  },
];