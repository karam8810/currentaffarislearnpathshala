
'use client';

import { usePathname } from 'next/navigation';
import SiteHeader from '@/components/site-header';
import SiteFooter from '@/components/site-footer';

export default function LayoutWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const isAdminPage =
    pathname === '/admin' || pathname.startsWith('/admin/');

  return (
    <>
      {!isAdminPage && <SiteHeader />}

      <main>{children}</main>

      {!isAdminPage && <SiteFooter />}
    </>
  );
}
