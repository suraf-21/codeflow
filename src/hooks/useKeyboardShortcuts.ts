import { useEffect } from 'react';
import { useUiStore } from '../store/uiStore';

export function useKeyboardShortcuts() {
  const setActiveTab = useUiStore((s) => s.setActiveTab);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        (e.target instanceof HTMLElement && e.target.isContentEditable)
      ) {
        return;
      }

      if ((e.metaKey || e.ctrlKey) && !e.shiftKey) {
        switch (e.key) {
          case '1':
            e.preventDefault();
            setActiveTab('overview');
            break;
          case '2':
            e.preventDefault();
            setActiveTab('explorer');
            break;
          case '3':
            e.preventDefault();
            setActiveTab('architecture');
            break;
          case '4':
            e.preventDefault();
            setActiveTab('functions');
            break;
          case '5':
            e.preventDefault();
            setActiveTab('insights');
            break;
        }
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setActiveTab]);
}