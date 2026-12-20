import { useEffect } from 'react';

export function useTitle(title: string) {
  useEffect(() => {
    document.title = `${title} · Matrix Decomposition Lab`;
  }, [title]);
}
