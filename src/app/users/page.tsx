'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { createClient } from '@supabase/supabase-js';
import { useRouter } from 'next/navigation';
import { Server, LogOut, Download, ExternalLink } from 'lucide-react';
import TunnelForm from '../../components/TunnelForm';
import AlamatModalButton from '../../components/AlamatModalButton';

interface MyTunnel {
  id: string;
  school_name: string;
  subdomain: string;
  local_port: number;
}

export default function UserPortalPage() {
  const router = useRouter();
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [myTunnels, setMyTunnels] = useState<MyTunnel[]>([]);
  const [checkingAuth, setCheckingAuth] = useState(true);

  const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'eraporkecamatan.dpdns.org';

  const supabase = useMemo(() => createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  ), []);

  const loadUserTunnels = useCallback(async (uid: string) => {
    const { data } = await supabase
      .from('school_tunnels')
      .select('id, school_name, subdomain, local_port')
      .eq('user_id', uid)
      .order('created_at', { ascending: false });
    if (data) setMyTunnels(data);
  }, [supabase]);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) {
        router.replace('/login');
      } else {
        setUserEmail(data.user.email || '');
        setUserId(data.user.id);
        loadUserTunnels(data.user.id);
        setCheckingAuth(false);
      }
    });
  }, [supabase, router, loadUserTunnels]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.replace('/login');
  };

  if (checkingAuth) return <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">Memeriksa sesi login...</div>;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="bg-white border-b border-slate-200 px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-blue-600 p-2 rounded-lg text-white"><Server className="w-5 h-5" /></div>
            <div>
              <h1 className="font-bold text-base text-slate-900">FORSMA Portal Sekolah</h1>
              <p className="text-xs text-slate-500">{userEmail}</p>
            </div>
          </div>
          <button onClick={handleLogout} className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 px-3 py-2 rounded-lg cursor-pointer">
            <LogOut className="w-4 h-4" /> Keluar
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8 space-y-8">
        <TunnelForm rootDomain={rootDomain} userId={userId} onSuccess={() => userId && loadUserTunnels(userId)} />
        
        {myTunnels.length > 0 && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
            <h2 className="font-semibold text-slate-800">Link e-Rapor Sekolah Anda</h2>
            <div className="divide-y divide-slate-100">
              {myTunnels.map((item) => {
                const url = `https://${item.subdomain}.${rootDomain}`;
                return (
                  <div key={item.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-900 text-sm">{item.school_name} (Port :{item.local_port})</p>
                      <a href={url} target="_blank" rel="noreferrer" className="text-xs text-blue-600 hover:underline inline-flex items-center gap-1">
                        {url} <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                    <a href={`/api/download/${item.id}`} className="inline-flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium px-4 py-2 rounded-lg">
                      <Download className="w-3.5 h-3.5" /> Download install.bat
                    </a>
                    <AlamatModalButton />
                  </div>
                );
              })}
            </div>
          </div>
          
        )}
      </main>
    </div>
  );
}
