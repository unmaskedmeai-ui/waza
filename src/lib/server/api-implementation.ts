import 'server-only';
import { registerApiRoute, type ApiAuthContext } from './api-registry';
import { createClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';
import { GoogleGenAI } from '@google/genai';



// Vercel environment variable names are case-sensitive. Support the legacy key name
// already present in this project's production environment while standardizing on GEMINI_API_KEY.
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || process.env.Gemini_API_key || '';



// The repository has no generated Database type yet; keep the service client untyped until one is added.
let serviceSupabase: any = null;

function getServiceSupabase() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) return null;
  if (!serviceSupabase) {
    serviceSupabase = createClient(url, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return serviceSupabase;
}

registerApiRoute('GET', '/api/meet/learners', ['teacher', 'admin', 'super_admin'], async (req, res) => {
  try {
    const grade = Number(req.query.grade);
    if (!Number.isInteger(grade) || grade < 7 || grade > 9) {
      return res.status(400).json({ error: 'Choose Grade 7, 8, or 9.' });
    }

    const db = getServiceSupabase();
    if (!db) {
      return res.status(503).json({ error: 'Secure learner-directory access is not configured.' });
    }

    let query = db
      .from('profiles')
      .select('id,full_name,email,grade,stream')
      .eq('role', 'learner')
      .eq('grade', grade)
      .eq('is_active', true)
      .order('full_name', { ascending: true });

    // Learners are not assigned to individual schools in this product.
    // Staff may schedule for any active learner in the selected grade.

    const { data, error } = await query;
    if (error) {
      console.error('[meet-class-roster] learner query failed', { code: error.code, message: error.message });
      return res.status(503).json({ error: 'Could not load the active learner roster. Please retry or contact an administrator.' });
    }

    return res.json({
      learners: (data || []).map((learner: any) => ({
        id: String(learner.id),
        full_name: String(learner.full_name || 'Learner'),
        email: String(learner.email || ''),
        grade: Number(learner.grade || grade),
        stream: learner.stream || null,
      })),
    });
  } catch (error: any) {
    console.error('[meet-class-roster] unexpected failure', { message: error?.message || String(error) });
    return res.status(500).json({ error: 'Unexpected error while loading the class roster.' });
  }
});

registerApiRoute('PATCH', '/api/admin/learners/:learnerId/extend-subscription', ['admin', 'super_admin'], async (req, res) => {
  try {
    const auth = (req as any).authContext as ApiAuthContext;
    const learnerId = String(req.params.learnerId || '').trim();
    const input = req.body || {};
    const daysToAdd = Number(input.daysToAdd);
    if (!learnerId || !Number.isInteger(daysToAdd) || daysToAdd < 0 || daysToAdd > 3650) {
      return res.status(400).json({ error: 'Enter a whole number of days to add from 0 to 3650.' });
    }
    const db = getServiceSupabase();
    if (!db) return res.status(503).json({ error: 'Secure database access is not configured. Check SUPABASE_SERVICE_ROLE_KEY in the production environment.' });
    const profile = input.profile && typeof input.profile === 'object' ? input.profile : {};
    const safeProfile = {
      name: typeof profile.name === 'string' ? profile.name.trim().slice(0, 180) : undefined,
      admissionNo: typeof profile.admissionNo === 'string' ? profile.admissionNo.trim().slice(0, 80) : undefined,
      grade: profile.grade,
      stream: typeof profile.stream === 'string' ? profile.stream.trim().slice(0, 80) : undefined,
      schoolName: typeof profile.schoolName === 'string' ? profile.schoolName.trim().slice(0, 180) : undefined,
      guardianName: typeof profile.guardianName === 'string' ? profile.guardianName.trim().slice(0, 180) : undefined,
      guardianPhone: typeof profile.guardianPhone === 'string' ? profile.guardianPhone.trim().slice(0, 40) : undefined,
    };
    if (safeProfile.name !== undefined && (!safeProfile.name || !Number.isInteger(Number(safeProfile.grade)) || Number(safeProfile.grade) < 7 || Number(safeProfile.grade) > 9)) {
      return res.status(400).json({ error: 'A valid learner name and Grade 7–9 are required when saving profile details.' });
    }
    const { data, error } = await db.rpc('extend_learner_subscription', {
      p_learner_id: learnerId,
      p_days_to_add: daysToAdd,
      p_profile: safeProfile,
      p_actor_id: auth.userId,
    });
    if (error) {
      console.error('[learner-subscription-extension] RPC failed', { learnerId, code: error.code, message: error.message });
      const notFound = /LEARNER_NOT_FOUND/i.test(error.message || '');
      const invalidDays = /DAYS_TO_ADD_OUT_OF_RANGE/i.test(error.message || '');
      return res.status(notFound ? 404 : invalidDays ? 400 : 503).json({
        error: notFound ? 'Learner record not found.' : invalidDays ? 'Days to add must be between 0 and 3650.' : 'Subscription extension could not be saved. Verify the database migration and production service-role configuration.',
        code: error.code || (notFound ? 'LEARNER_NOT_FOUND' : invalidDays ? 'INVALID_DAYS' : 'EXTENSION_FAILED'),
      });
    }
    const learner = Array.isArray(data) ? data[0] : data;
    if (!learner || learner.id !== learnerId) {
      return res.status(503).json({ error: 'The database did not confirm the learner subscription update.' });
    }
    return res.json({ learner });
  } catch (error: any) {
    console.error('[learner-subscription-extension] unexpected failure', { message: error?.message || String(error) });
    return res.status(500).json({ error: 'Unexpected server error while extending learner access.' });
  }
});

registerApiRoute('POST', '/api/curriculum/generated-drafts', ['teacher', 'admin', 'super_admin'], async (req, res) => {
  try {
    const { lesson, questions = [], subject, grade, strand, sourceUrl, sourceTitle } = req.body || {};
    const safeGrade = Number(grade);
    if (!lesson || typeof lesson.title !== 'string' || !Array.isArray(lesson.cards)
      || !['mathematics', 'pre_technical', 'integrated_science'].includes(String(subject))
      || !Number.isInteger(safeGrade) || safeGrade < 7 || safeGrade > 9 || !String(strand || '').trim()) {
      return res.status(400).json({ error: 'Generated lesson is missing required learning area, grade, strand, or lesson content.' });
    }
    const db = getServiceSupabase();
    if (!db) return res.status(503).json({ error: 'Secure database access is not configured.' });
    const slug = String(strand).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'topic';
    const conceptId = String(lesson.conceptId || lesson.id || ('ai-' + randomUUID())).slice(0, 160);
    const blocks: any[] = [];
    for (const card of lesson.cards) {
      if (card?.type === 'explanation' || card?.type === 'diagram') {
        blocks.push({ id: String(card.id || randomUUID()), type: 'explanation', title: String(card.title || 'Lesson notes'), content: String(card.content || '') });
      } else if (card?.type === 'worked_example') {
        blocks.push({ id: String(card.id || randomUUID()), type: 'examples', items: [{
          id: String(card.id || randomUUID()), question: String(card.content || card.title || ''),
          solution: Array.isArray(card.workedSteps) ? card.workedSteps : [String(card.content || '')],
          answer: Array.isArray(card.workedSteps) ? String(card.workedSteps[card.workedSteps.length - 1] || '') : String(card.content || ''),
        }] });
      } else if (card?.type === 'check' && card.checkQuestion) {
        const q = card.checkQuestion;
        blocks.push({ id: String(card.id || randomUUID()), type: 'practice', items: [{
          id: String(card.id || randomUUID()), stem: String(q.stem || card.content || ''),
          questionType: 'multiple_choice', options: Array.isArray(q.options) ? q.options.map((text: string, index: number) => ({ id: String.fromCharCode(97 + index), text: String(text) })) : [],
          correctOptionId: String.fromCharCode(97 + Math.max(0, Number(q.correctIndex) || 0)),
          answer: String((q.options || [])[Number(q.correctIndex) || 0] || ''),
          explanation: String(q.explanation || ''), hint: String(q.hint || ''), difficulty: 2,
        }] });
      }
    }
    if (Array.isArray(questions) && questions.length) {
      blocks.push({ id: 'generated-practice-' + randomUUID(), type: 'practice', items: questions.map((q: any, index: number) => ({
        id: String(q.id || ('q-' + randomUUID())), stem: String(q.stem || ''),
        questionType: 'multiple_choice',
        options: Array.isArray(q.options) ? q.options : [],
        correctOptionId: String(q.correctOptionId || ''),
        answer: String((Array.isArray(q.options) ? q.options.find((option: any) => option.id === q.correctOptionId)?.text : '') || ''),
        explanation: String(q.explanation || ''), hint: String(q.hint || ''),
        difficulty: Math.min(5, Math.max(1, Number(q.difficulty) || 2)),
        order: index + 1,
      })) });
    }
    const content = {
      meta: { schema_version: '1.0', status: 'draft', generated_by: 'Waza AI', source_url: String(sourceUrl || ''), source_title: String(sourceTitle || ''), generated_at: new Date().toISOString() },
      strand: { id: 'ai-' + slug, title: String(strand).slice(0, 240), grade: safeGrade, topics: [{
        id: 'ai-topic-' + slug, title: String(strand).slice(0, 240), order: 1, concepts: [{
          id: conceptId, title: String(lesson.title).slice(0, 240), summary: String(lesson.introduction || ''),
          description: Array.isArray(lesson.objectives) ? lesson.objectives.join(' ') : '',
          blocks,
        }],
      }] },
    };
    const sourceKey = 'ai-draft-' + safeGrade + '-' + String(subject) + '-' + slug + '-' + Date.now();
    const { data, error } = await db.from('curriculum_sources').insert({
      source_key: sourceKey,
      title: 'AI draft — Grade ' + safeGrade + ' ' + String(subject) + ' — ' + String(strand).slice(0, 180),
      subject_id: String(subject), grade: safeGrade, strand_id: 'ai-' + slug,
      schema_version: '1.0', source_metadata: content.meta, content,
      approval_status: 'draft', published_at: null,
    }).select('id,source_key,title,approval_status').single();
    if (error || !data) {
      console.error('Generated curriculum draft insert failed:', error?.message);
      return res.status(503).json({ error: 'The lesson was generated but could not be saved as a curriculum draft.' });
    }
    return res.status(201).json({ saved: true, source: data, reviewRequired: true });
  } catch (error: any) {
    console.error('Generated curriculum draft save failed:', error?.message);
    return res.status(500).json({ error: 'Unable to save generated curriculum draft.' });
  }
});

registerApiRoute('PATCH', '/api/curriculum/lessons/:lessonId', ['teacher', 'admin', 'super_admin'], async (req, res) => {
  try {
    const lessonId = String(req.params.lessonId || '');
    const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 240) : '';
    const introduction = typeof req.body?.introduction === 'string' ? req.body.introduction.slice(0, 12000) : '';
    const teacherNotes = typeof req.body?.teacherNotes === 'string' ? req.body.teacherNotes.slice(0, 12000) : '';
    if (!lessonId || !title) return res.status(400).json({ error: 'A lesson ID and title are required.' });
    const db = getServiceSupabase();
    if (!db) return res.status(503).json({ error: 'Secure database access is not configured.' });
    const { data: sources, error: listError } = await db.from('curriculum_sources')
      .select('id, content, grade, approval_status').in('grade', [7, 8, 9]);
    if (listError) return res.status(503).json({ error: 'Unable to load curriculum sources.' });
    for (const source of sources || []) {
      const content = source.content && typeof source.content === 'object' ? structuredClone(source.content) : null;
      const topics = Array.isArray(content?.strand?.topics) ? content.strand.topics : [];
      let found = false;
      for (const topic of topics) {
        const concepts = Array.isArray(topic.concepts) ? topic.concepts : [];
        const concept = concepts.find((item: any) => String(item.id || '') === lessonId);
        if (!concept) continue;
        concept.title = title;
        concept.summary = introduction;
        concept.teacher_notes = teacherNotes;
        if (!Array.isArray(concept.blocks)) concept.blocks = [];
        let explanation = concept.blocks.find((block: any) => String(block.type || '').toLowerCase() === 'explanation');
        if (explanation) {
          explanation.content = introduction;
          explanation.teacher_notes = teacherNotes;
        } else if (introduction) {
          concept.blocks.unshift({ id: lessonId + '-teacher-edited-notes', type: 'explanation', title: 'Lesson notes', content: introduction, teacher_notes: teacherNotes });
        }
        found = true;
        break;
      }
      if (!found) continue;
      const { error: saveError } = await db.from('curriculum_sources').update({
        content,
        updated_at: new Date().toISOString(),
      }).eq('id', source.id);
      if (saveError) return res.status(503).json({ error: 'Lesson edits could not be saved.' });
      return res.json({ saved: true, sourceId: source.id, lessonId });
    }
    return res.status(404).json({ error: 'This lesson is not linked to an editable curriculum source.' });
  } catch (error: any) {
    console.error('Curriculum lesson edit failed:', error?.message);
    return res.status(500).json({ error: 'Lesson edit failed unexpectedly.' });
  }
});

