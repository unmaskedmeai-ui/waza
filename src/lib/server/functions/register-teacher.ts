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
const MAX_ATTEMPTS = 5;
const ALLOWED_SUBJECTS = new Set<string>(["mathematics", "integrated_science", "pre_technical"]);

function json(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

function resolveRedirectTo(req: Request): string {
  const configured = process.env.APP_SITE_URL || process.env.SITE_URL;
  const requestOrigin = req.headers.get("origin") || "";
  const candidate = configured || requestOrigin || "https://elimu-test-waza-waza5.vercel.app";

  let origin: URL;
  try {
    origin = new URL(candidate);
  } catch {
    throw new Error("Teacher registration URL is not configured.");
  }

  const hostname = origin.hostname.toLowerCase();
  const trustedHost =
    hostname === "waza-zf9v.vercel.app" ||\n    hostname === "wazaschool.app" ||
    hostname === "www.wazaschool.app" ||
    hostname === "elimu-test-waza.vercel.app" ||
    hostname === "elimu-test-waza-waza5.vercel.app" ||
    hostname === "elimu-test-waza-git-main-waza5.vercel.app" ||
    /^elimu-test-waza-[a-z0-9-]+-waza5\.vercel\.app$/.test(hostname);

  if (origin.protocol !== "https:" || !trustedHost) {
    throw new Error("This site is not allowed to receive teacher verification links.");
  }

  return new URL("/set-password", origin.origin).toString();
}

export async function POST(req: Request) {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json(405, { success: false, error: "Method not allowed." });

  const ip = (req.headers.get("x-forwarded-for") || "unknown").split(",")[0].trim();
  const now = Date.now();
  const prior = attempts.get(ip);
  if (prior && now - prior.startedAt < WINDOW_MS && prior.count >= MAX_ATTEMPTS) {
    return json(429, { success: false, error: "Too many teacher registration attempts. Try again later." });
  }
  if (!prior || now - prior.startedAt >= WINDOW_MS) attempts.set(ip, { count: 1, startedAt: now });
  else attempts.set(ip, { ...prior, count: prior.count + 1 });

  let createdUserId: string | null = null;
  let adminClient: ReturnType<typeof createClient<any>> | null = null;

  try {
    const body = await req.json();
    const fullName = typeof body.fullName === "string" ? body.fullName.trim().replace(/\s+/g, " ") : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    const subjects: string[] = Array.isArray(body.subjects)
      ? [...new Set<string>(body.subjects.filter((value: unknown): value is string => typeof value === "string"))]
      : [];

    if (fullName.length < 2 || fullName.length > 100 || !/^[\p{L}][\p{L} .'-]{0,98}$/u.test(fullName)) {
      return json(400, { success: false, error: "Enter a valid full name (2–100 characters)." });
    }
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return json(400, { success: false, error: "Enter a valid email address." });
    }
    if (phone.length > 30) return json(400, { success: false, error: "Phone number must be 30 characters or fewer." });
    if (subjects.length === 0 || subjects.some((subject) => !ALLOWED_SUBJECTS.has(subject))) {
      return json(400, { success: false, error: "Choose at least one valid learning area." });
    }

    const supabaseUrl = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL);
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!supabaseUrl || !serviceRoleKey) {
      return json(503, { success: false, error: "Teacher registration service is not configured." });
    }

    const redirectTo = resolveRedirectTo(req);
    adminClient = createClient<any>(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // Teacher self-registration creates an email-unverified account. The trusted
    // service role assigns the teacher role; browser-supplied role metadata is ignored.
    const { data: inviteData, error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(email, {
      redirectTo,
      data: {
        full_name: fullName,
        first_name: fullName.split(/\s+/)[0],
        phone: phone || null,
        registration_source: "teacher_self_registration",
      },
    });

    if (inviteError || !inviteData.user) {
      const message = inviteError?.message || "Could not create the teacher account.";
      if (/already|registered|exists/i.test(message)) {
        return json(409, { success: false, error: "An account already exists for this email. Sign in or use account recovery instead." });
      }
      console.error("Teacher registration email could not be sent:", message);
      return json(400, { success: false, error: "Could not send the verification email. Check the Auth email and redirect URL configuration, then retry." });
    }

    createdUserId = inviteData.user.id;
    const { data: profile, error: profileError } = await adminClient
      .from("profiles")
      .update({
        email,
        full_name: fullName,
        first_name: fullName.split(/\s+/)[0],
        role: "teacher",
        phone: phone || null,
        school_id: null,
        school_name: null,
        assigned_subjects: subjects,
        is_active: false,
        invitation_status: "invited",
        payment_status: "unpaid",
        days_remaining: 0,
        subscription_expires_at: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", createdUserId)
      .select("id, role")
      .maybeSingle();

    if (profileError || !profile || profile.role !== "teacher") {
      try { await adminClient.auth.admin.deleteUser(createdUserId); } catch { /* Preserve original failure. */ }
      createdUserId = null;
      console.error("Teacher profile setup failed:", profileError?.message || "Profile row missing.");
      return json(500, { success: false, error: "Teacher registration could not be completed. No active account was created." });
    }

    const { error: auditError } = await adminClient.from("audit_logs").insert({
      actor_id: createdUserId,
      actor_name: fullName,
      actor_role: "teacher",
      action: "teacher_self_registration_started",
      entity: "profiles",
      metadata: {
        target_user_id: createdUserId,
        target_email: email,
        learning_areas: subjects,
        email_verification_required: true,
      },
    });
    if (auditError) console.warn("Teacher registration audit write failed:", auditError.message);

    createdUserId = null;
    return json(201, {
      success: true,
      email,
      message: "Registration received. Check your email, verify the address, and create your password before signing in.",
    });
  } catch (error) {
    if (createdUserId && adminClient) {
      try { await adminClient.auth.admin.deleteUser(createdUserId); } catch { /* Preserve original failure. */ }
    }
    console.error("Teacher self-registration failed:", error);
    return json(400, {
      success: false,
      error: error instanceof Error ? error.message : "Teacher registration failed. Please retry.",
    });
  }
}
