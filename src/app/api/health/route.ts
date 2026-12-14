import { NextResponse } from 'next/server';
import { db, storageConfigured } from '@/lib/db';

export async function GET() {
  try {
    if(!storageConfigured)return NextResponse.json({ok:true,status:"public-only"});
    await db.$queryRaw`SELECT 1`;
    return NextResponse.json({ ok: true, status: 'healthy' });
  } catch {
    return NextResponse.json({ ok: false, status: 'unhealthy' }, { status: 500 });
  }
}
