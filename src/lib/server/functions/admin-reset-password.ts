import 'server-only';
import { createClient } from '@supabase/supabase-js';

const corsHeaders = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Content-Type": "application/json" };
function json(status: number, body: Record<string, unknown>) { return new Response(JSON.stringify(body), { status, headers: corsHeaders }); }

export async function POST(req: Request) {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json(405, { success: false, error: "Method not allowed." });
  try {
    const authorization = req.headers.get("Authorization");
    if (!authorization?.startsWith("Bearer ")) return json(401, { success: false, error: "Sign in as an administrator first." });
    const supabaseUrl = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL);
    const anonKey = (process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!supabaseUrl || !anonKey || !serviceRoleKey) return json(503, { success: false, error: "Password reset service is not configured." });
    const token = authorization.slice(7).trim();
    const authClient = createClient(supabaseUrl, anonKey, { auth: { persistSession: false, autoRefreshToken: false }, global: { headers: { Authorization: "Bearer " + token } } });
    const { data: userData, error: userError } = await authClient.auth.getUser(token);
    if (userError || !userData.user) return json(401, { success: false, error: "Your session is invalid or expired." });
    const admin = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: actor, error: actorError } = await admin.from("profiles").select("id, role, school_id, is_active, full_name").eq("id", userData.user.id).maybeSingle();
    if (actorError || !actor || actor.is_active === false || !["admin", "super_admin"].includes(actor.role)) return json(403, { success: false, error: "Only active Admins and Super Admins can reset passwords." });
    const body = await req.json();
    const targetUserId = typeof body.userId === "string" ? body.userId.trim() : "";
    if (!targetUserId) return json(400, { success: false, error: "A target account is required." });
    const { data: target, error: targetError } = await admin.from("profiles").select("id, role, school_id, full_name").eq("id", targetUserId).single();
    if (targetError || !target) return json(404, { success: false, error: "The target account was not found." });
    const { error: passwordError } = await admin.auth.admin.updateUserById(targetUserId, { password: "1234" });
    if (passwordError) return json(400, { success: false, error: "Supabase Auth rejected the default password reset: " + passwordError.message });
    const { error: profileError } = await admin.from("profiles").update({ must_change_password: true, updated_at: new Date().toISOString() }).eq("id", targetUserId);
    if (profileError) { console.error("Password was reset but the forced-change flag could not be saved:", profileError.message); return json(500, { success: false, error: "The password was reset, but the forced password-change flag could not be saved. Contact platform support before sharing the password." }); }
    const { error: auditError } = await admin.from("audit_logs").insert({ actor_id: actor.id, actor_name: actor.full_name || userData.user.email || "Administrator", actor_role: actor.role, action: "account_password_reset", entity: "profiles", metadata: { target_user_id: targetUserId, target_role: target.role, target_name: target.full_name, reset_to_default: true, must_change_password: true } });
    if (auditError) console.error("Could not write password reset audit log:", auditError.message);
    return json(200, { success: true, userId: targetUserId, mustChangePassword: true, message: "Password reset to the default. The user must change it after signing in." });
  } catch (error) { console.error("Account password reset failed:", error); return json(500, { success: false, error: "Password reset failed. No success was confirmed." }); }
}