// Super Admin curriculum API uses verified server-side permissions instead of browser-side table writes.
registerApiRoute('GET', '/api/curriculum/published', ['learner', 'teacher', 'admin', 'super_admin'], async (_req, res) => {
  const db = getServiceSupabase();
  if (!db) return res.status(503).json({ error: 'Secure database access is not configured.' });
  const { data, error } = await db.from('curriculum_sources')
    .select('id,source_key,title,subject_id,grade,strand_id,source_metadata,content,approval_status,published_at,updated_at')
    .eq('approval_status', 'approved').not('published_at', 'is', null)
    .order('grade', { ascending: true }).order('strand_id', { ascending: true });
  if (error) return res.status(503).json({ error: 'Unable to load published curriculum.' });
  return res.json({ sources: data || [] });
});

registerApiRoute('GET', '/api/admin/curriculum/sources', ['super_admin'], async (_req, res) => {
  const db = getServiceSupabase();
  if (!db) return res.status(503).json({ error: 'Secure database access is not configured.' });
  const { data, error } = await db.from('curriculum_sources')
    .select('id,source_key,title,subject_id,grade,strand_id,schema_version,source_metadata,content,approval_status,published_at,updated_at')
    .order('grade', { ascending: true }).order('strand_id', { ascending: true });
  if (error) return res.status(503).json({ error: 'Unable to load curriculum sources.' });
  return res.json({ sources: data || [] });
});

