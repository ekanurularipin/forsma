'use client';

import React, { useState } from 'react';
import { Plus, RefreshCw, Globe } from 'lucide-react';

const APP_PRESETS = [
  { id: 'erapor_sd_kemendikdasmen', name: 'e-Rapor SD (Kemendikdasmen)', port: 8535 },
  { id: 'erapor_sp', name: 'e-Rapor SP (Versi Lawas/SP)', port: 8055 },
  { id: 'erapor_smp_sma', name: 'e-Rapor SMP / SMA / SMK', port: 8154 },
  { id: 'dapodik', name: 'Dapodik Lokal Sekolah', port: 5774 },
];

interface TunnelFormProps {
  rootDomain: string;
  userId?: string | null;
  onSuccess: () => void;
}

export default function TunnelForm({ rootDomain, userId, onSuccess }: TunnelFormProps) {
  const [submitting, setSubmitting] = useState(false);
  const [npsn, setNpsn] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [subdomain, setSubdomain] = useState('');
  const [selectedPreset, setSelectedPreset] = useState(APP_PRESETS[0].id);
  const [customPort, setCustomPort] = useState<number>(8535);

  const handlePresetChange = (presetId: string) => {
    setSelectedPreset(presetId);
    const found = APP_PRESETS.find((p) => p.id === presetId);
    if (found) setCustomPort(found.port);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!npsn || !schoolName || !subdomain) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/tunnel/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify({
          userId: userId || null,
          npsn,
          schoolName,
          subdomain,
          appType: selectedPreset,
          localPort: Number(customPort),
        }),
      });

      const result = await res.json();
      if (!result.success) {
        alert(`Gagal membuat link: ${result.error}`);
      } else {
        setNpsn('');
        setSchoolName('');
        setSubdomain('');
        onSuccess();
      }
    } catch {
      alert('Terjadi kesalahan jaringan saat menghubungi server.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="bg-slate-900 text-white px-6 py-4 flex items-center gap-2">
        <Plus className="w-5 h-5 text-blue-400" />
        <h2 className="font-semibold">Daftarkan Sekolah & Buat Link Permanen</h2>
      </div>

      <form onSubmit={handleSubmit} className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">NPSN Sekolah</label>
          <input
            type="text"
            required
            maxLength={8}
            placeholder="Contoh: 20210xxx"
            value={npsn}
            onChange={(e) => setNpsn(e.target.value.replace(/\D/g, ''))}
            className="w-full px-3.5 py-2 border border-slate-300 rounded-lg outline-none text-sm focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Nama Sekolah</label>
          <input
            type="text"
            required
            placeholder="Contoh: SDN 3 Karangsembung"
            value={schoolName}
            onChange={(e) => setSchoolName(e.target.value)}
            className="w-full px-3.5 py-2 border border-slate-300 rounded-lg outline-none text-sm focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Subdomain Permanen</label>
          <div className="flex items-center border border-slate-300 rounded-lg overflow-hidden focus-within:ring-2 focus-within:ring-blue-500">
            <input
              type="text"
              required
              placeholder="sdn3karangsembung"
              value={subdomain}
              onChange={(e) => setSubdomain(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
              className="w-full px-3 py-2 outline-none text-sm"
            />
            <span className="bg-slate-100 text-slate-500 px-3 py-2 text-xs border-l border-slate-300 whitespace-nowrap">
              .{rootDomain}
            </span>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Jenis Aplikasi</label>
          <select
            value={selectedPreset}
            onChange={(e) => handlePresetChange(e.target.value)}
            className="w-full px-3.5 py-2 border border-slate-300 rounded-lg outline-none text-sm bg-white focus:ring-2 focus:ring-blue-500"
          >
            {APP_PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Port Localhost Sekolah</label>
          <input
            type="number"
            required
            value={customPort}
            onChange={(e) => setCustomPort(Number(e.target.value))}
            className="w-full px-3.5 py-2 border border-slate-300 rounded-lg outline-none text-sm focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex items-end">
          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-medium py-2.5 px-4 rounded-lg transition flex items-center justify-center gap-2 text-sm cursor-pointer"
          >
            {submitting ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Membuat Tunnel...</span>
              </>
            ) : (
              <>
                <Globe className="w-4 h-4" />
                <span>Generate Link & Installer</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
