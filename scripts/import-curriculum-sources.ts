import 'dotenv/config';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sourceDir = path.resolve(__dirname, '../curriculum/sources');
const supportedSubjects = new Set(['mathematics', 'pretechnical', 'integrated-science']);

type SourceDocument = {
  meta: Record<string, unknown>;
  strand: {
    id: string;
    title: string;
    grade?: number;
    topics: Array<Record<string, any>>;
    [key: string]: unknown;
  };
  [key: string]: unknown;
};

function assertSource(value: unknown, filename: string): asserts value is SourceDocument {
  if (!value || typeof value !== 'object') throw new Error(`${filename}: root must be an object.`);
  const source = value as Record<string, any>;
  if (!source.meta || typeof source.meta !== 'object') throw new Error(`${filename}: missing meta object.`);
  if (!source.strand || typeof source.strand !== 'object') throw new Error(`${filename}: missing strand object.`);
  if (typeof source.strand.id !== 'string' || !source.strand.id.trim()) throw new Error(`${filename}: strand.id is required.`);
  if (typeof source.strand.title !== 'string' || !source.strand.title.trim()) throw new Error(`${filename}: strand.title is required.`);
  if (!Array.isArray(source.strand.topics)) throw new Error(`${filename}: strand.topics must be an array.`);
}

function summarize(source: SourceDocument) {
  const topics = source.strand.topics ?? [];
  let concepts = 0;
  let examples = 0;
  let practice = 0;
  let exercises = 0;
  let assessmentItems = 0;
  let figures = 0;
  let tables = 0;
  let answerlessQuestions = 0;
  let flaggedItems = 0;
  let unresolvedReviewItems = 0;
  let reviewedNoteItems = 0;
  let figureReviewItems = 0;
  let blockAssessments = 0;
  let detailedConcepts = 0;

  for (const topic of topics) {
    for (const concept of topic.concepts ?? []) {
      concepts++;
      if (Array.isArray(concept.blocks) && concept.blocks.length > 0) detailedConcepts++;
      figures += Array.isArray(concept.figures) ? concept.figures.length : 0;
      tables += Array.isArray(concept.tables) ? concept.tables.length : 0;
      for (const block of concept.blocks ?? []) {
        figures += Array.isArray(block.figures) ? block.figures.length : 0;
        tables += Array.isArray(block.tables) ? block.tables.length : 0;
        const items = Array.isArray(block.items) ? block.items : [];
        if (block.type === 'examples') examples += items.length;
        if (block.type === 'practice') practice += items.length;
        if (block.type === 'exercise') exercises += items.length;
        if (block.type === 'assessment') {
          assessmentItems += items.length;
          blockAssessments += items.length;
        }
        for (const item of items) {
          figures += Array.isArray(item.figures) ? item.figures.length : 0;
          figures += Array.isArray(item.solution_figures) ? item.solution_figures.length : 0;
          tables += Array.isArray(item.tables) ? item.tables.length : 0;
          tables += Array.isArray(item.question_tables) ? item.question_tables.length : 0;
          const isQuestionItem = ['practice', 'exercise', 'assessment'].includes(String(block.type));
          const partsAnswered = Array.isArray(item.parts) && item.parts.length > 0 && item.parts.every((part: any) => part.answer != null && String(part.answer).trim() !== '');
          if (isQuestionItem && !partsAnswered && (item.answer == null || String(item.answer).trim() === '')) answerlessQuestions++;
          const hasReviewHistory =
            (Array.isArray(item.flags) && item.flags.length > 0) ||
            (Array.isArray(item.review_notes) && item.review_notes.length > 0);
          const hasFigureData =
            (Array.isArray(item.figures) && item.figures.length > 0) ||
            (Array.isArray(item.solution_figures) && item.solution_figures.length > 0) ||
            (Array.isArray(item.tables) && item.tables.length > 0) ||
            (Array.isArray(item.question_tables) && item.question_tables.length > 0) ||
            (Array.isArray(item.parts) && item.parts.some((part: any) =>
              (Array.isArray(part.figures) && part.figures.length > 0) ||
              (Array.isArray(part.tables) && part.tables.length > 0)));
          const unresolved =
            item.needs_review === true ||
            item.review_status === 'needs_source_clarification' ||
            (item.needs_figure === true && !hasFigureData);
          if (unresolved) unresolvedReviewItems++;
          else if (hasReviewHistory || item.needs_figure === true) reviewedNoteItems++;
          if (item.needs_figure === true && !hasFigureData) figureReviewItems++;
          if (hasReviewHistory || item.needs_figure === true || unresolved) flaggedItems++;
        }
      }
    }
    for (const assessment of topic.assessments ?? []) {
      for (const item of assessment.items ?? []) {
        assessmentItems++;
        figures += Array.isArray(item.figures) ? item.figures.length : 0;
        tables += Array.isArray(item.tables) ? item.tables.length : 0;
        const partsAnswered = Array.isArray(item.parts) && item.parts.length > 0 && item.parts.every((part: any) => part.answer != null && String(part.answer).trim() !== '');
        if (!partsAnswered && (item.answer == null || String(item.answer).trim() === '')) answerlessQuestions++;
        const hasReviewHistory =
          (Array.isArray(item.flags) && item.flags.length > 0) ||
          (Array.isArray(item.review_notes) && item.review_notes.length > 0);
        const hasFigureData =
          (Array.isArray(item.figures) && item.figures.length > 0) ||
          (Array.isArray(item.tables) && item.tables.length > 0) ||
          (Array.isArray(item.parts) && item.parts.some((part: any) =>
            (Array.isArray(part.figures) && part.figures.length > 0) ||
            (Array.isArray(part.tables) && part.tables.length > 0)));
        const unresolved =
          item.needs_review === true ||
          item.review_status === 'needs_source_clarification' ||
          (item.needs_figure === true && !hasFigureData);
        if (unresolved) unresolvedReviewItems++;
        else if (hasReviewHistory || item.needs_figure === true) reviewedNoteItems++;
        if (item.needs_figure === true && !hasFigureData) figureReviewItems++;
        if (hasReviewHistory || item.needs_figure === true || unresolved) flaggedItems++;
      }
    }
  }

  return { topics: topics.length, concepts, detailedConcepts, examples, practice, exercises, assessmentItems, blockAssessments, figures, tables, answerlessQuestions, flaggedItems, unresolvedReviewItems, reviewedNoteItems, figureReviewItems, contentState: detailedConcepts > 0 ? 'detailed-content-present' : 'metadata-only' };
}