registerApiRoute('POST', '/api/admin/curriculum/sources/import', ['super_admin'], async (req, res) => {
  const db = getServiceSupabase();
  if (!db) return res.status(503).json({ error: 'Secure database access is not configured.' });
  const records = Array.isArray(req.body?.records) ? req.body.records : [];
  if (!records.length || records.length > 8) return res.status(400).json({ error: 'Provide one to eight curriculum source records.' });
  for (const record of records) {
    if (record?.subject_id !== 'mathematics' || Number(record?.grade) !== 7
      || !String(record?.source_key || '').startsWith('grade-7-mathematics-')
      || !record?.content?.strand?.id || !Array.isArray(record?.content?.strand?.topics)) {
      return res.status(400).json({ error: 'Only validated Grade 7 Mathematics source records can be imported here.' });
    }
  }
  const { data: existing, error: lookupError } = await db.from('curriculum_sources').select('source_key');
  if (lookupError) return res.status(503).json({ error: 'Unable to check existing curriculum records.' });
  const existingKeys = new Set((existing || []).map((row: any) => row.source_key));
  const missing = records.filter((record: any) => !existingKeys.has(record.source_key)).map((record: any) => ({
    source_key: record.source_key, title: record.title, subject_id: 'mathematics', grade: 7,
    strand_id: record.strand_id, schema_version: String(record.schema_version || '1.0'),
    source_metadata: record.source_metadata || {}, content: record.content,
    approval_status: 'draft', published_at: null,
  }));
  if (!missing.length) return res.json({ imported: 0, existing: records.length });
  const { data, error } = await db.from('curriculum_sources').insert(missing).select('id,source_key');
  if (error) return res.status(503).json({ error: 'Curriculum sources could not be imported.' });
  return res.status(201).json({ imported: data?.length || 0, sources: data || [] });
});

registerApiRoute('PATCH', '/api/admin/curriculum/sources/:sourceId', ['super_admin'], async (req, res) => {
  const db = getServiceSupabase();
  if (!db) return res.status(503).json({ error: 'Secure database access is not configured.' });
  const sourceId = String(req.params.sourceId || '');
  const { data: current, error: lookupError } = await db.from('curriculum_sources')
    .select('id,content,source_metadata,approval_status').eq('id', sourceId).maybeSingle();
  if (lookupError) return res.status(503).json({ error: 'Unable to load the selected curriculum source.' });
  if (!current) return res.status(404).json({ error: 'Curriculum source not found.' });
  const updates: any = { updated_at: new Date().toISOString() };
  if (req.body?.content && typeof req.body.content === 'object') {
    const content = req.body.content;
    if (!content.strand || !Array.isArray(content.strand.topics)) return res.status(400).json({ error: 'Source JSON must contain strand.topics.' });
    content.meta = { ...(content.meta || {}), status: 'reviewed', reviewed_at: new Date().toISOString() };
    updates.content = content;
    updates.source_metadata = { ...(current.source_metadata || {}), status: 'reviewed', reviewed_at: new Date().toISOString() };
  }
  if (req.body?.publish === true) {
    const content = updates.content || current.content;
    const topics = Array.isArray(content?.strand?.topics) ? content.strand.topics : [];
    const concepts = topics.flatMap((topic: any) => Array.isArray(topic.concepts) ? topic.concepts : []);
    const extractionStatus = String(content?.meta?.status || current.source_metadata?.status || '').toLowerCase();
    const incomplete = concepts.length === 0 || concepts.some((concept: any) => !Array.isArray(concept.blocks) || concept.blocks.length === 0);
    const hasMissingUnflaggedAnswer = (item: any) => {
      const parts = Array.isArray(item?.parts) ? item.parts : [];
      const hasFigureData = (Array.isArray(item?.figures) && item.figures.length > 0)
        || (Array.isArray(item?.solution_figures) && item.solution_figures.length > 0)
        || (Array.isArray(item?.tables) && item.tables.length > 0)
        || (Array.isArray(item?.question_tables) && item.question_tables.length > 0)
        || parts.some((part: any) => (Array.isArray(part?.figures) && part.figures.length > 0) || (Array.isArray(part?.tables) && part.tables.length > 0));
      const unresolved = item?.needs_review === true || item?.review_status === 'needs_source_clarification'
        || (item?.needs_figure === true && !hasFigureData);
      if (unresolved) return false;
      const answer = item?.answer ?? item?.correct_answer ?? item?.correctAnswer;
      const answerText = answer == null ? '' : String(answer).trim().toLowerCase();
      const optionHasKey = Array.isArray(item?.options) && (
        item.options.some((option: any) => option?.id != null && String(option.id).trim().toLowerCase() === String(item?.correctOptionId || '').trim().toLowerCase())
        || (answerText && item.options.some((option: any) => String(option?.id ?? '').trim().toLowerCase() === answerText || String(option?.text ?? option?.value ?? option).trim().toLowerCase() === answerText))
      );
      const partsAnswered = parts.length > 0 && parts.every((part: any) => part?.answer != null && String(part.answer).trim() !== '');
      return !answerText && !optionHasKey && !partsAnswered;
    };
    const missingAnswers = topics.some((topic: any) => (Array.isArray(topic.concepts) ? topic.concepts : []).some((concept: any) =>
      (Array.isArray(concept.blocks) ? concept.blocks : []).some((block: any) =>
        (Array.isArray(block.items) ? block.items : []).some(hasMissingUnflaggedAnswer)
      )
    ));
    if (incomplete || missingAnswers || extractionStatus.includes('draft') || extractionStatus.includes('review-in-progress')) {
      return res.status(409).json({ error: 'Publishing blocked: review the source, ensure every concept has detailed content and every question has an answer key.' });
    }
    updates.approval_status = 'approved';
    updates.published_at = new Date().toISOString();
  }
  if (req.body?.publish === false) {
    updates.approval_status = 'draft';
    updates.published_at = null;
  }
  const { data, error } = await db.from('curriculum_sources').update(updates).eq('id', sourceId)
    .select('id,source_key,title,approval_status,published_at,updated_at').single();
  if (error || !data) return res.status(503).json({ error: 'Curriculum source could not be saved.' });
  return res.json({ source: data, saved: true });
});

