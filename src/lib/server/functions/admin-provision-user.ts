import 'server-only';
import { createClient } from '@supabase/supabase-js';

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

function json(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

function resolveRedirectTo(req: Request): string {
  const configured = process.env.APP_SITE_URL || process.env.SITE_URL;
  const candidate = configured || req.headers.get("origin") || "https://elimu-test-waza-waza5.vercel.app";
  let origin: URL;
  try {
    origin = new URL(candidate);
  } catch {
    throw new Error("Staff verification URL is not configured.");
  }

  const host = origin.hostname.toLowerCase();
  const trustedHost =
    host === "waza-zf9v.vercel.app" ||\n    host === "wazaschool.app" ||
    host === "www.wazaschool.app" ||
    host === "elimu-test-waza.vercel.app" ||
    host === "elimu-test-waza-waza5.vercel.app" ||
    host === "elimu-test-waza-git-main-waza5.vercel.app" ||
    /^elimu-test-waza-[a-z0-9-]+-waza5\.vercel\.app$/.test(host);

  if (origin.protocol !== "https:" || !trustedHost) {
    throw new Error("This site is not allowed to receive staff verification links.");
  }
  return new URL("/set-password", origin.origin).toString();
}

export async function POST(req: Request) {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json(405, { success: false, error: "Method not allowed." });

  let createdUserId: string | null = null;
  let adminClient: ReturnType<typeof createClient<any>> | null = null;

  try {
    const authorization = req.headers.get("Authorization");
    if (!authorization?.startsWith("Bearer ")) {
      return json(401, { success: false, error: "Sign in as a Super Admin first." });
    }

    const supabaseUrl = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL);
    const anonKey = (process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      return json(503, { success: false, error: "Admin registration service is not configured." });
    }

    const token = authorization.slice(7).trim();
    const authClient = createClient<any>(supabaseUrl, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: "Bearer " + token } },
    });
    const { data: userData, error: userError } = await authClient.auth.getUser(token);
    if (userError || !userData.user) {
      return json(401, { success: false, error: "Your session is invalid or expired. Sign in again." });
    }

    const { data: actor, error: actorError } = await authClient
      .from("profiles")
      .select("id, role, is_active, full_name")
      .eq("id", userData.user.id)
      .maybeSingle();

    if (actorError || !actor || actor.is_active === false || actor.role !== "super_admin") {
      return json(403, { success: false, error: "Only an active Super Admin can create Admin accounts." });
    }

    const body = await req.json();
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const fullName = typeof body.fullName === "string" ? body.fullName.trim().replace(/\s+/g, " ") : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      return json(400, { success: false, error: "Enter a valid Admin email address." });
    }
    if (fullName.length < 2 || fullName.length > 100 || !/^[\p{L}][\p{L} .'-]{0,98}$/u.test(fullName)) {
      return json(400, { success: false, error: "Enter a valid full name (2–100 characters)." });
    }
    if (phone.length > 30) return json(400, { success: false, error: "Phone number must be 30 characters or fewer." });

    const redirectTo = resolveRedirectTo(req);
    adminClient = createClient<any>(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: inviteData, error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(email, {
      redirectTo,
      data: {
        full_name: fullName,
        first_name: fullName.split(/\s+/)[0],
        phone: phone || null,
        registration_source: "super_admin_created_admin",
      },
    });

    if (inviteError || !inviteData.user) {
      const message = inviteError?.message || "Could not create the Admin account.";
      if (/already|registered|exists/i.test(message)) {
        return json(409, { success: false, error: "An account already exists for this email. Sign in or use account recovery instead." });
      }
      console.error("Admin verification email failed:", message);
      return json(400, { success: false, error: "Could not send the verification email. Check the Auth email and redirect URL configuration, then retry." });
    }

    createdUserId = inviteData.user.id;
    const { data: profile, error: profileError } = await adminClient
      .from("profiles")
      .update({
        email,
        full_name: fullName,
        first_name: fullName.split(/\s+/)[0],
        role: "admin",
        phone: phone || null,
        school_id: null,
        school_name: "WazaSchool National Operations",
        assigned_subjects: [],
        is_active: false,
        invitation_status: "invited",
        payment_status: "unpaid",
        days_remaining: 0,
        subscription_expires_at: null,
        must_change_password: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", createdUserId)
      .select("id, role")
      .maybeSingle();

    if (profileError || !profile || profile.role !== "admin") {
      try { await adminClient.auth.admin.deleteUser(createdUserId); } catch { /* Keep original failure. */ }
      createdUserId = null;
      console.error("Admin profile setup failed:", profileError?.message || "Profile row missing.");
      return json(500, { success: false, error: "Admin account setup failed. No active account was created." });
    }

    const { error: auditError } = await adminClient.from("audit_logs").insert({
      actor_id: actor.id,
      actor_name: actor.full_name || userData.user.email || "Super Admin",
      actor_role: "super_admin",
      action: "admin_account_verification_started",
      entity: "profiles",
      metadata: {
        target_user_id: createdUserId,
        target_email: email,
        target_name: fullName,
        target_role: "admin",
        email_verification_required: true,
      },
    });
    if (auditError) console.warn("Admin account audit write failed:", auditError.message);

    createdUserId = null;
    return json(201, {
      success: true,
      id: inviteData.user.id,
      email,
      fullName,
      role: "admin",
      status: "invited",
      message: "Admin verification email sent. The recipient must verify the email and create a password before signing in.",
    });
  } catch (error) {
    if (createdUserId && adminClient) {
      try { await adminClient.auth.admin.deleteUser(createdUserId); } catch { /* Keep original failure. */ }
    }
    console.error("Admin account creation failed:", error);
    return json(500, { success: false, error: error instanceof Error ? error.message : "Admin account creation failed." });
  }
}
