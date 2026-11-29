import 'server-only';
import { createClient } from '@supabase/supabase-js';

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};
const reply = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers });

function conceptsFor(content: any) {
  const topics = Array.isArray(content?.strand?.topics) ? content.strand.topics : [];
  return topics.flatMap((t: any) => Array.isArray(t?.concepts)
    ? t.concepts.filter((c: any) => typeof c?.id === "string").map((c: any) => ({
      id: c.id,
      title: String(c.title ?? c.id),
      topic: String(t.title ?? ""),
      content: c,
    }))
    : []);
}
function validQuestion(q: any) {
  return typeof q?.stem === "string" && q.stem.trim().length > 0
    && typeof q?.explanation === "string" && q.explanation.trim().length > 0
    && Array.isArray(q?.options) && q.options.length === 4
    && q.options.every((o: any) => typeof o === "string" && o.trim().length > 0)
    && new Set(q.options.map((o: string) => o.trim())).size === 4
    && Number.isInteger(q.correct_index) && q.correct_index >= 0 && q.correct_index <= 3
    && Number.isInteger(q.seq) && q.seq >= 1 && q.seq <= 10
    && q.tier === (q.seq <= 4 ? "easy" : q.seq <= 7 ? "medium" : "hard");
}
function parseModelJson(text: string) {
  const cleaned = text.trim().replace(/^\`\`\`(?:json)?\s*/i, "").replace(/\s*\`\`\`$/, "");
  const parsed = JSON.parse(cleaned);
  if (!Array.isArray(parsed?.questions) || parsed.questions.length !== 10) {
    throw new Error("AI must return exactly 10 questions.");
  }
  const seqs = new Set(parsed.questions.map((q: any) => q.seq));
  if (seqs.size !== 10 || !parsed.questions.every(validQuestion)) {
    throw new Error("AI question output failed schema, tier, option or answer-key validation.");
  }
  return parsed.questions.sort((a: any, b: any) => a.seq - b.seq);
}
async function getSource(admin: any, sourceId: string) {
  const { data, error } = await admin.from("curriculum_sources").select("*").eq("id", sourceId).single();
  if (error || !data) throw new Error("Curriculum source not found.");
  return data;
}

export async function POST(req: Request) {
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "POST") return reply(405, { success: false, error: "Method not allowed." });
  try {
    const authorization = req.headers.get("Authorization");
    if (!authorization?.startsWith("Bearer ")) return reply(401, { success: false, error: "Sign in as Super Admin." });
    const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL);
    const anonKey = (process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !anonKey || !serviceKey) return reply(503, { success: false, error: "Question-bank management is not configured." });
    const token = authorization.slice(7).trim();
    const userClient = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: "Bearer " + token } },
    });
    const { data: authData, error: authError } = await userClient.auth.getUser(token);
    if (authError || !authData.user) return reply(401, { success: false, error: "Your session is invalid or expired." });
    const { data: profile, error: profileError } = await userClient.from("profiles").select("role,is_active").eq("id", authData.user.id).single();
    if (profileError || profile?.role !== "super_admin" || profile.is_active === false) {
      return reply(403, { success: false, error: "Only an active Super Admin can manage the question bank." });
    }
    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const body = await req.json().catch(() => ({}));
    const action = String(body.action ?? "");
    const source = await getSource(admin, String(body.sourceId ?? ""));
    const concepts = conceptsFor(source.content);
    if (!concepts.length) return reply(422, { success: false, error: "This source has no concepts." });
    const conceptKeys = concepts.map((c: any) => c.id);

    if (action === "list") {
      const { data, error } = await admin.from("question_bank")
        .select("id,concept_key,seq,tier,stem,options,correct_index,explanation,authored_by,review_status,is_active,reviewed_at,reviewed_by")
        .in("concept_key", conceptKeys).order("concept_key").order("seq");
      if (error) throw error;
      const titles = new Map(concepts.map((c: any) => [c.id, c.title]));
      return reply(200, { success: true, questions: (data ?? []).map((q: any) => ({ ...q, concept_title: titles.get(q.concept_key) ?? q.concept_key })) });
    }

    if (action === "review") {
      const questionId = String(body.questionId ?? "");
      const decision = String(body.decision ?? "");
      if (!questionId || !["approve", "needs_fix"].includes(decision)) return reply(400, { success: false, error: "Choose approve or needs_fix for a question." });
      const { data: q, error: qError } = await admin.from("question_bank").select("*").eq("id", questionId).in("concept_key", conceptKeys).single();
      if (qError || !q) return reply(404, { success: false, error: "Question not found in this source." });
      if (decision === "approve" && !validQuestion({ ...q, seq: q.seq, tier: q.tier })) {
        return reply(422, { success: false, error: "Question cannot be approved until its stem, four distinct options, correct index, explanation and tier are valid." });
      }
      const { error } = await admin.from("question_bank").update({
        review_status: decision === "approve" ? "teacher_approved" : "needs_fix",
        is_active: decision === "approve",
        reviewed_at: decision === "approve" ? new Date().toISOString() : null,
        reviewed_by: decision === "approve" ? authData.user.id : null,
      }).eq("id", questionId);
      if (error) throw error;
      return reply(200, { success: true, message: decision === "approve" ? "Question marked teacher-approved; it is still hidden unless its curriculum source passes publication." : "Question returned for correction and deactivated." });
    }

    if (action === "bulk_review") {
      const decision = String(body.decision ?? "");
      const questionIds = Array.isArray(body.questionIds)
        ? [...new Set(body.questionIds.map((id: unknown) => String(id).trim()).filter(Boolean))]
        : [];
      if (decision !== "approve" || questionIds.length < 1 || questionIds.length > 200) {
        return reply(400, { success: false, error: "Select between 1 and 200 questions to bulk approve." });
      }
      const { data: selected, error: selectedError } = await admin.from("question_bank")
        .select("id,concept_key,seq,tier,stem,options,correct_index,explanation")
        .in("id", questionIds).in("concept_key", conceptKeys);
      if (selectedError) throw selectedError;
      if (!selected || selected.length !== questionIds.length) {
        return reply(404, { success: false, error: "One or more selected questions do not belong to this curriculum source." });
      }
      const invalid = selected.filter((q: any) => !validQuestion(q));
      if (invalid.length) {
        return reply(422, { success: false, error: invalid.length + " selected question(s) failed validation. Nothing was approved." });
      }
      const { error: updateError } = await admin.from("question_bank").update({
        review_status: "teacher_approved",
        is_active: true,
        reviewed_at: new Date().toISOString(),
        reviewed_by: authData.user.id,
      }).in("id", questionIds).eq("review_status", "authored");
      if (updateError) throw updateError;
      return reply(200, { success: true, approved: selected.length, message: "Bulk approved " + selected.length + " valid MCQs. They remain hidden from learners until the curriculum source is approved and published." });
    }

    if (action === "generate") {
      const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY || String(body.apiKey ?? "").trim();
      if (!apiKey) return reply(503, { success: false, error: "No Gemini API key is configured. Save the key in Super Admin AI Governance or configure GEMINI_API_KEY in the Next.js server environment." });
      const { data: existing, error: existingError } = await admin.from("question_bank").select("concept_key,seq,review_status,authored_by").in("concept_key", conceptKeys);
      if (existingError) throw existingError;
      const rowsByConcept = new Map<string, Map<number, { status: string; authoredBy: string }>>();
      for (const q of existing ?? []) {
        const bySeq = rowsByConcept.get(q.concept_key) ?? new Map<number, { status: string; authoredBy: string }>();
        bySeq.set(q.seq, { status: String(q.review_status), authoredBy: String(q.authored_by ?? "") });
        rowsByConcept.set(q.concept_key, bySeq);
      }
      const filledCount = (conceptKey: string) => [...(rowsByConcept.get(conceptKey)?.values() ?? [])].filter(row => row.status !== "needs_fix").length;
      const regenerateDrafts = body.regenerateDrafts === true;
      const model = String(body.model ?? process.env.GEMINI_MODEL ?? "gemini-3.8-flash").trim();
      const limit = Math.max(1, Math.min(regenerateDrafts ? 32 : 4, Number(body.limit) || 3));
      const missing = concepts.filter((c: any) => {
        const statuses = rowsByConcept.get(c.id);
        if (!regenerateDrafts) return filledCount(c.id) < 10;
        if (!statuses || statuses.size < 10) return true;
        if (statuses.size > 10) return false;
        const rows = [...statuses.values()];
        if (rows.some((row) => row.status === "teacher_approved")) return false;
        return rows.some((row) => row.status === "needs_fix" || (row.status === "authored" && row.authoredBy !== model));
      }).slice(0, limit);
      if (!missing.length) return reply(200, { success: true, generated: 0, conceptsProcessed: [], remainingConcepts: 0, message: regenerateDrafts ? "No remaining inactive drafts need regeneration. Review the regenerated questions; approved questions are never overwritten." : "Every concept in this source already has 10 question slots. Review the existing questions; they are not overwritten." });
      const generatedConceptKeys: string[] = [];
      let generated = 0;
      for (const concept of missing) {
        const { data: lesson, error: lessonError } = await admin.from("lessons")
          .select("title,summary,worked_examples,practice_problems").eq("concept_key", concept.id).eq("source_key", source.source_key).maybeSingle();
        if (lessonError) throw lessonError;
        const conceptBlocks = Array.isArray(concept.content?.blocks) ? concept.content.blocks : [];
        const sourceExplanations = conceptBlocks.filter((block: any) => block.type === "explanation")
          .flatMap((block: any) => Array.isArray(block.paragraphs) ? block.paragraphs : []);
        const sourceExamples = conceptBlocks.filter((block: any) => block.type === "examples")
          .flatMap((block: any) => Array.isArray(block.items) ? block.items : []);
        const sourcePracticeItems = conceptBlocks.filter((block: any) => block.type === "practice")
          .flatMap((block: any) => Array.isArray(block.items) ? block.items : []);
        const subjectId = String(source.subject_id ?? source.content?.meta?.subject_id ?? "mathematics").toLowerCase();
        const subjectName = subjectId === "pretechnical" ? "Pre-Technical Studies"
          : subjectId === "integrated-science" ? "Integrated Science" : "Mathematics";
        const context = {
          grade: Number(source.grade ?? source.content?.meta?.grade ?? 7),
          curriculum: "Kenya Competency-Based Education (CBE)",
          subject: subjectName, strand: source.strand_id,
          topic: concept.topic,
          subtopic: concept.title,
          lessonNotes: String(lesson?.summary ?? sourceExplanations.join("\n\n") ?? "").slice(0, 3500),
          workedExamples: (lesson?.worked_examples ?? sourceExamples).slice(0, 4),
          sourcePractice: (lesson?.practice_problems ?? sourcePracticeItems).slice(0, 6),
        };
        const prompt = `Write a Grade ${context.grade} Kenya CBE ${subjectName} question bank for exactly one subtopic. Match the subject and lesson context; do not write Mathematics questions for Pre-Technical Studies or another subject. Use only the supplied curriculum context and correct any ambiguous or unusable source exercise rather than copying it. Do not require an unseen diagram. Produce exactly 10 unique multiple-choice questions with four distinct, plausible options each, one unambiguously correct option, correct_index 0-3, and a concise worked explanation that explains why the answer is correct. Use familiar Kenyan home, school and community contexts. Use KSh only when a financial context is relevant, and metric units only when measurement is relevant. Questions 1-4 must be easy, 5-7 medium, 8-10 hard. Avoid repeated stems, repeated answer patterns, trivial distractors and facts not taught in the supplied lesson. Do not include answers outside the JSON object. Return JSON only with shape {"questions":[{"seq":1,"tier":"easy","stem":"...","options":["...","...","...","..."],"correct_index":0,"explanation":"..."}]}. Verify each correct answer independently before returning. Context: ${JSON.stringify(context)}`;
        const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent?key=" + encodeURIComponent(apiKey), {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: "application/json", temperature: 0.15 } }),
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) {
          console.error("Gemini question generation failed", response.status, JSON.stringify(result).slice(0, 1000));
          throw new Error("Gemini question generation failed (" + response.status + "). Check the configured model name and API key.");
        }
        const modelText = result?.candidates?.[0]?.content?.parts?.map((p: any) => p.text ?? "").join("\n") ?? "";
        const questions = parseModelJson(modelText);
        const existingSeqs = rowsByConcept.get(concept.id) ?? new Map<number, { status: string; authoredBy: string }>();
        const replacements = questions.filter((q: any) => {
          const existingRow = existingSeqs.get(q.seq);
          return existingRow?.status === "needs_fix"
            || (regenerateDrafts && existingRow?.status === "authored" && existingRow.authoredBy !== model);
        });
        const rows = questions.filter((q: any) => !existingSeqs.has(q.seq)).map((q: any) => ({
          concept_key: concept.id, seq: q.seq, tier: q.tier, stem: q.stem.trim(),
          options: q.options.map((o: string) => o.trim()), correct_index: q.correct_index,
          explanation: q.explanation.trim(), authored_by: model, review_status: "authored", is_active: false,
          reviewed_at: null, reviewed_by: null,
        }));
        for (const q of replacements) {
          const { error } = await admin.from("question_bank").update({
            tier: q.tier, stem: q.stem.trim(), options: q.options.map((o: string) => o.trim()),
            correct_index: q.correct_index, explanation: q.explanation.trim(), authored_by: model,
            review_status: "authored", is_active: false, reviewed_at: null, reviewed_by: null,
          }).eq("concept_key", concept.id).eq("seq", q.seq).in("review_status", ["needs_fix", "authored"]);
          if (error) throw error;
          generated++;
        }
        if (rows.length) {
          const { error } = await admin.from("question_bank").upsert(rows, { onConflict: "concept_key,seq", ignoreDuplicates: true });
          if (error) throw error;
          generated += rows.length;
        }
        rowsByConcept.set(concept.id, new Map(questions.map((q: any) => [q.seq, { status: "authored", authoredBy: model }])));
        generatedConceptKeys.push(concept.id);
      }
      const remainingConcepts = concepts.filter((c: any) => filledCount(c.id) < 10 && !generatedConceptKeys.includes(c.id)).length;
      return reply(200, { success: true, generated, conceptsProcessed: generatedConceptKeys, remainingConcepts,
        message: "Generated MCQs are saved as inactive drafts. Review every answer key before approving them." });
    }
    return reply(400, { success: false, error: "Unsupported question-bank action." });
  } catch (error) {
    console.error("Question-bank operation failed", error);
    return reply(500, { success: false, error: error instanceof Error ? error.message : "Question-bank operation failed." });
  }
}
