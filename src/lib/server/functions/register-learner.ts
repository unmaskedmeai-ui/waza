import 'server-only';
import { createClient } from '@supabase/supabase-js';

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

const attempts = new Map<string, { count: number; startedAt: number }>();
const WINDOW_MS = 60 * 60 * 1000;
const MAX_ATTEMPTS = 8;

function json(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

function normalizeKenyanPhone(value: unknown): string | null {
  if (typeof value !== "string") return null;
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("0")) digits = "254" + digits.slice(1);
  else if (digits.startsWith("7") || digits.startsWith("1")) digits = "254" + digits;
  return /^254[17]\d{8}$/.test(digits) ? digits : null;
}

export async function POST(req: Request) {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json(405, { success: false, error: "Method not allowed." });

  const ip = (req.headers.get("x-forwarded-for") || "unknown").split(",")[0].trim();
  const now = Date.now();
  const record = attempts.get(ip);
  if (record && now - record.startedAt < WINDOW_MS && record.count >= MAX_ATTEMPTS) {
    return json(429, { success: false, error: "Too many registration attempts. Try again later." });
  }
  if (!record || now - record.startedAt >= WINDOW_MS) attempts.set(ip, { count: 1, startedAt: now });
  else attempts.set(ip, { ...record, count: record.count + 1 });

  try {
    const body = await req.json();
    const firstName = typeof body.firstName === "string" ? body.firstName.trim() : "";
    const lastName = typeof body.lastName === "string" ? body.lastName.trim() : "";
    const guardianName = typeof body.guardianName === "string" ? body.guardianName.trim() : "";
    const guardianPhone = normalizeKenyanPhone(body.guardianPhone);
    const password = typeof body.password === "string" ? body.password : "";
    const grade = Number(body.grade);

    if (!/^[\p{L}][\p{L} .'-]{0,49}$/u.test(firstName) || !/^[\p{L}][\p{L} .'-]{0,49}$/u.test(lastName)) {
      return json(400, { success: false, error: "Enter a valid learner first and last name." });
    }
    if (!guardianPhone) return json(400, { success: false, error: "Enter a valid Kenyan parent/guardian mobile number." });
    if (password.length < 8 || password.length > 128) return json(400, { success: false, error: "Password must be 8–128 characters." });
    if (![7, 8, 9].includes(grade)) return json(400, { success: false, error: "Select Grade 7, 8, or 9." });
    if (guardianName.length > 100) return json(400, { success: false, error: "Guardian name is too long." });

    const normalizedFirstName = firstName.toLowerCase().normalize("NFKD").replace(/[^a-z0-9.-]/g, "");
    if (!normalizedFirstName) return json(400, { success: false, error: "The first name must include Latin characters for this login method." });
    const email = normalizedFirstName + "." + guardianPhone + "@wazaschool.ac.ke";

    const supabaseUrl = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL);
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!supabaseUrl || !serviceRoleKey) return json(503, { success: false, error: "Learner registration service is not configured." });

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: firstName + " " + lastName,
        first_name: firstName,
        grade,
        guardian_phone: guardianPhone,
        guardian_name: guardianName || null,
      },
    });

    if (error || !data.user) {
      const message = error?.message || "Could not create learner account.";
      if (/already|registered|exists/i.test(message)) {
        return json(409, { success: false, error: "A learner account already exists for that first name and guardian phone. Sign in instead." });
      }
      return json(400, { success: false, error: message });
    }

    const { data: profile, error: profileError } = await admin
      .from("profiles")
      .select("id, email, full_name, first_name, role, grade, guardian_phone, guardian_name, is_active")
      .eq("id", data.user.id)
      .single();

    if (profileError || !profile) {
      await admin.auth.admin.deleteUser(data.user.id);
      return json(500, { success: false, error: "The learner profile could not be provisioned; the incomplete account was removed." });
    }

    const { error: auditError } = await admin.from("audit_logs").insert({
      actor_id: data.user.id, actor_name: firstName + " " + lastName, actor_role: "learner",
      action: "learner_account_created", entity: "profiles",
      metadata: { target_user_id: data.user.id, target_email: email, grade },
    });
    if (auditError) console.error("Could not write learner creation audit log:", auditError.message);

    return json(201, {
      success: true,
      email,
      message: "Learner account created. Sign in using the guardian phone, learner first name, and chosen password.",
    });
  } catch (_error) {
    return json(400, { success: false, error: "Invalid registration request." });
  }
}
