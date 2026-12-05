'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { createClient } from '@supabase/supabase-js';
import { usePathname, useRouter } from 'next/navigation';
import AdminShell from '../../components/AdminShell';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);

  const supabase = useMemo(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) return null;
    return createClient(url, key);
  }, []);

  useEffect(() => {
    if (pathname === '/admin/login' || !supabase) return;

    supabase.auth.getUser().then(({ data }) => {
      const adminEmail = process.env.NEXT_PUBLIC_ADMIN_EMAIL;
      if (!data.user || (adminEmail && data.user.email !== adminEmail)) {
        router.replace('/admin/login');
      } else {
        setAuthorized(true);
      }
    });
  }, [pathname, router, supabase]);

  if (pathname === '/admin/login') return <>{children}</>;

  return (
    <>
      {!authorized && (
        <div className="fixed inset-0 z-50 bg-slate-900 flex items-center justify-center text-xs text-slate-400">
          Memverifikasi akses admin...
        </div>
      )}
      <AdminShell>{children}</AdminShell>
    </>
  );
}
