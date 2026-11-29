import 'server-only';
import { NextRequest, NextResponse } from 'next/server';
import './api-implementation';
import { routes, type ApiAuthContext, type CompatRequest, type CompatResponse } from './api-registry';

async function authenticate(request: NextRequest): Promise<ApiAuthContext | null> {
  const authorization = request.headers.get('authorization');
  if (!authorization?.startsWith('Bearer ')) return null;
  const token = authorization.slice(7).trim();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY;
  if (!token || !url || !key) return null;
  const { createClient } = await import('@supabase/supabase-js');
  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data: userData, error: userError } = await supabase.auth.getUser(token);
  if (userError || !userData.user) return null;
  const { data: profile, error } = await supabase.from('profiles')
    .select('id,role,school_id,school_name,phone,guardian_phone,is_active')
    .eq('id', userData.user.id).maybeSingle();
  if (error || !profile || profile.is_active === false || !profile.role) return null;
  return {
    userId: userData.user.id, role: String(profile.role),
    schoolId: profile.school_id ? String(profile.school_id) : null,
    schoolName: profile.school_name ? String(profile.school_name) : null,
    phone: profile.phone ? String(profile.phone) : null,
    guardianPhone: profile.guardian_phone ? String(profile.guardian_phone) : null,
  };
}

function matchRoute(pattern: string, pathname: string): Record<string, string> | null {
  const expected = pattern.split('/').filter(Boolean);
  const actual = pathname.split('/').filter(Boolean);
  if (expected.length !== actual.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < expected.length; i++) {
    if (expected[i].startsWith(':')) params[expected[i].slice(1)] = decodeURIComponent(actual[i]);
    else if (expected[i] !== actual[i]) return null;
  }
  return params;
}

export async function handleApiRequest(request: NextRequest, pathname: string) {
  const route = routes.find((candidate) => candidate.method === request.method && matchRoute(candidate.path, pathname));
  if (!route) return NextResponse.json({ error: 'Not found.' }, { status: 404, headers: { 'Cache-Control': 'no-store' } });
  const params = matchRoute(route.path, pathname) || {};
  const auth = route.roles.length ? await authenticate(request) : null;
  if (route.roles.length && !auth) return NextResponse.json({ error: 'Authentication required.' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
  if (auth && route.roles.length && !route.roles.includes(auth.role)) {
    return NextResponse.json({ error: 'Your account is not authorized for this operation.' }, { status: 403, headers: { 'Cache-Control': 'no-store' } });
  }
  let body: any = {};
  if (!['GET', 'HEAD'].includes(request.method)) {
    const rawBody = await request.text();
    if (new TextEncoder().encode(rawBody).byteLength > 10 * 1024 * 1024) {
      return NextResponse.json({ error: 'Request body exceeds the 10 MB limit.' }, { status: 413, headers: { 'Cache-Control': 'no-store' } });
    }
    if (rawBody.trim()) {
      try { body = JSON.parse(rawBody); }
      catch { return NextResponse.json({ error: 'Request body must contain valid JSON.' }, { status: 400, headers: { 'Cache-Control': 'no-store' } }); }
    }
  }
  const query: Record<string, string> = {};
  request.nextUrl.searchParams.forEach((value, key) => { query[key] = value; });
  const req: CompatRequest = {
    headers: { authorization: request.headers.get('authorization') || undefined },
    query, params, body, authContext: auth || undefined,
  };
  const res: CompatResponse = {
    statusCode: 200, headers: {}, payload: null,
    status(code) { this.statusCode = code; return this; },
    json(value) { this.payload = value; return this; },
    setHeader(name, value) { this.headers[name] = value; },
  };
  try {
    await route.handler(req, res);
    return NextResponse.json(res.payload ?? {}, { status: res.statusCode, headers: { ...res.headers, 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error(`[api:${route.method} ${route.path}]`, error);
    return NextResponse.json({ error: 'The request could not be completed.' }, { status: 500, headers: { 'Cache-Control': 'no-store' } });
  }
}