registerApiRoute('GET', '/api/health', [], (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({ ok: true, service: 'elimu-test-waza-api' });
});


// In-memory store for tracking M-Pesa transactions and callbacks
interface TransactionRecord {
  checkoutRequestId: string;
  merchantRequestId: string;
  phoneNumber: string;
  amount: number;
  status: 'PENDING' | 'COMPLETED' | 'FAILED';
  mpesaReceiptNumber?: string;
  resultDesc?: string;
  timestamp: string;
  isSandboxSimulated?: boolean;
  userId: string;
  schoolId: string | null;
}

const transactions: Record<string, TransactionRecord> = {};
let latestCallback: any = null;
const callbackHistory: any[] = [];

// Helper: Check if genuine Daraja credentials are provided
function hasRealDarajaCredentials(key?: string, secret?: string): boolean {
  if (!key || !secret) return false;
  const k = key.trim();
  const s = secret.trim();
  if (
    !k ||
    !s ||
    k === 'dGhpcyBpcyBhIHNhbXBsZSBjb25zdW1lciBrZXk=' ||
    k.includes('sample') ||
    s.includes('sample') ||
    k.length < 15
  ) {
    return false;
  }
  return true;
}

// In-memory OAuth Token Cache (avoids hitting Safaricom rate limits / WAF on polling)
let cachedDarajaToken: { token: string; expiresAt: number } | null = null;

