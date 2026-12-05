import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    await supabaseAdmin.from('school_tunnels').delete().eq('id', id);
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : 'Gagal menghapus data';
    return NextResponse.json({ success: false, error: errorMessage }, { status: 500 });
  }
}
