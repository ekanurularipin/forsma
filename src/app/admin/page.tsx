'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { createClient } from '@supabase/supabase-js';
import {
  Download, Copy, Check, Trash2,
  ExternalLink, RefreshCw, Search,
} from 'lucide-react';

interface SchoolTunnel {
  id: string;
  npsn: string;
  school_name: string;
  subdomain: string;
  app_type: string;
  local_port: number;
}

export default function AdminControlPage() {
  const [tunnels, setTunnels] = useState<SchoolTunnel[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [statuses, setStatuses] = useState<Record<string, string>>({});

  const rootDomain = process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'eraporkecamatan.dpdns.org';

  const supabase = useMemo(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key || url.includes('xxxx')) return null;
    return createClient(url, key);
  }, []);

  const fetchTunnels = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    const { data, error } = await supabase
      .from('school_tunnels')
      .select('id, npsn, school_name, subdomain, app_type, local_port')
      .order('created_at', { ascending: false });

    if (!error && data) setTunnels(data);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    let active = true;
    async function init() {
      if (!supabase) {
        if (active) setLoading(false);
        return;
      }
      const { data, error } = await supabase
        .from('school_tunnels')
        .select('id, npsn, school_name, subdomain, app_type, local_port')
        .order('created_at', { ascending: false });

      if (active) {
        if (!error && data) setTunnels(data);
        setLoading(false);
      }
    }
    init();
    return () => { active = false; };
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
    if (!confirm(`Hapus permanen tunnel & DNS milik ${name}?`)) return;
    try {
      const res = await fetch(`/api/tunnel/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) fetchTunnels();
      else alert(`Gagal menghapus: ${data.error}`);
    } catch {
      alert('Gagal menghubungi server.');
    }
  };

  const filteredTunnels = tunnels.filter(
    (t) =>
      t.school_name.toLowerCase().includes(search.toLowerCase()) ||
      t.npsn.includes(search) ||
      t.subdomain.includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Kartu Statistik */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs font-medium text-slate-500 uppercase">Total Sekolah Aktif</p>
          <p className="text-3xl font-bold text-slate-900 mt-1">{tunnels.length}</p>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs font-medium text-slate-500 uppercase">Domain Wildcard</p>
          <p className="text-base font-semibold text-blue-600 mt-2 truncate">*.{rootDomain}</p>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-xs font-medium text-slate-500 uppercase">Sisa Kuota Tunnel</p>
          <p className="text-3xl font-bold text-emerald-600 mt-1">{1000 - tunnels.length}</p>
        </div>
      </div>

      {/* Tabel Kontrol Admin */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari nama sekolah / NPSN..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <button
            onClick={fetchTunnels}
            className="inline-flex items-center justify-center gap-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 px-3.5 py-2 rounded-lg cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh Data</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-xs uppercase border-b border-slate-200">
                <th className="py-3.5 px-6">Sekolah & NPSN</th>
                <th className="py-3.5 px-6">Subdomain Permanen</th>
                <th className="py-3.5 px-6">Port</th>
                <th className="py-3.5 px-6">Koneksi Laptop</th>
                <th className="py-3.5 px-6 text-right">Kontrol Admin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {loading ? (
                <tr><td colSpan={5} className="py-8 text-center text-slate-400">Memuat data sekolah...</td></tr>
              ) : filteredTunnels.length === 0 ? (
                <tr><td colSpan={5} className="py-8 text-center text-slate-400">Tidak ada data ditemukan.</td></tr>
              ) : (
                filteredTunnels.map((item) => {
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
                          {status === 'healthy' ? 'Online' : status === 'checking' ? 'Mengecek...' : status ? 'Offline' : 'Cek Status'}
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
    </div>
  );
}
