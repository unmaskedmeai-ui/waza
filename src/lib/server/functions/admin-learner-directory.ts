import 'server-only';
import { createClient } from '@supabase/supabase-js';
const cors = {"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Content-Type":"application/json"};
function respond(status: number, body: Record<string, unknown>) { return new Response(JSON.stringify(body), {status, headers:cors}); }
export async function POST(req: Request) {
  if (req.method === "OPTIONS") return new Response("ok", {headers:cors});
  if (req.method !== "POST") return respond(405, {error:"Method not allowed."});
  try {
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
    if (!token) return respond(401, {error:"Please sign in."});
    const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL); const anon = (process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY); const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !anon || !service) return respond(503, {error:"Learner directory service is not configured."});
    const auth = createClient(url, anon, {auth:{persistSession:false,autoRefreshToken:false}});
    const {data:authData,error:authError} = await auth.auth.getUser(token);
    if (authError || !authData.user) return respond(401, {error:"Your session is invalid or expired."});
    const admin = createClient(url, service, {auth:{persistSession:false,autoRefreshToken:false}});
    const {data:actor,error:actorError} = await admin.from("profiles").select("id, role, school_id, school_name, is_active").eq("id",authData.user.id).maybeSingle();
    if (actorError || !actor || !["super_admin","admin","teacher"].includes(actor.role) || actor.is_active === false) return respond(403,{error:"Only active teachers, Admins and Super Admins can view this learner directory."});
    let learnerQuery = admin.from("profiles").select("id, full_name, role, school_id, school_name, admission_no, grade, stream, guardian_name, guardian_phone, phone, assigned_teacher_id, assigned_subjects, payment_status, days_remaining, subscription_expires_at, subscription_last_extended_at, is_active, created_at, updated_at").eq("role","learner");
    // Teachers are strictly limited to learners explicitly assigned to their profile.
    if (actor.role === "teacher") learnerQuery = learnerQuery.eq("assigned_teacher_id", actor.id);
    const {data:rows,error} = await learnerQuery.order("created_at",{ascending:false}).limit(5000);
    if (error) { console.error("Learner directory query failed:",error.message); return respond(500,{error:"Could not load registered learners."}); }
    const teacherIds = [...new Set((rows || []).map((p:any) => p.assigned_teacher_id).filter((id:any): id is string => typeof id === "string" && id.length > 0))];
    const teacherNames = new Map<string,string>();
    if (teacherIds.length) {
      const {data:teacherRows,error:teacherError} = await admin.from("profiles").select("id, first_name, full_name").in("id",teacherIds).in("role",["teacher"]);
      if (teacherError) console.warn("Could not resolve assigned teacher names:",teacherError.message);
      for (const teacher of teacherRows || []) {
        const firstName = (typeof teacher.first_name === "string" && teacher.first_name.trim())
          ? teacher.first_name.trim()
          : (typeof teacher.full_name === "string" ? teacher.full_name.trim().split(/\s+/)[0] : "");
        if (firstName) teacherNames.set(teacher.id, firstName);
      }
    }
    const now = Date.now();
    const learners = (rows || []).map((p:any) => {
      const expiry = typeof p.subscription_expires_at === "string" ? Date.parse(p.subscription_expires_at) : NaN;
      const remainingMs = Number.isFinite(expiry) ? expiry-now : NaN;
      const validTrial = p.payment_status === "trial" && Number.isFinite(remainingMs) && remainingMs > 0 && p.is_active !== false;
      const validPaid = p.payment_status === "paid" && (Number.isFinite(remainingMs) ? remainingMs > 0 : Number(p.days_remaining ?? 0) > 0);
      const accessActive = (validTrial || validPaid) && p.is_active !== false;
      return {...p, assigned_teacher_first_name: p.assigned_teacher_id ? (teacherNames.get(p.assigned_teacher_id) || null) : null, access_active:accessActive,access_payment_status:validTrial ? "paid" : p.payment_status,days_remaining:Number.isFinite(remainingMs) ? Math.max(0,Math.ceil(remainingMs/86400000)) : Math.max(0,Number(p.days_remaining ?? 0))};
    });
    const paid = learners.filter((p:any) => p.access_active && p.access_payment_status === "paid").length;
    return respond(200,{learners,total:learners.length,paid,unpaid:learners.length-paid,generatedAt:new Date().toISOString()});
  } catch (error) { console.error("Learner directory failed:",error); return respond(500,{error:"Could not load registered learners."}); }
}
