import { NextResponse } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { createServerSupabaseClient } from '../../../src/lib/supabase/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const allowedTypes: EmailOtpType[] = ['recovery'];

export async function GET(request: Request) {
  const url = new URL(request.url);
  const tokenHash = url.searchParams.get('token_hash');
  const type = url.searchParams.get('type') as EmailOtpType | null;
  const next = url.searchParams.get('next') || '/set-password';

  // Recovery links must only complete the password-recovery flow.
  if (!tokenHash || !type || !allowedTypes.includes(type)) {
    return NextResponse.redirect(new URL('/staff/login?recovery=invalid', url.origin));
  }

  const safeNext = next === '/set-password' ? next : '/set-password';
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.redirect(new URL('/staff/login?recovery=unavailable', url.origin));
  }

  const { error } = await supabase.auth.verifyOtp({
    token_hash: tokenHash,
    type,
  });

  if (error) {
    return NextResponse.redirect(new URL('/staff/login?recovery=expired', url.origin));
  }

  return NextResponse.redirect(new URL(safeNext, url.origin));
}
