import 'server-only';
import { createClient } from '@supabase/supabase-js';
const corsHeaders = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Content-Type": "application/json" };
function json(status: number, body: Record<string, unknown>) { return new Response(JSON.stringify(body), { status, headers: corsHeaders }); }
export async function POST(req: Request) {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json(405, { success: false, error: "Method not allowed." });
  try {
    const authorization = req.headers.get("Authorization");
    if (!authorization?.startsWith("Bearer ")) return json(401, { success: false, error: "Authentication required." });
    const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL), anonKey = (process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY), serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !anonKey || !serviceKey) return json(503, { success: false, error: "Telemetry service is not configured." });
    const token = authorization.slice(7).trim();
    const auth = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false }, global: { headers: { Authorization: "Bearer " + token } } });
    const { data: userData, error: userError } = await auth.auth.getUser(token);
    if (userError || !userData.user) return json(401, { success: false, error: "Invalid or expired session." });
    const { data: profile, error: profileError } = await auth.from("profiles").select("id, role, full_name, is_active").eq("id", userData.user.id).single();
    if (profileError || !profile || profile.is_active === false) return json(403, { success: false, error: "An active profile is required to record telemetry." });
    const body = await req.json();
    const event = typeof body.event === "string" ? body.event : "";
    const allowed = new Set(["login_success", "workspace_opened", "learner_practice_opened", "assessment_submitted"]);
    if (!allowed.has(event)) return json(400, { success: false, error: "Unsupported telemetry event." });
    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { error } = await admin.from("audit_logs").insert({
      actor_id: profile.id,
      actor_name: profile.full_name || userData.user.email || "Authenticated user",
      actor_role: profile.role,
      action: event,
      entity: "auth_session",
      metadata: { user_id: profile.id, role: profile.role },
    });
    if (error) { console.error("Telemetry insert failed:", error.message); return json(500, { success: false, error: "Telemetry could not be recorded." }); }
    return json(201, { success: true });
  } catch (error) {
    console.error("Telemetry request failed:", error);
    return json(500, { success: false, error: "Telemetry request failed." });
  }
}
