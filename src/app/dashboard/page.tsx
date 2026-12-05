'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { createClient } from '@supabase/supabase-js';
import {
  Server, Download, Copy, Check, Trash2,
  ExternalLink, RefreshCw, ShieldCheck,
} from 'lucide-react';
import TunnelForm from '../../components/TunnelForm';

interface SchoolTunnel {
  id: string;
  npsn: string;
  school_name: string;
  subdomain: string;
  local_port: number;
}

export default function AdminDashboard() {
  const [tunnels, setTunnels] = useState<SchoolTunnel[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [statuses, setStatuses] = useState<Record<string, string>>({});
  const [envError, setEnvError] = useState<string | null>(null);

  const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'eraporkecamatan.dpdns.org';

  // Inisialisasi aman di dalam komponen
  const supabase = useMemo(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key || url.includes('xxxx')) {
      return null;
    }
    return createClient(url, key);
  }, []);

  const fetchTunnels = useCallback(async () => {
    if (!supabase) {
      setEnvError('Kunci Supabase di .env.local belum diisi atau server belum di-restart.');
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error } = await supabase
      .from('school_tunnels')
      .select('id, npsn, school_name, subdomain, local_port')
      .order('created_at', { ascending: false });

    if (!error && data) setTunnels(data);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    let isMounted = true;

    async function loadInitialData() {
      if (!supabase) {
        if (isMounted) {
          setEnvError('Kunci Supabase di .env.local belum diisi atau server belum di-restart.');
          setLoading(false);
        }
        return;
      }

      const { data, error } = await supabase
        .from('school_tunnels')
        .select('id, npsn, school_name, subdomain, local_port')
        .order('created_at', { ascending: false });

      if (isMounted) {
        if (!error && data) setTunnels(data);
        setLoading(false);
      }
    }

    loadInitialData();
    return () => {
      isMounted = false;
    };
  }, [supabase]);


  const handleCopyUrl = (id: string, sub: string) => {
    navigator.clipboard.writeText(`https://${sub}.${rootDomain}`);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const checkLiveStatus = async (id: string) => {
    setStatuses((prev) => ({ ...prev, [id]: 'checking' }));
    try {
      const res = await fetch(`/api/tunnel/${id}/status`);
      const data = await res.json();
      setStatuses((prev) => ({ ...prev, [id]: data.status || 'inactive' }));
    } catch {
      setStatuses((prev) => ({ ...prev, [id]: 'error' }));
    }
  };

  const handleDeleteTunnel = async (id: string, name: string) => {
    if (!confirm(`Yakin ingin menghapus akses online untuk ${name}?`)) return;
    try {
      const res = await fetch(`/api/tunnel/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) fetchTunnels();
      else alert(`Gagal menghapus: ${data.error}`);
    } catch {
      alert('Gagal menghubungi server.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <nav className="bg-white border-b border-slate-200 px-6 py-4 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-blue-600 p-2 rounded-lg text-white">
              <Server className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-bold text-lg text-slate-900">FORSMA Gateway e-Rapor</h1>
              <p className="text-xs text-slate-500">Cloudflare Tunnel & DNS Manager</p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs font-medium bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-full border border-emerald-200">
            <ShieldCheck className="w-4 h-4" />
            <span>SSL HTTPS Aktif</span>
          </div>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-6 py-8 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
            <p className="text-sm text-slate-500">Total Sekolah Terdaftar</p>
            <p className="text-3xl font-bold text-slate-900 mt-1">{tunnels.length}</p>
          </div>
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
            <p className="text-sm text-slate-500">Domain Utama Gateway</p>
            <p className="text-lg font-semibold text-blue-600 mt-2 truncate">*.{rootDomain}</p>
          </div>
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
            <p className="text-sm text-slate-500">Kuota Tunnel Gratis</p>
            <p className="text-3xl font-bold text-emerald-600 mt-1">{1000 - tunnels.length}</p>
          </div>
        </div>

        <TunnelForm rootDomain={rootDomain} onSuccess={fetchTunnels} />

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-semibold text-slate-800">Daftar Gateway Sekolah Aktif</h2>
            <button onClick={fetchTunnels} className="text-xs text-slate-500 hover:text-blue-600 flex items-center gap-1 cursor-pointer">
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-xs uppercase border-b border-slate-200">
                  <th className="py-3.5 px-6">Sekolah & NPSN</th>
                  <th className="py-3.5 px-6">Link Akses Guru</th>
                  <th className="py-3.5 px-6">Port</th>
                  <th className="py-3.5 px-6">Status</th>
                  <th className="py-3.5 px-6 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {loading ? (
                  <tr><td colSpan={5} className="py-8 text-center text-slate-400">Memuat data...</td></tr>
                ) : tunnels.length === 0 ? (
                  <tr><td colSpan={5} className="py-8 text-center text-slate-400">Belum ada sekolah terdaftar.</td></tr>
                ) : (
                  tunnels.map((item) => {
                    const fullUrl = `https://${item.subdomain}.${rootDomain}`;
                    const status = statuses[item.id];
                    return (
                      <tr key={item.id} className="hover:bg-slate-50">
                        <td className="py-4 px-6">
                          <div className="font-semibold text-slate-900">{item.school_name}</div>
                          <div className="text-xs text-slate-500">NPSN: {item.npsn}</div>
                        </td>
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-2">
                            <a href={fullUrl} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline font-medium flex items-center gap-1">
                              {fullUrl} <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                            <button onClick={() => handleCopyUrl(item.id, item.subdomain)} className="p-1.5 text-slate-400 hover:text-slate-700 rounded cursor-pointer">
                              {copiedId === item.id ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                            </button>
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded text-xs font-mono">:{item.local_port}</span>
                        </td>
                        <td className="py-4 px-6">
                          <button onClick={() => checkLiveStatus(item.id)} className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full border border-slate-200 hover:bg-slate-100 cursor-pointer">
                            <span className={`w-2 h-2 rounded-full ${status === 'healthy' ? 'bg-emerald-500' : status === 'checking' ? 'bg-amber-400 animate-ping' : status ? 'bg-rose-500' : 'bg-slate-400'}`} />
                            {status === 'healthy' ? 'Online' : status === 'checking' ? 'Cek...' : status ? 'Offline' : 'Cek Status'}
                          </button>
                        </td>
                        <td className="py-4 px-6 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <a href={`/api/download/${item.id}`} className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium px-3 py-2 rounded-lg">
                              <Download className="w-3.5 h-3.5" /> install.bat
                            </a>
                            <button onClick={() => handleDeleteTunnel(item.id, item.school_name)} className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
