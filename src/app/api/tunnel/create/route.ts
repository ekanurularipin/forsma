import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { userId, npsn, schoolName, subdomain, appType, localPort } = body;
    const cleanSub = subdomain.toLowerCase().replace(/[^a-z0-9-]/g, '');

    if (!npsn || !schoolName || !cleanSub) {
      throw new Error('NPSN, Nama Sekolah, dan Subdomain wajib diisi.');
    }

    const { data, error } = await supabaseAdmin
      .from('school_tunnels')
      .insert({
        user_id: userId || null,
        npsn,
        school_name: schoolName,
        subdomain: cleanSub,
        app_type: appType,
        local_port: localPort,
        cf_tunnel_id: 'forsma-' + cleanSub,
        cf_tunnel_token: 'cli-no-card',
        cf_dns_record_id: 'auto-dns',
      })
      .select()
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error('Nama subdomain sudah dipakai sekolah lain, silakan pilih nama lain.');
      }
      throw new Error(error.message);
    }

    return NextResponse.json({ success: true, data });
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : 'Terjadi kesalahan pada server';
    return NextResponse.json({ success: false, error: errorMessage }, { status: 500 });
  }
}
