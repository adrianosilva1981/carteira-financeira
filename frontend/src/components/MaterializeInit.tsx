'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

// Reposiciona os labels dos inputs do Materialize de acordo com o valor atual.
// Útil após limpar campos programaticamente (inputs controlados pelo React).
export function refreshMaterializeFields() {
  import('materialize-css').then((mod) => {
    const M = (mod as any).default ?? mod;
    if (typeof M.updateTextFields === 'function') {
      M.updateTextFields();
    }
  });
}

export default function MaterializeInit() {
  const pathname = usePathname();

  useEffect(() => {
    let cancelled = false;

    // Materialize acessa window/document, então só pode ser carregado no cliente.
    import('materialize-css').then((mod) => {
      if (cancelled) return;
      const M = (mod as any).default ?? mod;
      // Inicializa todos os componentes (waves, sidenav, etc.).
      M.AutoInit();
      // Reposiciona os labels dos inputs que já possuem valor (inputs controlados).
      if (typeof M.updateTextFields === 'function') {
        M.updateTextFields();
      }
    });

    return () => {
      cancelled = true;
    };
  }, [pathname]);

  return null;
}
