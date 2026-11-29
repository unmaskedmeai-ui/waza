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
function stable(value: unknown): string {
  if (Array.isArray(value)) return "[" + value.map(stable).join(",") + "]";
  if (value && typeof value === "object") {
    const o = value as Record<string, unknown>;
    return "{" + Object.keys(o).sort().map(k => JSON.stringify(k) + ":" + stable(o[k])).join(",") + "}";
  }
  return JSON.stringify(value);
}
function stableQuestionContent(value: any): string {
  const normalized = value && typeof value === "object" && !Array.isArray(value) ? { ...value } : value;
  if (normalized?.meta && typeof normalized.meta === "object" && !Array.isArray(normalized.meta)) {
    const meta = { ...normalized.meta };
    delete meta.status;
    delete meta.reviewed_at;
    delete meta.reviewed_by;
    normalized.meta = meta;
  }
  return stable(normalized);
}
function conceptsFor(content: any): Array<{ id: string; key: string; title: string }> {
  const topics = Array.isArray(content?.strand?.topics) ? content.strand.topics : [];
  return topics.flatMap((topic: any) => Array.isArray(topic?.concepts)
    ? topic.concepts.filter((c: any) => typeof c?.id === "string").map((c: any) => ({
      id: c.id,
      key: c.id.startsWith("grade-") ? c.id : String(topic.id ?? "").trim() + "." + c.id,
      title: String(c.title ?? c.id),
    }))
    : []);
}
function validQuestion(q: any): boolean {
  const options = q?.options;
  return q?.is_active === true
    && q?.review_status === "teacher_approved"
    && typeof q?.stem === "string" && q.stem.trim().length > 0
    && typeof q?.explanation === "string" && q.explanation.trim().length > 0
    && Array.isArray(options) && options.length === 4
    && new Set(options.map((x: unknown) => String(x).trim())).size === 4
    && Number.isInteger(q.correct_index) && q.correct_index >= 0 && q.correct_index <= 3;
}
async function questionReadiness(admin: any, content: any) {
  const concepts = conceptsFor(content);
  if (!concepts.length) return { ready: false, conceptCount: 0, readyConcepts: 0, missingConcepts: [] };
  const { data, error } = await admin.from("question_bank")
    .select("concept_key,seq,tier,stem,options,correct_index,explanation,is_active,review_status")
    .in("concept_key", concepts.map(c => c.key));
  if (error) throw error;
  const grouped = new Map<string, any[]>();
  for (const q of data ?? []) {
    const arr = grouped.get(q.concept_key) ?? [];
    arr.push(q);
    grouped.set(q.concept_key, arr);
  }
  const missingConcepts = concepts.map(c => {
    const valid = (grouped.get(c.key) ?? []).filter(validQuestion);
    const tiers = { easy: valid.filter(q => q.tier === "easy").length,
                    medium: valid.filter(q => q.tier === "medium").length,
                    hard: valid.filter(q => q.tier === "hard").length };
    return { conceptKey: c.key, title: c.title, approvedCount: valid.length, tiers };
  }).filter(c => c.approvedCount < 10 || c.tiers.easy < 3 || c.tiers.medium < 3 || c.tiers.hard < 3);
  return { ready: missingConcepts.length === 0, conceptCount: concepts.length,
           readyConcepts: concepts.length - missingConcepts.length, missingConcepts };
}
async function syncSources(userClient: any, sourceKey?: string) {
  // The database function already supports a source-key filter and enforces
  // private.is_super_admin(). Keep ordinary review/publish operations scoped so
  // they cannot republish or unpublish unrelated curriculum.
  const args = sourceKey ? { p_source_key: sourceKey } : {};
  const { data, error } = await userClient.rpc("sync_curriculum_from_sources", args);
  if (error) throw error;
  return data;
}
function sourceDiagnostics(content: any) {
  const topics = Array.isArray(content?.strand?.topics) ? content.strand.topics : [];
  const concepts = topics.flatMap((t: any) => Array.isArray(t?.concepts) ? t.concepts : []);
  let detailedConcepts = 0;
  let missingAnswerKeys = 0;
  for (const concept of concepts) {
    const blocks = Array.isArray(concept?.blocks) ? concept.blocks : [];
    if (blocks.length > 0) detailedConcepts++;
    for (const block of blocks) {
      if (!["exercise", "assessment", "practice"].includes(String(block?.type))) continue;
      const items = Array.isArray(block?.items) ? block.items : [];
      for (const item of items) {
        const parts = Array.isArray(item?.parts) ? item.parts : [];
        const answer = item?.answer ?? item?.correct_answer ?? item?.correctAnswer ?? item?.solution;
        const hasAnswer = answer != null && String(answer).trim() !== "";
        const hasPartAnswers = parts.length > 0 && parts.every((p: any) => p?.answer != null && String(p.answer).trim() !== "");
        const hasOptions = Array.isArray(item?.options) && item.options.length >= 2
          && (item?.correctOptionId != null || hasAnswer);
        const figures = [
          ...(Array.isArray(item?.figures) ? item.figures : []),
          ...(Array.isArray(item?.solution_figures) ? item.solution_figures : []),
          ...(Array.isArray(item?.tables) ? item.tables : []),
          ...(Array.isArray(item?.question_tables) ? item.question_tables : []),
          ...parts.flatMap((p: any) => [...(Array.isArray(p?.figures) ? p.figures : []), ...(Array.isArray(p?.tables) ? p.tables : [])]),
        ];
        const flags = Array.isArray(item?.flags) ? item.flags.map((f: any) => String(f).toLowerCase()) : [];
        const unresolved = item?.needs_review === true || item?.review_status === "needs_source_clarification"
          || (item?.needs_figure === true && figures.length === 0)
          || flags.some((f: string) => /source_arithmetic_inconsistency|missing_figure_data|insufficient_geometry|needs_source_clarification|source_text_contradiction|weekday_assumption_missing|unit_conversion_error|mixed_length_negative|angle_name_vertex_mismatch|no_solution_found|contradictory_source_text|unresolved/.test(f));
        // Unresolved figure/source records are quarantined by the transformer; they are
        // not accepted as reviewed answer keys for publishable exercises.
        if (!unresolved && !hasAnswer && !hasPartAnswers && !hasOptions) missingAnswerKeys++;
      }
    }
  }
  return { topicCount: topics.length, conceptCount: concepts.length, detailedConcepts, missingAnswerKeys };
}
function validateRecord(record: any) {
  const match = typeof record?.source_key === "string"
    ? /^grade-(7|8|9)-(mathematics|pretechnical|integrated-science)-([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(record.source_key)
    : null;
  if (!match) {
    throw new Error("Source key must identify a supported grade, subject, and strand.");
  }
  const grade = Number(match[1]);
  const subjectId = match[2];
  const strandId = match[3];
  if (record.subject_id !== subjectId || Number(record.grade) !== grade || record.strand_id !== strandId) {
    throw new Error("Source subject, grade, and strand key do not match.");
  }
  if (!record.content?.strand || !Array.isArray(record.content.strand.topics) ||
      record.content.strand.id !== strandId || record.content.strand.topics.length < 1) {
    throw new Error("Source JSON must contain a matching strand and a non-empty topics array.");
  }
  const topics = record.content.strand.topics;
  const concepts = conceptsFor(record.content);
  if (concepts.length < 1 || concepts.length > 500) throw new Error("Source must contain between 1 and 500 concepts.");
  // Existing Grade 7 Mathematics source IDs are retained for backwards compatibility.
  // Every newly added curriculum must use grade/subject-prefixed IDs so deterministic
  // topic and concept IDs cannot collide with existing units, lessons, or progress.
  if (!(grade === 7 && subjectId === "mathematics")) {
    const prefix = `grade-${grade}-${subjectId}.`;
    const topicIds = topics.map((topic: any) => String(topic?.id ?? ""));
    const conceptIds = concepts.map((concept) => concept.key);
    if ([...topicIds, ...conceptIds].some((id) => !id.startsWith(prefix))) {
      throw new Error(`New curriculum topic and concept IDs must start with ${prefix}`);
    }
  }
}

export async function POST(req: Request) {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json(405, { success: false, error: "Method not allowed." });
  try {
    const authorization = req.headers.get("Authorization");
    if (!authorization?.startsWith("Bearer ")) return json(401, { success: false, error: "Sign in as Super Admin." });
    const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL);
    const anonKey = (process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !anonKey || !serviceKey) return json(503, { success: false, error: "Trusted curriculum management is not configured." });
    const token = authorization.slice(7).trim();
    const userClient = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: "Bearer " + token } },
    });
    const { data: userData, error: userError } = await userClient.auth.getUser(token);
    if (userError || !userData.user) return json(401, { success: false, error: "Your session is invalid or expired." });
    const { data: profile, error: profileError } = await userClient.from("profiles")
      .select("role,is_active").eq("id", userData.user.id).single();
    if (profileError || !profile || profile.role !== "super_admin" || profile.is_active === false) {
      return json(403, { success: false, error: "Only an active Super Admin can manage curriculum sources." });
    }
    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const body = await req.json().catch(() => ({}));
    const action = body.action ?? (Array.isArray(body.records) ? "import" : "sync");

    if (action === "list") {
      const { data: sources, error } = await admin.from("curriculum_sources").select("*").order("strand_id");
      if (error) throw error;
      const { data: publishedUnits, error: unitError } = await admin.from("curriculum_units").select("source_key,is_published");
      if (unitError) throw unitError;
      const decorated = await Promise.all((sources ?? []).map(async (source: any) => {
        const questionBankReadiness = await questionReadiness(admin, source.content);
        const publishedUnitCount = (publishedUnits ?? []).filter((u: any) => u.source_key === source.source_key && u.is_published).length;
        return { ...source, questionBankReadiness, publishedUnitCount };
      }));
      return json(200, { success: true, sources: decorated });
    }

    if (action === "import") {
      if (!Array.isArray(body.records) || body.records.length < 1 || body.records.length > 12) {
        return json(400, { success: false, error: "Import must include between 1 and 12 curriculum strand records." });
      }
      for (let index = 0; index < body.records.length; index++) {
        const record = body.records[index];
        try {
          validateRecord(record);
        } catch (validationError) {
          return json(400, {
            success: false,
            error: validationError instanceof Error ? validationError.message : "Curriculum record validation failed.",
            recordIndex: index,
            source_key: record?.source_key ?? null,
            grade: record?.grade ?? null,
            subject_id: record?.subject_id ?? null,
            strand_id: record?.strand_id ?? null,
            contentStrandId: record?.content?.strand?.id ?? null,
          });
        }
      }
      const keys = body.records.map((r: any) => r.source_key);
      if (new Set(keys).size !== keys.length) return json(400, { success: false, error: "Duplicate source keys were included in the same import." });
      const { data: existing, error: existingError } = await admin.from("curriculum_sources")
        .select("id,source_key,content,approval_status,published_at").in("source_key", keys);
      if (existingError) throw existingError;
      const byKey = new Map((existing ?? []).map((r: any) => [r.source_key, r]));
      let imported = 0, updated = 0, unchanged = 0;
      const changedConceptKeys: string[] = [];
      const changedSourceKeys: string[] = [];
      for (const record of body.records) {
        const prior: any = byKey.get(record.source_key);
        if (prior && stableQuestionContent(prior.content) === stableQuestionContent(record.content)) { unchanged++; continue; }
        if (prior) changedConceptKeys.push(...conceptsFor(prior.content).map(c => c.key));
        changedConceptKeys.push(...conceptsFor(record.content).map(c => c.key));
        const row = {
          source_key: record.source_key, title: record.title, subject_id: record.subject_id, grade: Number(record.grade),
          strand_id: record.strand_id, schema_version: record.schema_version ?? "1.0",
          source_metadata: record.source_metadata ?? record.content.meta ?? {},
          content: record.content, approval_status: "draft", published_at: null, updated_at: new Date().toISOString(),
        };
        const { error } = await admin.from("curriculum_sources").upsert(row, { onConflict: "source_key" });
        if (error) throw error;
        changedSourceKeys.push(record.source_key);
        if (prior) updated++; else imported++;
      }
      if (changedConceptKeys.length) {
        const unique = [...new Set(changedConceptKeys)];
        const { error } = await admin.from("question_bank").update({
          is_active: false, review_status: "needs_fix", reviewed_at: null, reviewed_by: null,
        }).in("concept_key", unique);
        if (error) throw error;
      }
      if (imported + updated > 0) {
        const syncResults = [];
        for (const sourceKey of [...new Set(changedSourceKeys)]) {
          syncResults.push(await syncSources(userClient, sourceKey));
        }
        return json(200, { success: true, imported, updated, unchanged, sync: syncResults,
          message: "Sources were saved and synced individually. Changed source questions were disabled and returned to review; unrelated curriculum was not synced." });
      }
      return json(200, { success: true, imported, updated, unchanged,
        message: "The stored source files match the live records; no content was skipped or overwritten." });
    }

    if (action === "update") {
      const sourceId = String(body.sourceId ?? "");
      const content = body.content;
      const markReviewed = body.markReviewed === true;
      if (!sourceId || !content?.strand || !Array.isArray(content.strand.topics)) {
        return json(400, { success: false, error: "A source ID and valid strand.topics JSON are required." });
      }
      const { data: prior, error: priorError } = await admin.from("curriculum_sources").select("*").eq("id", sourceId).single();
      if (priorError || !prior) return json(404, { success: false, error: "Curriculum source not found." });
      if (prior.approval_status === "archived") {
        return json(409, { success: false, error: "Archived curriculum sources cannot be edited through the review workflow." });
      }
      const record = { source_key: prior.source_key, subject_id: prior.subject_id, grade: prior.grade,
        strand_id: prior.strand_id, content };
      validateRecord(record);

      // Review timestamps/status are metadata, not changes to lesson/question meaning.
      // Do not invalidate an approved question bank when only those fields change.
      const contentChanged = stableQuestionContent(prior.content) !== stableQuestionContent(content);
      const priorReviewStatus = String(prior.content?.meta?.status ?? prior.source_metadata?.status ?? "draft");
      const stagedStatus = contentChanged || !markReviewed ? "draft" : priorReviewStatus;
      const stagedMeta = { ...(content.meta ?? {}), status: stagedStatus };
      if (stagedStatus !== "super_admin_reviewed") {
        delete stagedMeta.reviewed_at;
        delete stagedMeta.reviewed_by;
      }
      const stagedContent = { ...content, meta: stagedMeta };
      const stagedSourceMetadata = { ...(prior.source_metadata ?? {}) };
      if (contentChanged || !markReviewed) {
        stagedSourceMetadata.status = "draft";
        delete stagedSourceMetadata.reviewed_at;
        delete stagedSourceMetadata.reviewed_by;
      }
      const nextApprovalStatus = contentChanged || !markReviewed ? "draft" : prior.approval_status;
      const nextPublishedAt = contentChanged || !markReviewed ? null : prior.published_at;
      const savedAt = new Date().toISOString();
      const { error: saveError } = await admin.from("curriculum_sources").update({
        content: stagedContent, source_metadata: stagedSourceMetadata,
        approval_status: nextApprovalStatus, published_at: nextPublishedAt, updated_at: savedAt,
      }).eq("id", sourceId);
      if (saveError) throw saveError;

      let questionBankInvalidated = false;
      if (contentChanged) {
        const keys = [...new Set([...conceptsFor(prior.content), ...conceptsFor(content)].map(c => c.key))];
        if (keys.length) {
          const { error: qError } = await admin.from("question_bank").update({
            is_active: false, review_status: "needs_fix", reviewed_at: null, reviewed_by: null,
          }).in("concept_key", keys);
          if (qError) throw qError;
          questionBankInvalidated = true;
        }
      }

      let sync: any;
      try {
        sync = await syncSources(userClient, prior.source_key);
      } catch (syncError) {
        console.error("Curriculum source saved but scoped sync failed", syncError);
        return json(500, { success: false, saved: true, reviewed: false,
          error: "The lesson content was saved, but its scoped curriculum sync failed. The review status was not advanced; retry the save after checking the sync error." });
      }

      if (markReviewed) {
        const reviewedAt = new Date().toISOString();
        const reviewedContent = {
          ...stagedContent,
          meta: { ...(stagedContent.meta ?? {}), status: "super_admin_reviewed", reviewed_at: reviewedAt, reviewed_by: userData.user.id },
        };
        const reviewedMetadata = {
          ...stagedSourceMetadata, status: "super_admin_reviewed", reviewed_at: reviewedAt, reviewed_by: userData.user.id,
        };
        const { error: reviewError } = await admin.from("curriculum_sources").update({
          content: reviewedContent, source_metadata: reviewedMetadata, updated_at: reviewedAt,
        }).eq("id", sourceId);
        if (reviewError) {
          console.error("Curriculum source saved and synced but review status update failed", reviewError);
          return json(500, { success: false, saved: true, reviewed: false,
            error: "The lesson content was saved and synced, but the Super Admin review status could not be persisted." });
        }
      }

      const { data: readinessContent, error: readinessContentError } = await admin.from("curriculum_sources")
        .select("content").eq("id", sourceId).single();
      if (readinessContentError) throw readinessContentError;
      const readiness = await questionReadiness(admin, readinessContent.content);
      return json(200, {
        success: true, saved: true, reviewed: markReviewed, changed: contentChanged,
        questionBankInvalidated, questionBankReadiness: readiness, sync,
        message: markReviewed
          ? (questionBankInvalidated
            ? "Lesson content was saved, synced and marked reviewed. Because lesson content changed, its affected question bank was returned to review and must pass the approval gate again."
            : "Lesson content was saved, synced and marked reviewed. The existing approved question bank was preserved.")
          : "Lesson content was saved as a draft. Use Save edits & mark reviewed when the review is complete.",
      });
    }

    if (action === "publish") {
      const sourceId = String(body.sourceId ?? "");
      const { data: source, error: sourceError } = await admin.from("curriculum_sources").select("*").eq("id", sourceId).single();
      if (sourceError || !source) return json(404, { success: false, error: "Curriculum source not found." });
      if (source.approval_status === "archived") {
        return json(409, { success: false, error: "Archived curriculum sources cannot be published. Restore the source through the approved administration workflow first." });
      }
      const explicitlyReviewed = source.content?.meta?.status === "super_admin_reviewed"
        && source.source_metadata?.status === "super_admin_reviewed";
      if (!explicitlyReviewed) {
        return json(409, { success: false, error: "Save edits & mark reviewed must complete successfully before publishing this source." });
      }
      const topics = Array.isArray(source.content?.strand?.topics) ? source.content.strand.topics : [];
      const concepts = conceptsFor(source.content);
      const diagnostics = sourceDiagnostics(source.content);
      if (!topics.length || !concepts.length || diagnostics.detailedConcepts !== diagnostics.conceptCount || diagnostics.missingAnswerKeys > 0) {
        return json(422, { success: false, error: "Publication blocked: every concept needs detailed content and every answerable exercise needs a resolved answer key.", diagnostics });
      }
      const readiness = await questionReadiness(admin, source.content);
      if (!readiness.ready) {
        return json(422, { success: false, error: "Publication blocked: every concept needs 10 approved questions, including at least 3 at each difficulty tier.", questionBankReadiness: readiness, diagnostics });
      }

      const previousApprovalStatus = source.approval_status;
      const previousPublishedAt = source.published_at;
      const publishedAt = new Date().toISOString();
      const { error: updateError } = await admin.from("curriculum_sources").update({
        approval_status: "approved", published_at: publishedAt, updated_at: publishedAt,
      }).eq("id", sourceId);
      if (updateError) throw updateError;

      let sync: any;
      try {
        // sync_curriculum_from_sources is source-key scoped and subject agnostic;
        // it applies the existing database question-bank gate for this source only.
        sync = await syncSources(userClient, source.source_key);
      } catch (syncError) {
        await admin.from("curriculum_sources").update({
          approval_status: previousApprovalStatus, published_at: previousPublishedAt, updated_at: new Date().toISOString(),
        }).eq("id", sourceId);
        try { await syncSources(userClient, source.source_key); } catch (rollbackError) {
          console.error("Curriculum publish rollback sync failed", rollbackError);
        }
        console.error("Curriculum source publish sync failed", syncError);
        return json(500, { success: false, error: "Publication sync failed. The source approval state was restored; check the curriculum sync logs." });
      }

      const { data: units, error: unitsError } = await admin.from("curriculum_units")
        .select("id,topic_key,is_published").eq("source_key", source.source_key).eq("is_published", true);
      if (unitsError) {
        const { error: rollbackError } = await admin.from("curriculum_sources").update({
          approval_status: previousApprovalStatus, published_at: previousPublishedAt, updated_at: new Date().toISOString(),
        }).eq("id", sourceId);
        if (rollbackError) console.error("Curriculum publish state rollback failed", rollbackError);
        try { await syncSources(userClient, source.source_key); } catch (rollbackSyncError) {
          console.error("Curriculum publish verification rollback sync failed", rollbackSyncError);
        }
        console.error("Unable to verify published curriculum units", unitsError);
        return json(500, { success: false, error: "The source was not confirmed published because its topic-unit verification query failed. Its prior approval state was restored where possible." });
      }
      const expectedTopicKeys = topics.map((topic: any) => String(topic?.id ?? "")).filter(Boolean);
      const publishedTopicKeys = new Set((units ?? []).map((unit: any) => unit.topic_key));
      const allTopicsPublished = expectedTopicKeys.length === topics.length
        && (units ?? []).length === topics.length
        && expectedTopicKeys.every((key: string) => publishedTopicKeys.has(key));
      if (!allTopicsPublished) {
        const { error: rollbackError } = await admin.from("curriculum_sources").update({
          approval_status: previousApprovalStatus, published_at: previousPublishedAt, updated_at: new Date().toISOString(),
        }).eq("id", sourceId);
        if (rollbackError) console.error("Curriculum publish state rollback failed", rollbackError);
        try { await syncSources(userClient, source.source_key); } catch (rollbackSyncError) {
          console.error("Curriculum publish rollback sync failed", rollbackSyncError);
        }
        return json(422, { success: false, error: "The database publish gate withheld one or more expected topic units. The source approval state was restored where possible.", sync });
      }
      return json(200, {
        success: true, sourceId, sourceKey: source.source_key, publishedUnits: units.length,
        topicKeys: expectedTopicKeys, sync, questionBankReadiness: readiness,
        message: "The explicitly reviewed source and all its topic units are published. Assessment access remains subject to the same approved question-bank gate.",
      });
    }

    if (action === "sync") {
      const sourceKey = typeof body.sourceKey === "string" && body.sourceKey.trim() ? body.sourceKey.trim() : undefined;
      const result = await syncSources(userClient, sourceKey);
      return json(200, { ...result, success: result?.success === true, stored: true, sourceOfTruth: "curriculum_sources", scope: sourceKey ?? "all" });
    }
    return json(400, { success: false, error: "Unsupported curriculum action." });
  } catch (error) {
    console.error("Curriculum management failed", error);
    return json(500, { success: false, error: "Curriculum management failed. Check source diagnostics and retry." });
  }
}
