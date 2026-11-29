import 'server-only';
import { createClient } from '@supabase/supabase-js';

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};
function respond(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers: cors });
}
export async function POST(req: Request) {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return respond(405, { error: "Method not allowed." });
  try {
    const authorization = req.headers.get("Authorization") || "";
    const token = authorization.replace(/^Bearer\s+/i, "").trim();
    if (!token) return respond(401, { error: "Please sign in again." });
    const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL);
    const anon = (process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
    const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !anon || !service) return respond(503, { error: "Subscription service is not configured." });

    const authClient = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: authData, error: authError } = await authClient.auth.getUser(token);
    if (authError || !authData.user) return respond(401, { error: "Your session is invalid or expired. Please sign in again." });

    const db = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: actor, error: actorError } = await db.from("profiles")
      .select("id, role, school_id, school_name, is_active").eq("id", authData.user.id).maybeSingle();
    if (actorError || !actor || !["admin", "super_admin"].includes(String(actor.role)) || actor.is_active === false) {
      return respond(403, { error: "Only active Admins and Super Admins can extend learner access." });
    }

    const input = await req.json().catch(() => ({}));
    const learnerId = typeof input.learnerId === "string" ? input.learnerId.trim() : "";
    const daysToAdd = Number(input.daysToAdd);
    if (!learnerId) return respond(400, { error: "A learner ID is required." });
    if (!Number.isInteger(daysToAdd) || daysToAdd < 0 || daysToAdd > 3650) {
      return respond(400, { error: "Days to add must be a whole number from 0 to 3650.", code: "INVALID_DAYS" });
    }

    const { data: targetLearner, error: targetError } = await db.from("profiles")
      .select("id, role, school_id, school_name")
      .eq("id", learnerId).maybeSingle();
    if (targetError || !targetLearner || targetLearner.role !== "learner") {
      return respond(404, { error: "Learner record not found.", code: "LEARNER_NOT_FOUND" });
    }

    const supplied = input.profile && typeof input.profile === "object" && !Array.isArray(input.profile) ? input.profile : {};
    const profile: Record<string, unknown> = {};
    if (typeof supplied.name === "string") profile.name = supplied.name.trim().slice(0, 180);
    if (typeof supplied.admissionNo === "string") profile.admissionNo = supplied.admissionNo.trim().slice(0, 80);
    if (supplied.grade !== undefined) profile.grade = supplied.grade;
    if (typeof supplied.stream === "string") profile.stream = supplied.stream.trim().slice(0, 80);
    if (typeof supplied.schoolName === "string") profile.schoolName = supplied.schoolName.trim().slice(0, 180);
    if (typeof supplied.guardianName === "string") profile.guardianName = supplied.guardianName.trim().slice(0, 180);
    if (typeof supplied.guardianPhone === "string") profile.guardianPhone = supplied.guardianPhone.trim().slice(0, 40);
    if (Array.isArray(supplied.assignedSubjects)) {
      if (supplied.assignedSubjects.length < 1 || supplied.assignedSubjects.length > 3 ||
          supplied.assignedSubjects.some((subject: unknown) => typeof subject !== "string" ||
            !["mathematics", "integrated_science", "pre_technical"].includes(subject))) {
        return respond(400, { error: "Select at least one valid learning area.", code: "INVALID_ASSIGNED_SUBJECTS" });
      }
      profile.assignedSubjects = [...new Set(supplied.assignedSubjects)];
    }
    if (typeof supplied.assignedTeacherId === "string") {
      profile.assignedTeacherId = supplied.assignedTeacherId.trim();
    }
    // Subscription extension and profile editing share this endpoint. Some Admin
    // roster records predate grade capture, so an extension must not be rejected just
    // because the client did not send a grade. Validate fields that are actually supplied;
    // the database preserves any omitted values. If a grade is supplied, it must be 7–9.
    if (profile.name !== undefined && !profile.name) {
      return respond(400, { error: "A learner name cannot be blank." , code: "INVALID_LEARNER_NAME" });
    }
    if (profile.grade !== undefined && (!Number.isInteger(Number(profile.grade)) || Number(profile.grade) < 7 || Number(profile.grade) > 9)) {
      return respond(400, { error: "Grade must be 7, 8 or 9 when supplied.", code: "INVALID_LEARNER_GRADE" });
    }

    const { data, error } = await db.rpc("extend_learner_subscription", {
      p_learner_id: learnerId,
      p_days_to_add: daysToAdd,
      p_profile: profile,
      p_actor_id: authData.user.id,
    });
    if (error) {
      console.error("[extend-learner-subscription] RPC failed", { learnerId, code: error.code, message: error.message });
      const notFound = /LEARNER_NOT_FOUND/i.test(error.message || "");
      return respond(notFound ? 404 : 503, {
        error: notFound ? "Learner record not found." : "Subscription extension could not be saved. Verify the database migration and service configuration.",
        code: error.code || (notFound ? "LEARNER_NOT_FOUND" : "EXTENSION_FAILED"),
      });
    }
    const learner = Array.isArray(data) ? data[0] : data;
    if (!learner || learner.id !== learnerId) return respond(503, { error: "The database did not confirm the learner subscription update." });
    return respond(200, { learner });
  } catch (error) {
    console.error("[extend-learner-subscription] unexpected failure", error);
    return respond(500, { error: "Unexpected error while extending learner access." });
  }
}
