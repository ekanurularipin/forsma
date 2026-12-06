'use client';
import React, { useState, useEffect, useMemo } from 'react';
import * as XLSX from 'xlsx';

interface Siswa {
  peserta_didik_id: string;
  nis: string;
  nisn: string;
  nm_siswa: string;
  alamat_siswa: string | null;
  alamat_ortu: string | null;
  alamat_baru?: string | null;
}

export default function AlamatModalButton() {
  const [isOpen, setIsOpen] = useState(false);
  const [students, setStudents] = useState<Siswa[]>([]);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [updateOrtu, setUpdateOrtu] = useState(true);
  const [agentOnline, setAgentOnline] = useState(false);
  const [search, setSearch] = useState('');
  const [filterKosong, setFilterKosong] = useState(false);

  const fetchSiswa = () => {
    setLoading(true);
    fetch('http://localhost:4545/siswa')
      .then((res) => res.json())
      .then((json) => {
        if (json.success) {
          setStudents(json.data);
          setAgentOnline(true);
        }
      })
      .catch(() => setAgentOnline(false))
      .finally(() => setLoading(false));
  };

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
      });
    return () => {
      active = false;
    };
  }, []);

  const cleanId = (val: unknown) => String(val ?? '').replace(/[^0-9]/g, '').trim();

  const handleExcelUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const wb = XLSX.read(evt.target?.result, { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rawRows: unknown[][] = XLSX.utils.sheet_to_json(ws, { header: 1 });

      const headerIdx = rawRows.findIndex(
        (row) =>
          Array.isArray(row) &&
          row.includes('Nama') &&
          (row.includes('NISN') || row.includes('NIPD'))
      );

      if (headerIdx === -1) {
        alert('Format Excel tidak dikenali. Gunakan file Daftar_PD.xlsx dari Dapodik.');
        return;
      }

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
        const dusun = getCol('Dusun').replace(/^dusun\s+/i, '').trim();
        const rt = cleanId(getCol('RT'));
        const rw = cleanId(getCol('RW'));
        const kelurahan = getCol('Kelurahan');
        const kecamatan = getCol('Kecamatan');
        const kabupaten = getCol('Kabupaten') || getCol('Kabupaten/Kota') || getCol('Kota');
        const kodePos = cleanId(getCol('Kode Pos'));

        if (!jalan && !dusun && !kelurahan) return;

        // 1. Format RT/RW menjadi 2 digit (misal: RT 01/RW 02)
        const cleanRtRw =
          rt || rw
            ? `RT ${(rt || '0').padStart(2, '0')}/RW ${(rw || '0').padStart(2, '0')}`
            : '';

        // 2. Bersihkan awalan ganda pada Kelurahan/Desa
        const strippedKel = kelurahan
          .replace(/^(desa\/kel\.?|desa|kelurahan|kel\.?)\s*/i, '')
          .trim();
        const cleanKel = strippedKel ? `Kel. ${strippedKel}` : '';

        // 3. Bersihkan awalan ganda pada Kecamatan (Anti "Kec. Kec.")
        const strippedKec = kecamatan
          .replace(/^(kecamatan|kec\.?)\s*/i, '')
          .trim();
        const cleanKec = strippedKec ? `Kec. ${strippedKec}` : '';

        // 4. Tentukan Kabupaten/Kota (dari Excel jika ada, atau otomatis dari Kecamatan)
        const cleanKab = kabupaten
          ? kabupaten
          : /singaparna|sukarame|leuwisari|sariwangi|padakembang|cisayong|rajapolah|ciawi|manonjaya|cineam/i.test(strippedKec)
          ? 'Kab. Tasikmalaya'
          : strippedKec
          ? 'Kota Tasikmalaya'
          : '';

        // 5. Susun urutan lengkap: Jalan -> Dusun -> RT/RW -> Kel. -> Kec. -> Kota/Kab -> Kode Pos
        const fullAddress = [
          jalan,
          dusun,
          cleanRtRw,
          cleanKel,
          cleanKec,
          cleanKab,
          kodePos,
        ]
          .filter(Boolean)
          .join(', ');


        if (nisn) excelByNisn.set(nisn, fullAddress);
        if (nipd) excelByNis.set(nipd, fullAddress);
      });

      setStudents((prev) =>
        prev.map((s) => ({
          ...s,
          alamat_baru:
            excelByNisn.get(cleanId(s.nisn)) ||
            excelByNis.get(cleanId(s.nis)) ||
            null,
        }))
      );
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

  const stats = useMemo(() => {
    const kosong = students.filter((s) => !s.alamat_siswa).length;
    const siap = students.filter((s) => s.alamat_baru).length;
    return { total: students.length, kosong, siap };
  }, [students]);

  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      const matchQuery =
        s.nm_siswa.toLowerCase().includes(search.toLowerCase()) ||
        (s.nisn && s.nisn.includes(search)) ||
        (s.nis && s.nis.includes(search));
      const matchEmpty = filterKosong ? !s.alamat_siswa : true;
      return matchQuery && matchEmpty;
    });
  }, [students, search, filterKosong]);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setIsOpen(true);
          fetchSiswa();
        }}
        className="inline-flex items-center gap-2 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-sm transition cursor-pointer"
      >
        <span>Update Alamat Siswa</span>
        {agentOnline && stats.kosong > 0 && (
          <span className="px-1.5 py-0.5 text-[10px] bg-rose-500 text-white rounded-full">
            {stats.kosong} Kosong
          </span>
        )}
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-4xl rounded-xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[88vh]">
            <div className="bg-slate-900 px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <h3 className="text-sm font-semibold text-white">
                  Update Massal Alamat Siswa (Dapodik → e-Rapor)
                </h3>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] bg-slate-800 text-slate-200 border border-slate-700">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      agentOnline ? 'bg-emerald-400' : 'bg-rose-500'
                    }`}
                  />
                  {agentOnline ? 'DB Lokal Aktif' : 'Agent Offline'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-white text-lg font-bold px-2 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-4 bg-slate-50 border-b border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs">
                  <span className="px-2.5 py-1 bg-white border border-slate-200 rounded-md font-medium text-slate-700">
                    Total: <b>{stats.total}</b>
                  </span>
                  <span className="px-2.5 py-1 bg-rose-50 border border-rose-200 rounded-md font-medium text-rose-700">
                    Kosong: <b>{stats.kosong}</b>
                  </span>
                  <span className="px-2.5 py-1 bg-emerald-50 border border-emerald-200 rounded-md font-medium text-emerald-700">
                    Siap Update: <b>{stats.siap}</b>
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <label className="cursor-pointer px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-lg text-xs font-semibold transition">
                    <span>Pilih File Excel Dapodik</span>
                    <input
                      type="file"
                      accept=".xlsx, .xls"
                      onChange={handleExcelUpload}
                      disabled={!agentOnline}
                      className="hidden"
                    />
                  </label>

                  <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={updateOrtu}
                      onChange={(e) => setUpdateOrtu(e.target.checked)}
                      className="rounded text-blue-600"
                    />
                    Samakan Alamat Ortu
                  </label>

                  <button
                    type="button"
                    onClick={handleSaveAll}
                    disabled={stats.siap === 0 || syncing}
                    className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white text-xs font-semibold rounded-lg transition cursor-pointer disabled:cursor-not-allowed"
                  >
                    {syncing ? 'Menyimpan...' : `Simpan (${stats.siap})`}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <input
                  type="text"
                  placeholder="Cari nama atau NISN..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full sm:w-60 px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
                />
                <button
                  type="button"
                  onClick={() => setFilterKosong(!filterKosong)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                    filterKosong
                      ? 'bg-rose-50 border-rose-300 text-rose-700'
                      : 'bg-white border-slate-300 text-slate-600'
                  }`}
                >
                  {filterKosong ? '✓ Hanya Alamat Kosong' : 'Filter: Alamat Kosong'}
                </button>
              </div>
            </div>

            <div className="overflow-y-auto flex-1">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-slate-100 border-b border-slate-200 text-[11px] uppercase text-slate-600">
                  <tr>
                    <th className="py-2 px-4 w-10">No</th>
                    <th className="py-2 px-4">Nama Siswa</th>
                    <th className="py-2 px-4">NIS / NISN</th>
                    <th className="py-2 px-4">Alamat e-Rapor</th>
                    <th className="py-2 px-4">Pratinjau Excel</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-slate-400">
                        Memuat data siswa...
                      </td>
                    </tr>
                  ) : filteredStudents.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-slate-400">
                        {agentOnline
                          ? 'Tidak ada data siswa yang cocok.'
                          : 'Pastikan install.bat sudah dijalankan di laptop ini.'}
                      </td>
                    </tr>
                  ) : (
                    filteredStudents.map((s, idx) => (
                      <tr key={s.peserta_didik_id} className="hover:bg-slate-50">
                        <td className="py-2 px-4 text-slate-400">{idx + 1}</td>
                        <td className="py-2 px-4 font-medium text-slate-800">{s.nm_siswa}</td>
                        <td className="py-2 px-4 text-slate-500">
                          {s.nis} / {s.nisn || '-'}
                        </td>
                        <td className="py-2 px-4 max-w-50">
                          {s.alamat_siswa ? (
                            <span className="text-slate-600 line-clamp-1" title={s.alamat_siswa}>
                              {s.alamat_siswa}
                            </span>
                          ) : (
                            <span className="px-1.5 py-0.5 text-[10px] bg-rose-50 text-rose-600 border border-rose-200 rounded">
                              Kosong
                            </span>
                          )}
                        </td>
                        <td className="py-2 px-4 max-w-55">
                          {s.alamat_baru ? (
                            <span
                              className="text-emerald-700 font-medium bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded block line-clamp-1"
                              title={s.alamat_baru}
                            >
                              {s.alamat_baru}
                            </span>
                          ) : (
                            <span className="text-slate-300">-</span>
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
      )}
    </>
  );
}
