import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { data: tunnel } = await supabaseAdmin
      .from('school_tunnels')
      .select('subdomain')
      .eq('id', id)
      .single();

    if (!tunnel) return NextResponse.json({ status: 'inactive' }, { status: 404 });

    const rootDomain = (process.env.ROOT_DOMAIN || 'forsma.dpdns.org').trim();
    const res = await fetch(`https://${tunnel.subdomain}.${rootDomain}`, {
      method: 'HEAD',
      cache: 'no-store',
    });

    // Jika HTTP status bukan 502/530 (Cloudflare tunnel offline), berarti laptop sekolah menyala
    const isOnline = res.status !== 502 && res.status !== 530 && res.status !== 404;
    return NextResponse.json({ status: isOnline ? 'healthy' : 'inactive' });
  } catch {
    return NextResponse.json({ status: 'inactive' });
  }
}