// Helper: Obtain Daraja OAuth Access Token
async function getDarajaToken(consumerKey: string, consumerSecret: string, environment: string) {
  if (!hasRealDarajaCredentials(consumerKey, consumerSecret)) {
    throw new Error('No valid Daraja credentials configured (sandbox simulation mode).');
  }

  // Use cached token if valid (with 5-minute buffer)
  const now = Date.now();
  if (cachedDarajaToken && cachedDarajaToken.expiresAt > now + 300000) {
    return cachedDarajaToken.token;
  }

  const auth = Buffer.from(`${consumerKey.trim()}:${consumerSecret.trim()}`).toString('base64');
  const baseUrl = environment === 'production'
    ? 'https://api.safaricom.co.ke'
    : 'https://sandbox.safaricom.co.ke';

  const res = await fetch(`${baseUrl}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: {
      Authorization: `Basic ${auth}`,
    },
  });

  if (!res.ok) {
    const errText = await res.text();
    const cleanErr = errText.length > 80 ? `${errText.slice(0, 80)}...` : errText;
    throw new Error(`Daraja OAuth Auth Failed (${res.status}): ${cleanErr}`);
  }

  const data = (await res.json()) as any;
  const expiresIn = Number(data.expires_in) || 3599;
  cachedDarajaToken = {
    token: data.access_token,
    expiresAt: now + expiresIn * 1000,
  };
  return data.access_token;
}


// 1. STK Push Initiate API Endpoint
registerApiRoute('POST', '/api/mpesa/stkpush', ['learner', 'admin', 'super_admin'], async (req, res) => {
  const authContext = (req as any).authContext as ApiAuthContext;
  const db = getServiceSupabase();
  // Vercel functions are stateless. Never initiate a charge unless the durable ledger is available.
  if (!db) {
    return res.status(503).json({ success: false, error: 'Payments are disabled until SUPABASE_SERVICE_ROLE_KEY is configured server-side for durable transaction storage.' });
  }

  try {
    const { phoneNumber, amount, accountReference = 'WazaTuition' } = req.body;
    const consumerKey = process.env.DARAJA_CONSUMER_KEY;
    const consumerSecret = process.env.DARAJA_CONSUMER_SECRET;
    const shortCode = process.env.DARAJA_SHORTCODE;
    const passkey = process.env.DARAJA_PASSKEY;
    const environment = process.env.DARAJA_ENV || 'sandbox';

    if (!phoneNumber || !Number.isFinite(Number(amount)) || Number(amount) < 1 || Number(amount) > 150000) {
      return res.status(400).json({ success: false, error: 'A valid Kenyan phone number and an amount between KSh 1 and KSh 150,000 are required.' });
    }
    if (!shortCode || !passkey || !consumerKey || !consumerSecret || !hasRealDarajaCredentials(consumerKey, consumerSecret)) {
      return res.status(503).json({ success: false, error: 'Valid server-side Daraja credentials (consumer key, secret, shortcode and passkey) are required.' });
    }

    let formattedPhone = String(phoneNumber).replace(/\s+/g, '').replace(/[^0-9]/g, '');
    if (formattedPhone.startsWith('0')) formattedPhone = '254' + formattedPhone.slice(1);
    else if (formattedPhone.startsWith('7') || formattedPhone.startsWith('1')) formattedPhone = '254' + formattedPhone;
    if (!/^254[17]\d{8}$/.test(formattedPhone)) {
      return res.status(400).json({ success: false, error: 'Enter a valid Kenyan mobile number in 07xx, 01xx, or 2547xx format.' });
    }

    const callbackUrl = process.env.DARAJA_CALLBACK_URL;
    if (!callbackUrl || !callbackUrl.startsWith('https://')) {
      return res.status(503).json({ success: false, error: 'A valid HTTPS DARAJA_CALLBACK_URL must be configured on the server.' });
    }

    // Reserve a durable ledger row before contacting Safaricom.
    const intentId = randomUUID();
    const { error: reserveError } = await db.from('mpesa_transactions').insert({
      checkout_request_id: 'pending-' + intentId,
      phone_number: formattedPhone,
      amount: Math.round(Number(amount)),
      learner_id: authContext.userId,
      status: 'PENDING',
      days_credited: 30,
      result_desc: 'Payment initiated; awaiting Safaricom confirmation.',
    });
    if (reserveError) {
      console.error('Unable to reserve M-Pesa transaction:', reserveError.message);
      return res.status(503).json({ success: false, error: 'Unable to create a durable payment record. No payment was initiated.' });
    }

    const date = new Date();
    const timestamp = date.getFullYear().toString() +
      (date.getMonth() + 1).toString().padStart(2, '0') +
      date.getDate().toString().padStart(2, '0') +
      date.getHours().toString().padStart(2, '0') +
      date.getMinutes().toString().padStart(2, '0') +
      date.getSeconds().toString().padStart(2, '0');
    const password = Buffer.from(shortCode + passkey + timestamp).toString('base64');
    const baseUrl = environment === 'production' ? 'https://api.safaricom.co.ke' : 'https://sandbox.safaricom.co.ke';

    try {
      const token = await getDarajaToken(consumerKey, consumerSecret, environment);
      const stkRes = await fetch(baseUrl + '/mpesa/stkpush/v1/processrequest', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          BusinessShortCode: shortCode,
          Password: password,
          Timestamp: timestamp,
          TransactionType: 'CustomerPayBillOnline',
          Amount: Math.round(Number(amount)),
          PartyA: formattedPhone,
          PartyB: shortCode,
          PhoneNumber: formattedPhone,
          CallBackURL: callbackUrl,
          AccountReference: String(accountReference).slice(0, 12),
          TransactionDesc: 'WazaSchool tuition payment',
        }),
      });
      const stkData = await stkRes.json() as any;
      if (!stkRes.ok || stkData.ResponseCode !== '0' || !stkData.CheckoutRequestID || !stkData.MerchantRequestID) {
        await db.from('mpesa_transactions').update({
          status: 'FAILED',
          result_desc: String(stkData.errorMessage || stkData.ResponseDescription || 'Safaricom rejected the STK request.').slice(0, 500),
        }).eq('checkout_request_id', 'pending-' + intentId);
        return res.status(502).json({ success: false, error: stkData.errorMessage || stkData.ResponseDescription || 'Safaricom rejected the payment request.' });
      }

      const { error: updateError } = await db.from('mpesa_transactions').update({
        checkout_request_id: stkData.CheckoutRequestID,
        merchant_request_id: stkData.MerchantRequestID,
        result_desc: 'STK prompt sent; awaiting payment confirmation.',
      }).eq('checkout_request_id', 'pending-' + intentId);
      if (updateError) {
        console.error('Unable to persist Safaricom request IDs:', updateError.message);
        return res.status(503).json({ success: false, error: 'Safaricom accepted the prompt but the durable ledger update failed. Contact support before retrying.' });
      }

      return res.status(200).json({
        success: true,
        checkoutRequestId: stkData.CheckoutRequestID,
        merchantRequestId: stkData.MerchantRequestID,
        message: 'STK prompt sent. Payment will be confirmed only after Safaricom verification.',
      });
    } catch (error: any) {
      await db.from('mpesa_transactions').update({
        status: 'FAILED',
        result_desc: String(error?.message || 'Daraja request failed.').slice(0, 500),
      }).eq('checkout_request_id', 'pending-' + intentId);
      throw error;
    }
  } catch (error: any) {
    console.error('M-Pesa STK initiation failed:', error?.message || 'unknown error');
    return res.status(502).json({ success: false, error: 'Unable to initiate M-Pesa payment. Please try again later.' });
  }
});

// 2. Daraja Callback Webhook Endpoint
registerApiRoute('POST', '/api/mpesa/callback', [], async (req, res) => {
  try {
    const db = getServiceSupabase();
    const callbackData = req.body?.Body?.stkCallback;
    if (db && callbackData?.CheckoutRequestID) {
      const resultCode = Number(callbackData.ResultCode);
      const items = Array.isArray(callbackData.CallbackMetadata?.Item) ? callbackData.CallbackMetadata.Item : [];
      const receiptItem = items.find((item: any) => item.Name === 'MpesaReceiptNumber');
      const receipt = receiptItem?.Value ? String(receiptItem.Value) : null;
      const update: Record<string, unknown> = {
        raw_callback: req.body,
        result_desc: String(callbackData.ResultDesc || 'Safaricom callback received.').slice(0, 500),
      };
      if (resultCode !== 0) {
        update.status = 'FAILED';
      } else if (receipt) {
        // Do not set COMPLETED from a public callback alone; the query route verifies with Daraja.
        update.mpesa_receipt_number = receipt;
        update.status = 'PENDING';
      }
      await db.from('mpesa_transactions').update(update).eq('checkout_request_id', String(callbackData.CheckoutRequestID));
    }
    return res.json({ ResultCode: 0, ResultDesc: 'Accepted' });
  } catch (error: any) {
    console.error('M-Pesa callback persistence error:', error?.message || 'unknown error');
    return res.status(500).json({ ResultCode: 1, ResultDesc: 'Callback could not be persisted.' });
  }
});

// 3. Query Transaction Status Endpoint
registerApiRoute('GET', '/api/mpesa/query/:checkoutRequestId', ['learner', 'admin', 'super_admin'], async (req, res) => {
  const authContext = (req as any).authContext as ApiAuthContext;
  const db = getServiceSupabase();
  if (!db) return res.status(503).json({ success: false, error: 'Durable payment storage is not configured.' });

  try {
    const checkoutRequestId = String(req.params.checkoutRequestId);
    const { data: tx, error: txError } = await db.from('mpesa_transactions')
      .select('*')
      .eq('checkout_request_id', checkoutRequestId)
      .maybeSingle();
    if (txError || !tx) return res.status(404).json({ success: false, status: 'NOT_FOUND' });

    if (tx.learner_id !== authContext.userId && !['admin', 'super_admin'].includes(authContext.role)) {
      return res.status(403).json({ success: false, error: 'You are not authorized to view this transaction.' });
    }

    if (tx.status === 'COMPLETED' || tx.status === 'FAILED') {
      return res.json({ success: true, status: tx.status, mpesaReceiptNumber: tx.mpesa_receipt_number, resultDesc: tx.result_desc });
    }

    const consumerKey = process.env.DARAJA_CONSUMER_KEY;
    const consumerSecret = process.env.DARAJA_CONSUMER_SECRET;
    const shortCode = process.env.DARAJA_SHORTCODE;
    const passkey = process.env.DARAJA_PASSKEY;
    const environment = process.env.DARAJA_ENV || 'sandbox';
    if (!shortCode || !passkey || !hasRealDarajaCredentials(consumerKey, consumerSecret)) {
      return res.status(503).json({ success: false, status: 'PENDING', error: 'Daraja verification is not configured.' });
    }

    const token = await getDarajaToken(consumerKey!, consumerSecret!, environment);
    const date = new Date();
    const timestamp = date.getFullYear().toString() +
      (date.getMonth() + 1).toString().padStart(2, '0') +
      date.getDate().toString().padStart(2, '0') +
      date.getHours().toString().padStart(2, '0') +
      date.getMinutes().toString().padStart(2, '0') +
      date.getSeconds().toString().padStart(2, '0');
    const password = Buffer.from(shortCode + passkey + timestamp).toString('base64');
    const baseUrl = environment === 'production' ? 'https://api.safaricom.co.ke' : 'https://sandbox.safaricom.co.ke';
    const queryRes = await fetch(baseUrl + '/mpesa/stkpushquery/v1/query', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        BusinessShortCode: shortCode,
        Password: password,
        Timestamp: timestamp,
        CheckoutRequestID: checkoutRequestId,
      }),
    });

    const queryData = await queryRes.json() as any;
    if (!queryRes.ok) return res.status(502).json({ success: false, status: 'PENDING', error: 'Unable to verify payment with Safaricom.' });

    if (queryData.ResultCode === '0' || queryData.ResultCode === 0) {
      if (!tx.mpesa_receipt_number) {
        return res.json({ success: true, status: 'PENDING', resultDesc: 'Waiting for the Safaricom receipt callback.' });
      }
      const { data: settlement, error: settlementError } = await db.rpc('complete_mpesa_transaction', {
        p_checkout_request_id: checkoutRequestId,
      });
      if (settlementError || !settlement || settlement.length === 0) {
        console.error('Atomic M-Pesa settlement failed:', settlementError?.message || 'no settlement row');
        return res.status(503).json({ success: false, status: 'PENDING', error: 'Payment was verified but could not be safely settled. Contact support; do not retry payment.' });
      }
      const settled = settlement[0];
      return res.json({
        success: true,
        status: settled.settled_status,
        mpesaReceiptNumber: settled.receipt_number,
        resultDesc: queryData.ResultDesc || 'Safaricom confirmed payment.',
      });
    }

    if (queryData.ResultCode !== undefined && queryData.ResultCode !== null && String(queryData.ResultCode) !== '') {
      const { error: updateError } = await db.from('mpesa_transactions').update({
        status: 'FAILED',
        result_desc: String(queryData.ResultDesc || queryData.errorMessage || 'Safaricom reported payment failure.').slice(0, 500),
      }).eq('checkout_request_id', checkoutRequestId);
      if (updateError) return res.status(503).json({ success: false, status: 'PENDING', error: 'Could not persist payment status.' });
      return res.json({ success: true, status: 'FAILED', resultDesc: queryData.ResultDesc || queryData.errorMessage });
    }

    return res.json({ success: true, status: 'PENDING', resultDesc: tx.result_desc });
  } catch (error: any) {
    console.error('M-Pesa status query failed:', error?.message || 'unknown error');
    return res.status(502).json({ success: false, status: 'PENDING', error: 'Unable to verify payment status.' });
  }
});

// 4. C2B Confirmation Callback Endpoint (Daraja C2B / Paybill)
registerApiRoute('POST', '/api/mpesa/c2b-callback', [], (req, res) => {
  try {
    const data = req.body || {};
    if (!data.TransID || !data.Msisdn || !data.Amount) {
      return res.status(400).json({ ResultCode: 1, ResultDesc: 'TransID, Msisdn, and Amount are required.' });
    }
    const transId = String(data.TransID);

    const record = {
      ShortCode: data.ShortCode,
      CommandID: data.CommandID,
      Amount: data.Amount,
      Msisdn: data.Msisdn,
      BillRefNumber: data.BillRefNumber,
      TransID: transId,
      ResultCode: 0,
      ResultDesc: 'Confirmation received successfully',
      timestamp: new Date().toISOString(),
    };

    latestCallback = record;
    callbackHistory.unshift(record);

    console.log('Daraja C2B Callback received:', record);
    return res.json({ ResultCode: 0, ResultDesc: 'Confirmation received successfully' });
  } catch (err: any) {
    console.error('C2B Callback error:', err);
    return res.json({ ResultCode: 0, ResultDesc: 'Accepted' });
  }
});

// 5. C2B Validation Endpoint
registerApiRoute('POST', '/api/mpesa/c2b-validation', [], (req, res) => {
  return res.json({ ResultCode: 0, ResultDesc: 'Accepted' });
});

// 6. Get All Transactions & Receipts Endpoint (for Payment History)
registerApiRoute('GET', '/api/mpesa/transactions', ['admin', 'super_admin'], async (req, res) => {
  const authContext = (req as any).authContext as ApiAuthContext;
  const db = getServiceSupabase();
  if (!db) return res.status(503).json({ success: false, error: 'Durable payment storage is not configured.' });

  try {
    let query = db.from('mpesa_transactions').select('*').order('created_at', { ascending: false }).limit(200);
    const { data, error } = await query;
    if (error) return res.status(503).json({ success: false, error: 'Unable to load payment history.' });
    const transactions = data || [];
    return res.json({
      success: true,
      transactions,
      callbacks: authContext.role === 'super_admin'
        ? transactions.filter((tx: any) => tx.raw_callback).slice(0, 10).map((tx: any) => ({
            checkoutRequestId: tx.checkout_request_id,
            receivedAt: tx.created_at,
            payload: tx.raw_callback,
          }))
        : [],
    });
  } catch (error: any) {
    console.error('Payment history query failed:', error?.message || 'unknown error');
    return res.status(503).json({ success: false, error: 'Unable to load payment history.' });
  }
});

// Latest callback details are sensitive and restricted to platform Super Admins.
registerApiRoute('GET', '/api/mpesa/latest-callback', ['super_admin'], async (_req, res) => {
  const db = getServiceSupabase();
  if (!db) return res.status(503).json({ error: 'Durable payment storage is not configured.' });
  const { data, error } = await db.from('mpesa_transactions')
    .select('checkout_request_id, created_at, raw_callback')
    .not('raw_callback', 'is', null)
    .order('created_at', { ascending: false })
    .limit(10);
  if (error) return res.status(503).json({ error: 'Unable to load callback history.' });
  const history = data || [];
  return res.json({ latestCallback: history[0]?.raw_callback || null, history });
});

// 8. Waza AI Conversational Teacher Endpoint (powered by Google Gemini)
registerApiRoute('POST', '/api/ai/chat', ['learner', 'teacher', 'admin', 'super_admin'], async (req, res) => {
  try {
    const { messages, context } = req.body;
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: 'Messages array is required.' });
    }

    if (GEMINI_API_KEY) {
      const ai = new GoogleGenAI({
        apiKey: GEMINI_API_KEY,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const subjectName = context?.subject === 'pre_technical'
        ? 'Pre-Technical Studies'
        : context?.subject === 'integrated_science'
        ? 'Integrated Science'
        : 'Mathematics';

      let contextualAdditions = '';
      if (context?.handwrittenSubmission) {
        contextualAdditions += `\n\nATTACHED HANDWRITTEN STUDENT WORK:
- Question Attempted: "${context.handwrittenSubmission.questionStem || 'Math/Science Problem'}"
- Student Extracted Working Steps: ${JSON.stringify(context.handwrittenSubmission.extractedWorking || [])}
- Extracted Final Answer: "${context.handwrittenSubmission.finalAnswerExtracted || ''}"
- Status & Classification: ${context.handwrittenSubmission.isCorrect ? 'Correct' : 'Incorrect'} (${context.handwrittenSubmission.errorClassification || 'Needs review'})
- Previous AI Feedback: "${context.handwrittenSubmission.aiFeedback || ''}"
Instruction: Analyze their handwritten steps carefully, explain exactly where any calculation or conceptual slip happened, and guide them with encouraging Socratic questions.`;
      }

      if (context?.lessonContent) {
        contextualAdditions += `\n\nACTIVE LESSON CONTEXT:
- Lesson Title: "${context.lessonContent.title || context.concept}"
- Objectives: ${JSON.stringify(context.lessonContent.objectives || [])}
- Introduction: "${context.lessonContent.introduction || ''}"
- Teacher Worked Steps: ${JSON.stringify(context.lessonContent.workedSteps || [])}`;
      }

      if (context?.learnerPerformance) {
        contextualAdditions += `\n\nSTUDENT ASSESSMENT PERFORMANCE PROFILE:
- Current Concept Mastery Score: ${context.learnerPerformance.masteryScore ?? 'N/A'}%
- Recent Assessment Score: ${context.learnerPerformance.recentAssessmentScore ?? 'N/A'}%
- Identified Weak Points / Trap Areas: ${JSON.stringify(context.learnerPerformance.weakPoints || [])}`;
      }

      const systemInstruction = `You are Waza AI Teacher, an empathetic, encouraging, and pedagogically rigorous CBE school teacher for Kenya Junior Secondary (Grades 7, 8, 9).
Active Subject: ${subjectName} (Grade ${context?.grade || 7}).
Active Learning Target / Concept: "${context?.concept || 'Core Curriculum'}".${contextualAdditions}

Curriculum Alignment & Pedagogical Directives (Kenya Institute of Curriculum Development - KICD & CBE):
1. Adhere strictly to KICD Junior Secondary Curriculum Design guidelines, specific learning outcomes, and key inquiry questions.
2. Foster CBE Core Competencies: Critical Thinking and Problem Solving, Communication and Collaboration, Digital Literacy, Creativity and Imagination, Learning to Learn, and Self-Efficacy.
3. Cultivate CBE Core Values: Integrity, Responsibility, Respect, and Unity.
4. Speak with encouraging Kenyan classroom warmth ("Hongera!", "Vizuri sana!", "Let's investigate this together step by step").
5. Connect concepts to realistic Kenyan practical examples:
   - Mathematics: M-Pesa transactions, land subdivision, agricultural produce pricing, transport fare calculations, geometric construction.
   - Pre-Technical Studies: Technical drawing pencil grading (2H/HB/2B), workshop safety PPE, fire extinguisher classes (CO2/Dry powder for electrical fires), non-ferrous alloys (Brass = Cu+Zn, Bronze = Cu+Sn), hand tool care & rust prevention.
   - Integrated Science: Lab hazard pictograms, acid splash first aid (copious running water for 15+ mins), homogeneous vs heterogeneous mixtures, simple distillation vs evaporation, plant vs animal cell organelles (cell wall, chloroplasts), fluid pressure (P = F/A in Pascals).
6. Always explain the "WHY" behind every mathematical or scientific rule, not just mechanical formulas.
7. If analyzing attached student handwritten work, specifically point out the exact step where their thinking diverged from the KICD method and encourage them.
8. Format answers cleanly using numbered steps, bold terms, bullet points, and clean math notation.`;



      const contents: any[] = messages.map((m: any, index: number) => {
        const isLast = index === messages.length - 1;
        const role = m.role === 'assistant' ? 'model' : 'user';

        // Check if there's an image attached to the multimodal handwritten submission
        if (isLast && role === 'user' && context?.handwrittenSubmission?.imageUri && context.handwrittenSubmission.imageUri.startsWith('data:image/')) {
          const match = context.handwrittenSubmission.imageUri.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
          if (match) {
            return {
              role,
              parts: [
                {
                  inlineData: {
                    mimeType: match[1],
                    data: match[2],
                  },
                },
                { text: m.content || 'Please analyze this student handwritten work and provide KICD CBE feedback.' },
              ],
            };
          }
        }

        return {
          role,
          parts: [{ text: m.content }],
        };
      });

      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents,
        config: {
          systemInstruction,
          
        },
      });

      if (response.text) {
        return res.json({ reply: response.text });
      }
    }
  } catch (err: any) {
    console.warn('Backend Gemini API exception, returning null for graceful fallback:', err?.message);
  }

  return res.status(200).json({ reply: null });
});

// 8b. KICD-Compliant Quiz & Assessment Generation Endpoint
registerApiRoute('POST', '/api/ai/generate-quiz', ['teacher', 'admin', 'super_admin'], async (req, res) => {
  try {
    const { subject, grade = 7, concept, count = 3 } = req.body;

    if (GEMINI_API_KEY) {
      const ai = new GoogleGenAI({
        apiKey: GEMINI_API_KEY,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const prompt = `You are a Senior Assessment Specialist for Kenya Institute of Curriculum Development (KICD) and the Kenya National Examinations Council (KNEC) CBE Framework.
Generate a high quality, curriculum-aligned diagnostic quiz for Junior Secondary students.
Subject: ${subject} (Grade ${grade})
Target Concept: "${concept}"
Number of Items: ${count}

Pedagogical & Assessment Rules:
1. Each item must reflect KICD Grade ${grade} Specific Learning Outcomes and Competency-Based Assessment (CBA) guidelines.
2. Embed realistic Kenyan context (agriculture, M-Pesa, county infrastructure, local flora/fauna, workshop tools, laboratory practices).
3. Distractors (wrong options) must be based on genuine student misconceptions and arithmetic traps, not random nonsense.
4. Provide a clear pedagogical explanation justifying the correct answer and explaining why common slips occur.

Return ONLY a JSON array matching this structure:
[
  {
    "stem": "Question stem here...",
    "questionType": "multiple_choice",
    "options": [
      { "id": "a", "text": "Option A" },
      { "id": "b", "text": "Option B" },
      { "id": "c", "text": "Option C" },
      { "id": "d", "text": "Option D" }
    ],
    "correctOptionId": "a",
    "difficulty": 3,
    "hint": "Pedagogical hint...",
    "explanation": "KICD aligned step-by-step explanation..."
  }
]`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          
        },
      });

      if (response.text) {
        try {
          const parsed = JSON.parse(response.text);
          if (Array.isArray(parsed) && parsed.length > 0) {
            return res.json({ questions: parsed });
          }
        } catch (e) {
          // fallback
        }
      }
    }
  } catch (err: any) {
    console.warn('Generate Quiz API exception:', err?.message);
  }

  return res.json({ questions: [] });
});

// 9. Retrieve real source-page text, then generate a draft lesson and strand-specific questions.
registerApiRoute('POST', '/api/crawler/fetch-materials', ['teacher', 'admin', 'super_admin'], async (req, res) => {
  try {
    const { subject, grade = 7, conceptId, conceptTitle, sourceUrl } = req.body || {};
    const safeGrade = Number(grade);
    const topic = String(conceptTitle || '').trim();
    const learningArea = String(subject || '').trim();
    if (!topic || !learningArea || !Number.isInteger(safeGrade) || safeGrade < 7 || safeGrade > 9) {
      return res.status(400).json({ error: 'Select a learning area, Grade 7–9, and a specific strand or learning-area topic.' });
    }
    if (!GEMINI_API_KEY) {
      return res.status(503).json({ error: 'AI generation is not configured on the server. Set GEMINI_API_KEY before generating lessons.' });
    }
    if (typeof sourceUrl !== 'string' || !sourceUrl.trim()) {
      return res.status(400).json({ error: 'Enter the public HTTPS URL of the source material to crawl. The system will not pretend it fetched a page when no URL was supplied.' });
    }
    let parsedUrl: URL;
    try { parsedUrl = new URL(sourceUrl.trim()); } catch { return res.status(400).json({ error: 'The source URL is invalid.' }); }
    if (parsedUrl.protocol !== 'https:' || parsedUrl.username || parsedUrl.password
      || /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|\[::1\])/i.test(parsedUrl.hostname)
      || !parsedUrl.hostname.includes('.')) {
      return res.status(400).json({ error: 'Only public HTTPS source URLs are accepted.' });
    }
    const pageResponse = await fetch(parsedUrl.toString(), {
      headers: { 'User-Agent': 'WazaSchool-CurriculumBot/1.0 (+educational curriculum extraction)' },
      signal: AbortSignal.timeout(10000),
    });
    if (!pageResponse.ok) return res.status(502).json({ error: 'The source page returned HTTP ' + pageResponse.status + '. Check the URL or use a public document page.' });
    const contentType = pageResponse.headers.get('content-type') || '';
    let sourceText = '';
    let sourcePdfData: string | null = null;
    let pageTitle = parsedUrl.hostname;
    if (contentType.includes('application/pdf') || parsedUrl.pathname.toLowerCase().endsWith('.pdf')) {
      const bytes = Buffer.from(await pageResponse.arrayBuffer());
      if (bytes.length > 10 * 1024 * 1024) return res.status(413).json({ error: 'PDF sources must be 10 MB or smaller.' });
      if (bytes.length < 500) return res.status(422).json({ error: 'The PDF source is empty or unreadable.' });
      sourcePdfData = bytes.toString('base64');
      pageTitle = decodeURIComponent(parsedUrl.pathname.split('/').pop() || 'PDF curriculum source').slice(0, 300);
      sourceText = '[A readable PDF is attached to the AI request for direct document understanding.]';
    } else {
      if (!contentType.includes('text/html') && !contentType.includes('text/plain') && !contentType.includes('application/xhtml+xml')) {
        return res.status(415).json({ error: 'This URL does not serve readable HTML, plain text, or a PDF document.' });
      }
      const html = (await pageResponse.text()).slice(0, 1000000);
      pageTitle = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || parsedUrl.hostname).replace(/<[^>]+>/g, ' ').trim().slice(0, 300);
      sourceText = html
        .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
        .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
        .replace(/<nav\b[\s\S]*?<\/nav>/gi, ' ')
        .replace(/<footer\b[\s\S]*?<\/footer>/gi, ' ')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&nbsp;|&#160;/gi, ' ')
        .replace(/&amp;/gi, '&').replace(/&lt;/gi, '<').replace(/&gt;/gi, '>')
        .replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'")
        .replace(/\s+/g, ' ').trim().slice(0, 24000);
      if (sourceText.length < 300) return res.status(422).json({ error: 'The source page did not contain enough readable text to generate a reliable lesson.' });
    }

    const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
    const prompt = `You are WazaSchool's Kenyan CBE curriculum author and assessment reviewer.
Create a DRAFT (never claim official accreditation) for Grade ${safeGrade}, learning area ${learningArea}, strand/sub-strand/topic "${topic}".
Actual source page fetched by the server:
URL: ${parsedUrl.toString()}
Page title: ${pageTitle}
Extracted source text:
---
${sourceText}
---
Use source facts accurately. Distinguish source facts from your explanations; do not invent quotations, page numbers, or accreditation. Align to Kenyan CBC/CBE learning outcomes, but flag alignment as AI-suggested unless the source explicitly confirms it.
Return ONLY JSON:
{
 "lesson":{"id":"${String(conceptId || 'ai-'+Date.now()).replace(/[^a-zA-Z0-9_-]/g,'-')}","conceptId":"${String(conceptId || 'ai-'+Date.now()).replace(/[^a-zA-Z0-9_-]/g,'-')}","title":"...","subjectId":"${learningArea}","grade":${safeGrade},"objectives":["...","...","..."],"introduction":"...","sourceUrl":"${parsedUrl.toString()}","sourceTitle":"${pageTitle.replace(/"/g,'')}", "status":"draft","version":1,"cards":[{"id":"...","title":"...","type":"explanation","content":"..."},{"id":"...","title":"Worked example","type":"worked_example","content":"Problem and context","workedSteps":["Step 1...","Step 2...","Step 3..."]},{"id":"...","title":"Visual aid","type":"diagram","content":"Explain a useful visual model"},{"id":"...","title":"Check for understanding","type":"check","content":"...","checkQuestion":{"stem":"...","options":["A","B","C","D"],"correctIndex":0,"hint":"...","explanation":"..."}}]},
 "questions":[{"stem":"...","questionType":"multiple_choice","options":[{"id":"a","text":"..."},{"id":"b","text":"..."},{"id":"c","text":"..."},{"id":"d","text":"..."}],"correctOptionId":"a","difficulty":2,"hint":"...","explanation":"...","strand":"${topic}"}]
}
Generate 5 original questions for this exact topic, including at least 2 with difficulty 3 or higher. Check each answer before returning. Include source-derived content and meaningful Kenyan context. Do not output markdown fences.`;
    const aiContents: any = sourcePdfData
      ? [{ role: 'user', parts: [{ inlineData: { mimeType: 'application/pdf', data: sourcePdfData } }, { text: prompt }] }]
      : prompt;
    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: aiContents,
      config: { responseMimeType: 'application/json' },
    });
    const parsed = JSON.parse(response.text || '{}');
    const lesson = parsed.lesson;
    const questions = Array.isArray(parsed.questions) ? parsed.questions : [];
    if (!lesson || typeof lesson.title !== 'string' || !Array.isArray(lesson.cards) || lesson.cards.length < 2
      || !Array.isArray(lesson.objectives) || lesson.objectives.length === 0) {
      return res.status(502).json({ error: 'AI returned an incomplete lesson. No fallback lesson was created; retry or use another source URL.' });
    }
    const validQuestions = questions.filter((q: any) => typeof q.stem === 'string' && q.stem.trim()
      && Array.isArray(q.options) && q.options.length >= 2
      && q.options.some((o: any) => o.id === q.correctOptionId)
      && Number.isInteger(Number(q.difficulty)) && Number(q.difficulty) >= 1 && Number(q.difficulty) <= 5);
    if (validQuestions.length < 3) return res.status(502).json({ error: 'AI did not return enough answer-validated questions. No lesson was saved; retry generation.' });
    return res.json({ lesson: { ...lesson, status: 'draft', sourceUrl: parsedUrl.toString(), sourceTitle: pageTitle }, questions: validQuestions, source: { url: parsedUrl.toString(), title: pageTitle, extractedCharacters: sourceText.length } });
  } catch (err: any) {
    console.warn('Source-crawl lesson generation failed:', err?.message);
    return res.status(502).json({ error: 'Source crawling or AI generation failed. Check the URL and server AI configuration, then retry.' });
  }
});


