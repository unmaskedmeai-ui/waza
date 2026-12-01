import 'server-only';
import { createClient } from '@supabase/supabase-js';

const attempts = new Map<string, { count: number; startedAt: number }>();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;

function json(status: number, body: Record<string, unknown>) {
  return Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store, max-age=0' },
  });
}

function normalizePhone(value: unknown): string {
  if (typeof value !== 'string') return '';
  let digits = value.replace(/\\D/g, '');
  if (digits.startsWith('254')) digits = digits.slice(3);
  else if (digits.startsWith('0')) digits = digits.slice(1);
  return digits.length >= 9 ? digits.slice(-9) : digits;
}

function normalizeName(value: unknown): string {
  return typeof value === 'string'
    ? value.trim().toLocaleLowerCase().normalize('NFKC').replace(/\\s+/g, ' ')
    : '';
}

export async function POST(req: Request) {
  if (req.method !== 'POST') return json(405, { success: false, error: 'Method not allowed.' });

  const origin = req.headers.get('origin');
  if (origin) {
    try {
      if (new URL(origin).origin !== new URL(req.url).origin) {
        return json(403, { success: false, error: 'This request is not allowed.' });
      }
    } catch {
      return json(403, { success: false, error: 'This request is not allowed.' });
    }
  }

  const ip = (req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown').split(',')[0].trim();
  const now = Date.now();
  const previous = attempts.get(ip);
  if (previous && now - previous.startedAt < WINDOW_MS && previous.count >= MAX_ATTEMPTS) {
    return json(429, { success: false, error: 'Too many recovery attempts. Wait 15 minutes before trying again.' });
  }
  if (!previous || now - previous.startedAt >= WINDOW_MS) attempts.set(ip, { count: 1, startedAt: now });
  else attempts.set(ip, { ...previous, count: previous.count + 1 });

  try {
    const body = await req.json();
    const guardianPhone = normalizePhone(body.guardianPhone);
    const firstName = normalizeName(body.firstName);
    const grade = Number(body.grade);
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
    const confirmPassword = typeof body.confirmPassword === 'string' ? body.confirmPassword : '';

    if (!/^\\d{9}$/.test(guardianPhone) || !firstName || firstName.length > 80 || ![7, 8, 9].includes(grade)) {
      return json(400, { success: false, error: 'Check the parent phone number, learner first name, and grade.' });
    }
    if (newPassword.length < 4 || newPassword.length > 128) {
      return json(400, { success: false, error: 'Your password must contain 4 to 128 characters.' });
    }
    if (newPassword !== confirmPassword) {
      return json(400, { success: false, error: 'The new password and confirmation do not match.' });
    }

    const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!supabaseUrl || !serviceRoleKey) {
      return json(503, { success: false, error: 'The learner password recovery service is not configured.' });
    }

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: profiles, error: profileError } = await admin
      .from('profiles')
      .select('id, first_name, full_name, guardian_phone, grade, role, is_active')
      .eq('role', 'learner')
      .eq('grade', grade)
      .eq('is_active', true)
      .limit(1000);

    if (profileError) {
      console.error('Learner recovery profile lookup failed:', profileError.message);
      return json(503, { success: false, error: 'We could not verify the learner details. Please try again later.' });
    }

    const matches = (profiles || []).filter((profile: any) => {
      const storedFirstName = normalizeName(profile.first_name || (profile.full_name || '').split(/\\s+/)[0]);
      return storedFirstName === firstName && normalizePhone(profile.guardian_phone) === guardianPhone;
    });

    if (matches.length !== 1) {
      return json(400, { success: false, error: 'The details did not match one active learner account. Check the information or contact WazaSchool support.' });
    }

    const learner = matches[0];
    const { error: updateError } = await admin.auth.admin.updateUserById(learner.id, { password: newPassword });
    if (updateError) {
      console.error('Learner password update failed:', updateError.message);
      return json(400, { success: false, error: 'We could not save the new password. Please try again.' });
    }

    const { error: profileUpdateError } = await admin
      .from('profiles')
      .update({ must_change_password: false, updated_at: new Date().toISOString() })
      .eq('id', learner.id);
    if (profileUpdateError) {
      console.error('Learner recovery profile update failed:', profileUpdateError.message);
    }

    const { error: auditError } = await admin.from('audit_logs').insert({
      actor_id: learner.id,
      actor_name: 'Learner password recovery',
      actor_role: 'learner',
      action: 'learner_password_recovered',
      entity: 'profiles',
      metadata: { target_user_id: learner.id, recovery_method: 'guardian_phone_first_name_grade' },
    });
    if (auditError) console.warn('Learner password recovery audit log failed:', auditError.message);

    return json(200, { success: true, message: 'Password updated successfully.' });
  } catch (error) {
    console.error('Learner password recovery request failed:', error);
    return json(400, { success: false, error: 'Invalid password recovery request.' });
  }
}
