'use client';

import Link from 'next/link';
import { usePageTransition } from './PageTransitionContext';

export function PageBreadcrumb({ current, work = false }: { current: string; work?: boolean }) {
  const { navigate } = usePageTransition();
  const parent = work ? 'Selected Work' : 'Home';

  return (
    <nav className="page-breadcrumb" aria-label="Breadcrumb">
      <Link
        href={work ? '/#work-list' : '/'}
        onNavigate={(event) => {
          event.preventDefault();
          navigate('/', parent, work ? 'work-list' : undefined);
        }}
        data-cursor
      >
        {parent}
      </Link>
      <span aria-hidden="true">/</span>
      <span aria-current="page">{current}</span>
    </nav>
  );
}
