import { useCallback, useState } from 'react';

/**
 * Gestiona pestañas con direccion de transicion fluida (izquierda/derecha).
 */
export function useDirectionalTab(tabs, initialTab) {
  const [tab, setTabState] = useState(initialTab);
  const [dir, setDir] = useState('next');

  const selectTab = useCallback(
    (nextTab) => {
      setTabState((prev) => {
        if (prev === nextTab) return prev;
        const prevIdx = tabs.findIndex((t) => t.id === prev);
        const nextIdx = tabs.findIndex((t) => t.id === nextTab);
        setDir(nextIdx >= 0 && prevIdx >= 0 && nextIdx < prevIdx ? 'prev' : 'next');
        return nextTab;
      });
    },
    [tabs]
  );

  return {
    tab,
    selectTab,
    tabMotionClass: dir === 'prev' ? 'animate-tab-prev' : 'animate-tab-next'
  };
}
