'use client';
import React, { useState, useEffect } from 'react';
import * as XLSX from 'xlsx';

interface Siswa {
  peserta_didik_id: string;
  nis: string;
  nisn: string;
  nm_siswa: string;
  tanggal_lahir: string;
  alamat_siswa: string | null;
  alamat_ortu: string | null;
  alamat_baru?: string | null;
}

export default function SyncAlamatPage() {
  const [students, setStudents] = useState<Siswa[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [updateOrtu, setUpdateOrtu] = useState(true);
  const [agentOnline, setAgentOnline] = useState(false);

    const fetchSiswa = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('http://localhost:4545/siswa');
      const json = await res.json();
      if (json.success) {
        setStudents(json.data);
        setAgentOnline(true);
      }
    } catch {
      setAgentOnline(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('http://localhost:4545/siswa')
      .then((res) => res.json())
      .then((json) => {
        if (active && json.success) {
          setStudents(json.data);
          setAgentOnline(true);
        }
      })
      .catch(() => {
        if (active) setAgentOnline(false);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);


  const cleanId = (val: unknown) => String(val || '').replace(/[^0-9]/g, '').trim();

  const handleExcelUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const data = evt.target?.result;
      const wb = XLSX.read(data, { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rawRows: unknown[][] = XLSX.utils.sheet_to_json(ws, { header: 1 });

      const headerIdx = rawRows.findIndex(
        (row) =>
          Array.isArray(row) &&
          row.includes('Nama') &&
          (row.includes('NISN') || row.includes('NIPD'))
      );

      if (headerIdx === -1) {
        alert('Format file Excel tidak dikenali. Pastikan menggunakan file Daftar_PD.xlsx dari Dapodik.');
        return;
      }

       // Gunakan Array.from agar sel header yang kosong tidak menjadi undefined
      const rawHeaderRow = Array.from(rawRows[headerIdx] || []);
      const headers = rawHeaderRow.map((h) => String(h ?? '').trim().toLowerCase());
      const dataRows = rawRows.slice(headerIdx + 1);

      const excelByNisn = new Map<string, string>();
      const excelByNis = new Map<string, string>();

      dataRows.forEach((row) => {
        if (!Array.isArray(row)) return;
        const getCol = (name: string) => {
          const idx = headers.indexOf(name.toLowerCase());
          return idx !== -1 ? String(row[idx] ?? '').trim() : '';
        };

        const nisn = cleanId(getCol('NISN'));
        const nipd = cleanId(getCol('NIPD'));
        const jalan = getCol('Alamat Jalan');
        const rt = getCol('RT');
        const rw = getCol('RW');
        const dusun = getCol('Dusun');
        const kelurahan = getCol('Kelurahan');
        const kecamatan = getCol('Kecamatan');
        const kodePos = cleanId(getCol('Kode Pos'));

        if (!jalan && !kelurahan) return;

        const parts = [
          jalan,
          rt || rw ? `RT ${rt || '00'}/RW ${rw || '00'}` : '',
          dusun ? `Dusun ${dusun}` : '',
          kelurahan ? `Desa/Kel. ${kelurahan}` : '',
          kecamatan ? `Kec. ${kecamatan}` : '',
          kodePos,
        ].filter(Boolean);

        const fullAddress = parts.join(', ');
        if (nisn) excelByNisn.set(nisn, fullAddress);
        if (nipd) excelByNis.set(nipd, fullAddress);
      });

      const updatedList = students.map((s) => {
        const match =
          excelByNisn.get(cleanId(s.nisn)) ||
          excelByNis.get(cleanId(s.nis)) ||
          null;
        return { ...s, alamat_baru: match };
      });

      setStudents(updatedList);
    };
    reader.readAsArrayBuffer(file);
  };

  const handleSaveAll = async () => {
    const toUpdate = students.filter((s) => s.alamat_baru);
    if (toUpdate.length === 0) return;

    setSyncing(true);
    try {
      const res = await fetch('http://localhost:4545/sync-alamat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ students: toUpdate, updateOrtu }),
      });
      const json = await res.json();
      if (json.success) {
        alert(`Berhasil memperbarui ${json.updated} alamat siswa ke e-Rapor!`);
        fetchSiswa();
      } else {
        alert('Gagal update: ' + json.error);
      }
    } catch {
      alert('Koneksi ke Local Agent terputus.');
    } finally {
      setSyncing(false);
    }
  };

  const siapUpdateCount = students.filter((s) => s.alamat_baru).length;
  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between bg-white p-4 rounded-xl shadow-sm border border-slate-200 gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-800">Portal Operator e-Rapor SD</h1>
            <p className="text-sm text-slate-500">
              Status Koneksi Laptop:{' '}
              {agentOnline ? (
                <span className="text-emerald-600 font-semibold">● Terhubung ke Database Lokal</span>
              ) : (
                <span className="text-rose-600 font-semibold">● Agent Lokal Belum Aktif</span>
              )}
            </p>
          </div>

          <a
            href="http://localhost:8535"
            target="_blank"
            rel="noreferrer"
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition"
          >
            Buka Aplikasi e-Rapor ↗
          </a>
        </div>

        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <label className="block text-sm font-semibold text-slate-700">
              1. Upload File Excel Peserta Didik Dapodik (Daftar_PD.xlsx)
            </label>
            <input
              type="file"
              accept=".xlsx, .xls"
              onChange={handleExcelUpload}
              disabled={!agentOnline}
              className="text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
            />
          </div>

          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={updateOrtu}
                onChange={(e) => setUpdateOrtu(e.target.checked)}
                className="rounded text-indigo-600"
              />
              Isi juga Alamat Orang Tua
            </label>

            <button
              onClick={handleSaveAll}
              disabled={siapUpdateCount === 0 || syncing}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white text-sm font-semibold rounded-lg shadow-sm transition cursor-pointer disabled:cursor-not-allowed"
            >
              {syncing
                ? 'Menyimpan...'
                : `Simpan Semua ke e-Rapor (${siapUpdateCount} Siswa)`}
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200 text-xs uppercase text-slate-600">
                  <th className="p-3">No</th>
                  <th className="p-3">Nama Siswa</th>
                  <th className="p-3">NIS / NISN</th>
                  <th className="p-3">Alamat di e-Rapor Saat Ini</th>
                  <th className="p-3">Pratinjau Alamat Baru (Excel)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-slate-500">
                      Memuat data siswa dari database lokal...
                    </td>
                  </tr>
                ) : students.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-slate-500">
                      {agentOnline
                        ? 'Data siswa belum ditarik di aplikasi e-Rapor.'
                        : 'Pastikan Local Agent (agent.js) sudah berjalan di laptop.'}
                    </td>
                  </tr>
                ) : (
                  students.map((s, idx) => (
                    <tr key={s.peserta_didik_id} className="hover:bg-slate-50">
                      <td className="p-3 text-slate-500">{idx + 1}</td>
                      <td className="p-3 font-medium text-slate-800">{s.nm_siswa}</td>
                      <td className="p-3 text-slate-600">
                        {s.nis} / {s.nisn || '-'}
                      </td>
                      <td className="p-3">
                        {s.alamat_siswa ? (
                          <span className="text-slate-700">{s.alamat_siswa}</span>
                        ) : (
                          <span className="px-2 py-0.5 text-xs bg-rose-100 text-rose-700 rounded-full">
                            Masih Kosong
                          </span>
                        )}
                      </td>
                      <td className="p-3">
                        {s.alamat_baru ? (
                          <span className="text-emerald-700 font-medium bg-emerald-50 px-2 py-1 rounded block">
                            {s.alamat_baru}
                          </span>
                        ) : (
                          <span className="text-slate-400 text-xs">- Belum ada perubahan -</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