async function main() {
  const write = process.argv.includes('--write');
  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const sources: Array<Record<string, unknown>> = [];

  const filenames = (await readdir(sourceDir))
    .filter((filename) => /^waza_g[789]_[a-z0-9_-]+\.json$/i.test(filename))
    .sort();
  if (filenames.length === 0) throw new Error('No supported curriculum source JSON files were found.');

  for (const filename of filenames) {
    const fullPath = path.join(sourceDir, filename);
    const raw = await readFile(fullPath, 'utf8');
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch (error) {
      throw new Error(`${filename}: invalid JSON: ${error instanceof Error ? error.message : String(error)}`);
    }
    assertSource(parsed, filename);
    const source = parsed as SourceDocument;
    const filenameGrade = /^waza_g([789])_/i.exec(filename)?.[1];
    const grade = Number(source.strand.grade ?? source.meta.grade ?? filenameGrade);
    const subjectId = String(source.meta.subject_id ?? source.meta.subjectId ?? 'mathematics').toLowerCase();
    const strandId = source.strand.id.toLowerCase();
    if (![7, 8, 9].includes(grade) || !supportedSubjects.has(subjectId)) {
      throw new Error(`${filename}: unsupported grade or subject; supported grades are 7–9 and subjects are mathematics, pretechnical, integrated-science.`);
    }
    const sourceKey = `grade-${grade}-${subjectId}-${strandId}`;
    const schemaVersion = String(source.meta.schema_version ?? source.meta.version ?? 'unversioned');
    if (!(grade === 7 && subjectId === 'mathematics')) {
      const prefix = `grade-${grade}-${subjectId}.`;
      const ids = [
        ...source.strand.topics.map((topic: any) => String(topic?.id ?? '')),
        ...source.strand.topics.flatMap((topic: any) => (topic.concepts ?? []).map((concept: any) => String(concept?.id ?? ''))),
      ];
      if (ids.some((id) => !id.startsWith(prefix))) {
        throw new Error(`${filename}: every topic/concept ID must start with ${prefix} to prevent collisions.`);
      }
    }

    const summary = summarize(source);
    sources.push({
      source_key: sourceKey,
      title: `Grade ${grade} ${subjectId} — ${source.strand.title}`,
      subject_id: subjectId,
      grade,
      strand_id: strandId,
      schema_version: schemaVersion,
      source_metadata: { ...source.meta, import_diagnostics: summary },
      content: source,
      approval_status: 'draft',
      published_at: null,
    });

    console.log(filename + ': valid JSON; ' + JSON.stringify(summary) + '; import status=draft');
    if (summary.contentState === 'metadata-only') {
      console.warn('WARNING: ' + filename + ' contains topic metadata/counts but no detailed concept blocks; it remains draft-only and cannot populate learner lessons.');
    } else if (summary.answerlessQuestions > 0 || summary.flaggedItems > 0) {
      console.warn('REVIEW NOTE: ' + filename + ' has ' + summary.answerlessQuestions + ' answerless item(s) and ' + summary.unresolvedReviewItems + ' unresolved item(s). Publish only after the Super Admin review gate confirms the source status; unresolved questions remain quarantined from learner marking.');
    }
  }

  if (!write) {
    console.log('\nDry run only: no database rows were written. Set SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL), SUPABASE_SERVICE_ROLE_KEY, then run with --write.');
    return;
  }
  if (!url || !serviceRoleKey) {
    throw new Error('SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL) and SUPABASE_SERVICE_ROLE_KEY are required for --write.');
  }

  const supabase = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Refresh current repository content for new/draft sources only. Approved or archived
  // records are intentionally protected from automatic updates.
  const { data: existingRows, error: existingError } = await supabase
    .from('curriculum_sources')
    .select('source_key,approval_status')
    .in('source_key', sources.map((source) => String(source.source_key)));

  if (existingError) throw new Error(`Unable to check existing curriculum sources: ${existingError.message}`);

  const existingStatus = new Map((existingRows ?? []).map((row) => [row.source_key, row.approval_status]));
  const refreshable = sources.filter((source) => {
    const status = existingStatus.get(String(source.source_key));
    return status == null || status === 'draft';
  });
  const protectedCount = sources.length - refreshable.length;

  if (refreshable.length > 0) {
    const { error } = await supabase
      .from('curriculum_sources')
      .upsert(refreshable, { onConflict: 'source_key' });
    if (error) throw new Error(`Supabase source import failed: ${error.message}`);
  }

  const insertedCount = refreshable.filter((source) => !existingStatus.has(String(source.source_key))).length;
  const refreshedCount = refreshable.length - insertedCount;
  console.log(`\nImport complete: ${insertedCount} new draft source(s) inserted; ${refreshedCount} draft source(s) refreshed; ${protectedCount} approved/archived source(s) left unchanged.`);
  console.log('No source was approved or published. Human review and answer-key completion are still required.');
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
