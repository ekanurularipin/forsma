'use client';

import React, { useState, useMemo } from 'react';
import { createClient } from '@supabase/supabase-js';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Server, LogIn, UserPlus, Shield } from 'lucide-react';

export default function UserLoginPage() {
  const router = useRouter();
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const supabase = useMemo(() => createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  ), []);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { error } = isRegister
        ? await supabase.auth.signUp({ email, password })
        : await supabase.auth.signInWithPassword({ email, password });

      if (error) {
        alert(error.message);
      } else {
        router.push('/users');
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4 text-slate-800">
      <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-sm p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 bg-blue-600 text-white rounded-xl flex items-center justify-center mx-auto">
            <Server className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">
            {isRegister ? 'Daftar Akun Operator' : 'Login Operator Sekolah'}
          </h1>
          <p className="text-xs text-slate-500">
            Masuk untuk membuat subdomain permanen & unduh installer e-Rapor
          </p>
        </div>

        <form onSubmit={handleAuth} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Email Sekolah / Operator</label>
            <input
              type="email"
              required
              placeholder="operator@sdn.sch.id"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Password</label>
            <input
              type="password"
              required
              minLength={6}
              placeholder="Minimal 6 karakter"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 rounded-lg text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            {isRegister ? <UserPlus className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
            <span>{loading ? 'Memproses...' : isRegister ? 'Buat Akun Sekarang' : 'Masuk ke Portal'}</span>
          </button>
        </form>

        <div className="text-center text-xs text-slate-600">
          {isRegister ? 'Sudah punya akun?' : 'Belum punya akun sekolah?'}{' '}
          <button
            type="button"
            onClick={() => setIsRegister(!isRegister)}
            className="text-blue-600 font-semibold hover:underline cursor-pointer"
          >
            {isRegister ? 'Login di sini' : 'Daftar gratis'}
          </button>
        </div>

        <div className="pt-4 border-t border-slate-100 text-center">
          <Link href="/admin/login" className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-600">
            <Shield className="w-3.5 h-3.5" /> Login Khusus Admin Kecamatan
          </Link>
        </div>
      </div>
    </div>
  );
}
