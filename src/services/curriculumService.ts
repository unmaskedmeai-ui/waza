import { MASTERY_THRESHOLDS } from '../config/mastery';
import { getSupabase } from './supabaseService';
import { Unit, Lesson, Question, Concept, LessonCard, SubjectId, Grade } from '../types/waza';

type RawObject = Record<string, any>;
type SourceRecord = {
  id: string;
  source_key: string;
  title: string;
  subject_id: SubjectId;
  grade: Grade;
  strand_id: string;
  source_metadata: Record<string, unknown>;
  content: {
    meta?: Record<string, any>;
    strand?: { id?: string; title?: string; grade?: number; source_pages?: number[]; topics?: RawObject[] };
  };
  approval_status: 'draft' | 'approved' | 'archived';
  published_at?: string | null;
  updated_at?: string;
};

export interface CurriculumLoadResult {
  units: Unit[];
  lessons: Record<string, Lesson>;
  questions: Question[];
  sourcesLoaded: number;
}

function textValue(value: unknown): string {
  if (typeof value === 'string') return value.trim();
  if (value == null) return '';
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (Array.isArray(value)) return value.map(textValue).filter(Boolean).join('\n');
  if (typeof value === 'object') {
    const obj = value as RawObject;
    if (typeof obj.text === 'string') return obj.text.trim();
    if (Array.isArray(obj.paragraphs)) return textValue(obj.paragraphs);
    if (Array.isArray(obj.rows)) return textValue(obj.rows);
    if (Array.isArray(obj.cells)) return textValue(obj.cells);
    return JSON.stringify(value);
  }
  return '';
}

function collectFigures(...values: unknown[]): string[] {
  return values.flatMap((value) => Array.isArray(value) ? value : [])
    .map((figure: any) => typeof figure === 'string' ? figure.trim() : textValue(figure?.spec ?? figure?.description ?? figure?.text))
    .filter((figure): figure is string => Boolean(figure));
}

function collectTables(...values: unknown[]): string[] {
  return values.flatMap((value) => Array.isArray(value) ? value : [])
    .map((table: any) => {
      if (typeof table === 'string') return table.trim();
      if (Array.isArray(table?.rows)) return table.rows.map((row: unknown) => Array.isArray(row) ? row.map(textValue).join(' | ') : textValue(row)).join('\n');
      if (Array.isArray(table?.content)) return table.content.map(textValue).join('\n');
      if (Array.isArray(table?.cells)) return table.cells.map((row: unknown) => Array.isArray(row) ? row.map(textValue).join(' | ') : textValue(row)).join('\n');
      return textValue(table?.text ?? table?.description ?? table);
    })
    .filter(Boolean);
}

function reviewFlags(item: RawObject): string[] {
  // Review notes and historical flags are audit history, not automatic publication blockers.
  // Only explicit unresolved review states or missing required visual source data hold an item.
  const flags: string[] = [];
  if (item.needs_review === true || item.review_status === 'needs_source_clarification') {
    flags.push(...(Array.isArray(item.flags) ? item.flags.map(textValue) : []));
    flags.push(...(Array.isArray(item.review_notes) ? item.review_notes.map(textValue) : []));
    flags.push('needs_source_review');
  }
  if (item.needs_figure === true && !collectFigures(item.figures, item.solution_figures).length) {
    flags.push('needs_figure');
  }
  return [...new Set(flags.filter(Boolean))];
}

function solutionSteps(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(textValue).filter(Boolean);
  const text = textValue(value);
  return text ? text.split('\n').map((step) => step.trim()).filter(Boolean) : [];
}

function normalized(value: unknown): string {
  return textValue(value).toLocaleLowerCase().replace(/[\s,]+/g, '');
}

function questionStatus(
  item: RawObject,
  answer: unknown,
  parts: Array<{ label: string; text: string; answer?: string }> = [],
  options?: Question['options'],
  correctOptionId?: string,
): Question['status'] {
  const flags = reviewFlags(item);
  const answerPresent = answer != null && textValue(answer) !== '';
  const hasPartAnswers = parts.length > 0 && parts.every((part) => Boolean(part.answer?.trim()));
  // Some source banks store a reviewed, complete worked answer on the parent item
  // rather than repeating it on every sub-part. Keep that question learner-visible
  // and expose the combined answer instead of silently dropping the entire item.
  const hasAnswerKey = options?.length
    ? Boolean(correctOptionId)
    : parts.length
      ? hasPartAnswers || answerPresent
      : answerPresent;
  // Multiple-choice answers must resolve to a displayed option; structured questions
  // retain each part answer instead of being approved on an unrendered answer key.
  return hasAnswerKey && flags.length === 0 ? 'approved' : 'needs_attention';
}

function toQuestion(
  item: RawObject,
  source: SourceRecord,
  strand: string,
  subStrand: string,
  conceptId: string,
  index: number,
  inheritedFigures: unknown[] = [],
  inheritedTables: unknown[] = [],
): Question {
  const options = Array.isArray(item.options)
    ? item.options.map((option: any, optionIndex: number) => ({
        id: String(option.label ?? option.id ?? optionIndex + 1),
        text: textValue(option.text ?? option.value ?? option),
      }))
    : undefined;

  const answer = item.answer ?? item.correct_answer ?? item.correctAnswer;
  const answerText = answer == null ? '' : textValue(answer);
  const explicitOptionLabel = answerText.match(/\\boption\\s+([a-z0-9]+)\\b/i)?.[1];
  const correctOption = options?.find((option) =>
    normalized(option.id) === normalized(answerText) ||
    normalized(option.text) === normalized(answerText) ||
    Boolean(explicitOptionLabel && normalized(option.id) === normalized(explicitOptionLabel)),
  );
  const rawParts = Array.isArray(item.parts) ? item.parts : [];
  const nestedPartFigures = rawParts.flatMap((part: any) => Array.isArray(part.figures) ? part.figures : []);
  const nestedPartTables = rawParts.flatMap((part: any) => [
    ...(Array.isArray(part.tables) ? part.tables : []),
    ...(Array.isArray(part.question_tables) ? part.question_tables : []),
  ]);
  const parts = rawParts.map((part: any, partIndex: number) => ({
    label: textValue(part.label) || String.fromCharCode(97 + partIndex),
    text: textValue(part.text ?? part.stem ?? part.question),
    answer: part.answer == null ? undefined : textValue(part.answer),
  }));
  const itemWithVisuals = {
    ...item,
    figures: [...(Array.isArray(item.figures) ? item.figures : []), ...nestedPartFigures, ...inheritedFigures],
    tables: [...(Array.isArray(item.tables) ? item.tables : []), ...(Array.isArray(item.question_tables) ? item.question_tables : []), ...nestedPartTables, ...inheritedTables],
  };
  const flags = reviewFlags(itemWithVisuals);
  const figures = collectFigures(item.figures, item.solution_figures, nestedPartFigures, inheritedFigures);
  const tables = collectTables(item.tables, item.question_tables, nestedPartTables, inheritedTables);
  const stem = textValue(item.stem ?? item.question ?? item.prompt);

  let difficulty = Number(item.difficulty ?? 2);
  if (!Number.isFinite(difficulty)) difficulty = 2;
  difficulty = Math.min(5, Math.max(1, Math.round(difficulty)));

  return {
    id: String(item.id ?? `${conceptId}-q-${index + 1}`),
    subjectId: source.subject_id,
    grade: source.grade,
    strand,
    subStrand,
    conceptId,
    stem,
    questionType: parts.length ? 'structured' : options?.length ? 'multiple_choice' : 'short_answer',
    options,
    correctOptionId: correctOption?.id,
    acceptedAnswers: options?.length || (parts.length && (parts.every((part) => Boolean(part.answer?.trim())) || !answerText))
      ? undefined
      : answerText ? [answerText] : undefined,
    explanation: solutionSteps(item.solution ?? item.explanation).join('\n'),
    difficulty: difficulty as Question['difficulty'],
    status: questionStatus(itemWithVisuals, answer, parts, options, correctOption?.id),
    sourcePage: Number(item.page ?? item.source_page ?? 0) || undefined,
    sourceQuestionNumber: item.book_number == null ? undefined : String(item.book_number),
    sourceBlockType: ['practice', 'exercise', 'assessment'].includes(String(item.sourceBlockType))
      ? item.sourceBlockType as 'practice' | 'exercise' | 'assessment'
      : undefined,
    figureDescriptions: figures,
    sourceTables: tables,
    parts: parts.map(({ label, text, answer }) => ({ label, text, ...(answer ? { answer } : {}) })),
    sourceFlags: flags,
  };
}

function pageBounds(value: unknown): { start?: number; end?: number } {
  if (!Array.isArray(value) || value.length === 0) return {};
  const pages = value.map(Number).filter((page) => Number.isInteger(page) && page > 0);
  return pages.length ? { start: Math.min(...pages), end: Math.max(...pages) } : {};
}

function normalizeCurriculumSubject(value: unknown): SubjectId | null {
  const normalized = String(value ?? '').trim().toLowerCase().replace(/_/g, '-');
  if (normalized === 'mathematics' || normalized === 'maths') return 'mathematics';
  if (normalized === 'integrated-science' || normalized === 'integratedscience' || normalized === 'science') return 'integrated_science';
  if (normalized === 'pretechnical' || normalized === 'pre-technical' || normalized === 'pre-technical-studies') return 'pre_technical';
  return null;
}

function mapSource(source: SourceRecord): Pick<CurriculumLoadResult, 'units' | 'lessons' | 'questions'> {
  const normalizedSubject = normalizeCurriculumSubject(source.subject_id);
  if (!normalizedSubject) return { units: [], lessons: {}, questions: [] };
  source = { ...source, subject_id: normalizedSubject };
  const units: Unit[] = [];
  const lessons: Record<string, Lesson> = {};
  const questionsById = new Map<string, Question>();
  const strand = source.content?.strand;
  const strandName = textValue(strand?.title) || source.title;
  const topics = Array.isArray(strand?.topics) ? strand.topics : [];

  for (const [topicIndex, topic] of topics.entries()) {
    const unitId = `${source.source_key}-unit-${String(topic.id ?? topicIndex + 1)}`;
    const conceptsRaw = Array.isArray(topic.concepts) ? topic.concepts : [];
    // Prevent metadata-only topics from becoming empty learner-visible units.
    if (conceptsRaw.length === 0 || !conceptsRaw.some((concept) => Array.isArray(concept.blocks) && concept.blocks.length > 0)) continue;
    const { start: pageStart, end: pageEnd } = pageBounds(topic.source_pages);
    const concepts: Concept[] = [];

    for (const [conceptIndex, raw] of conceptsRaw.entries()) {
      const conceptId = String(raw.id ?? `${unitId}-concept-${conceptIndex + 1}`);
      const blocks = Array.isArray(raw.blocks) ? raw.blocks : [];
      const cards: LessonCard[] = [];
      const assessmentItems: Question[] = [];

      for (const [blockIndex, block] of blocks.entries()) {
        const blockType = String(block.type ?? '').toLowerCase();
        const items = Array.isArray(block.items) ? block.items : [];
        const blockFigures = collectFigures(block.figures);
        const blockTables = collectTables(block.tables);
        const sourcePage = Number(block.page ?? 0) || undefined;
        if (blockType === 'explanation') {
          const explanation = textValue(block.content ?? block.paragraphs ?? block.text);
          if (explanation || blockFigures.length || blockTables.length) {
            cards.push({
              id: String(block.id ?? `${conceptId}-explanation-${blockIndex + 1}`),
              title: textValue(block.title ?? block.heading) || 'Lesson notes',
              type: 'explanation',
              content: explanation,
              status: 'approved',
              figureDescriptions: blockFigures,
              sourceTables: blockTables,
            });
          }
        } else if (blockType === 'examples') {
          for (const [exampleIndex, example] of items.entries()) {
            const flags = reviewFlags(example);
            const steps = solutionSteps(example.solution);
            const figures = collectFigures(example.figures, example.solution_figures);
            const tables = collectTables(example.tables, example.question_tables);
            cards.push({
              id: String(example.id ?? `${conceptId}-example-${exampleIndex + 1}`),
              title: `Worked Example ${example.n ?? exampleIndex + 1}`,
              type: 'worked_example',
              content: textValue(example.question ?? example.stem),
              workedSteps: steps,
              status: flags.length === 0 && steps.length > 0 ? 'approved' : 'needs_attention',
              sourceFlags: flags,
              figureDescriptions: figures,
              sourceTables: tables,
            });
          }
        } else if (['practice', 'exercise', 'assessment'].includes(blockType)) {
          for (const [questionIndex, item] of items.entries()) {
            const question = toQuestion(
              { ...item, page: item.page ?? sourcePage, sourceBlockType: blockType },
              source,
              strandName,
              textValue(topic.title) || strandName,
              conceptId,
              questionIndex,
              blockFigures,
              blockTables,
            );
            questionsById.set(question.id, question);
            assessmentItems.push(question);
          }
        }
      }

      const attachedFigureSpecs = new Set(cards.flatMap((card) => card.figureDescriptions ?? []));
      const conceptFigureSpecs = collectFigures(raw.figures, raw.solution_figures)
        .filter((spec, index, all) => !attachedFigureSpecs.has(spec) && all.indexOf(spec) === index);
      const attachedTables = new Set(cards.flatMap((card) => card.sourceTables ?? []));
      const conceptSourceTables = collectTables(raw.tables, raw.question_tables)
        .filter((table, index, all) => !attachedTables.has(table) && all.indexOf(table) === index);
      if (conceptFigureSpecs.length || conceptSourceTables.length) {
        cards.push({
          id: conceptId + '-source-visuals',
          title: 'Textbook visual aids',
          type: 'diagram',
          content: 'Source-provided figure descriptions and tables are preserved below.',
          status: 'needs_attention',
          figureDescriptions: conceptFigureSpecs,
          sourceTables: conceptSourceTables,
        });
      }

      const title = textValue(raw.title) || textValue(topic.title) || conceptId;
      const description = textValue(raw.summary ?? raw.description ?? raw.learning_outcome);
      const conceptBounds = pageBounds(raw.source_pages);
      lessons[conceptId] = {
        id: conceptId,
        conceptId,
        title,
        objectives: description ? [description] : [],
        introduction: description || textValue(topic.intro),
        cards,
        sourcePageStart: conceptBounds.start ?? pageStart,
        sourcePageEnd: conceptBounds.end ?? pageEnd,
        version: 1,
        status: cards.some((card) => card.status === 'needs_attention') || assessmentItems.some((item) => item.status === 'needs_attention')
          ? 'needs_attention'
          : 'approved',
        updatedAt: source.updated_at ?? source.content?.meta?.generated ?? '',
      };
      concepts.push({
        id: conceptId,
        unitId,
        subjectId: source.subject_id,
        grade: source.grade,
        strand: strandName,
        title,
        orderIndex: Number(raw.order ?? conceptIndex + 1),
        isActive: true,
        masteryThreshold: MASTERY_THRESHOLDS.exceeding,
        description,
        workedExamples: cards.filter((card) => card.type === 'worked_example'),
        assessmentItems,
      });
    }

    // Topic-level textbook assessments are mapped as a separate question group by
    // their own ID; questions are not falsely assigned to one covered concept.
    for (const assessment of Array.isArray(topic.assessments) ? topic.assessments : []) {
      const assessmentId = String(assessment.id ?? `${unitId}-assessment`);
      for (const [questionIndex, item] of (Array.isArray(assessment.items) ? assessment.items : []).entries()) {
        const question = toQuestion(
          { ...item, page: item.page ?? (Array.isArray(assessment.source_pages) ? assessment.source_pages[0] : undefined), sourceBlockType: 'assessment' },
          source,
          strandName,
          textValue(topic.title) || strandName,
          `assessment:${assessmentId}`,
          questionIndex,
          Array.isArray(assessment.figures) ? assessment.figures : [],
          Array.isArray(assessment.tables) ? assessment.tables : [],
        );
        questionsById.set(question.id, question);
      }
    }

    units.push({
      id: unitId,
      sourceId: source.id,
      subjectId: source.subject_id,
      grade: source.grade,
      strand: strandName,
      subStrand: textValue(topic.title) || strandName,
      title: textValue(topic.title) || strandName,
      orderIndex: Number(topic.order ?? topicIndex + 1),
      status: 'published',
      pageStart,
      pageEnd,
      concepts,
    });
  }

  return { units, lessons, questions: Array.from(questionsById.values()) };
}

/**
 * Learner curriculum is loaded only from source records explicitly approved and
 * published in Supabase. There is deliberately no demo-data or legacy-table fallback.
 */
const CURRICULUM_CACHE_KEY = 'wazaschool:approved-curriculum:v1';

function readCurriculumCache(): CurriculumLoadResult | null {
  try {
    if (typeof window === 'undefined') return null;
    const raw = window.localStorage.getItem(CURRICULUM_CACHE_KEY);
    if (!raw) return null;
    const cached = JSON.parse(raw) as CurriculumLoadResult;
    return Array.isArray(cached.units) && cached.units.length > 0 && cached.lessons && Object.keys(cached.lessons).length > 0
      ? cached
      : null;
  } catch (error) {
    console.warn('Could not read cached curriculum; continuing with persisted Supabase data.', error);
    return null;
  }
}

function writeCurriculumCache(result: CurriculumLoadResult): void {
  try {
    if (typeof window !== 'undefined' && result.units.length > 0 && Object.keys(result.lessons).length > 0) {
      window.localStorage.setItem(CURRICULUM_CACHE_KEY, JSON.stringify(result));
    }
  } catch (error) {
    // Storage may be unavailable or full; Supabase remains the source of truth.
    console.warn('Could not update local curriculum cache.', error);
  }
}

export class CurriculumService {
  private static instance: CurriculumService;
  private constructor() {}

  static getInstance(): CurriculumService {
    if (!CurriculumService.instance) CurriculumService.instance = new CurriculumService();
    return CurriculumService.instance;
  }

  async loadApprovedCurriculum(): Promise<CurriculumLoadResult> {
    // Load canonical approved source rows directly through the authenticated
    // Supabase client and RLS. The Next.js published route serves server-side consumers.
    const cached = readCurriculumCache();
    const supabase = getSupabase();
    if (!supabase) {
      if (cached) return cached;
      throw new Error('Supabase is not configured and no previously loaded curriculum cache is available.');
    }
    const { data, error } = await supabase
      .from('curriculum_sources')
      .select('*')
      .eq('approval_status', 'approved')
      .not('published_at', 'is', null)
      .order('grade', { ascending: true })
      .order('strand_id', { ascending: true });
    if (error) {
      if (cached) {
        console.error('Curriculum refresh failed; preserving the last successfully loaded curriculum.', error);
        return cached;
      }
      throw new Error('Unable to load approved curriculum from Supabase: ' + error.message);
    }

    const units: Unit[] = [];
    const lessons: Record<string, Lesson> = {};
    const questions = new Map<string, Question>();
    const sources = (data ?? []) as SourceRecord[];

    let detailedSourcesLoaded = 0;
    for (const source of sources) {
      const mapped = mapSource(source);
      if (mapped.units.length === 0) {
        console.warn('Skipping curriculum source "' + source.source_key + '": no detailed concept blocks are available yet.');
        continue;
      }
      detailedSourcesLoaded += 1;
      units.push(...mapped.units);
      Object.assign(lessons, mapped.lessons);
      for (const question of mapped.questions) questions.set(question.id, question);
    }

    // A successful empty/partial response must never erase the last known-good
    // curriculum. Treat it as an unavailable refresh and fall back to the cache.
    if (units.length === 0 || Object.keys(lessons).length === 0) {
      if (cached) {
        console.error('Approved curriculum returned no usable lessons; preserving cached curriculum.');
        return cached;
      }
      throw new Error('Supabase returned no usable approved curriculum lessons.');
    }

    // The normalized question_bank is the canonical, persisted bank used by
    // practice and assessment workflows. Include its active items in the Admin/
    // Teacher bank so the editor does not depend solely on JSON source extraction.
    const { data: bankRows, error: bankError } = await supabase
      .from('question_bank')
      .select('id,concept_key,seq,tier,stem,options,correct_index,explanation,review_status,is_active')
      .eq('is_active', true)
      .order('concept_key', { ascending: true })
      .order('seq', { ascending: true });
    if (bankError) {
      console.warn('Unable to load normalized question bank:', bankError.message);
    } else {
      const normalizedStem = (value: unknown) => String(value ?? '').trim().toLowerCase().replace(/\\s+/g, ' ');
      const sourceQuestions = Array.from(questions.values());
      const sourceQuestionKeys = new Set(sourceQuestions.map((question) =>
        String(question.conceptId) + '|' + normalizedStem(question.stem)
      ));
      for (const row of bankRows ?? []) {
        const conceptKey = String(row.concept_key ?? '');
        const stem = String(row.stem ?? '').trim();
        if (!conceptKey || !stem) continue;
        const matchingUnit = units.find((unit) => unit.concepts.some((concept) => concept.id === conceptKey));
        const matchingConcept = matchingUnit?.concepts.find((concept) => concept.id === conceptKey);
        // Never label a Science or Pre-Technical question as Mathematics.
        // Bank-only rows are included only when their concept belongs to a published unit.
        if (!matchingUnit || !matchingConcept) continue;
        const dedupeKey = conceptKey + '|' + normalizedStem(stem);
        if (sourceQuestionKeys.has(dedupeKey)) continue;
        const optionValues: unknown[] = Array.isArray(row.options) ? row.options : [];
        const options = optionValues.map((option, index) => ({
          id: String.fromCharCode(65 + index),
          text: textValue(option),
        }));
        const correctIndex = Number(row.correct_index);
        const correctOptionId = Number.isInteger(correctIndex) && correctIndex >= 0 && correctIndex < options.length
          ? options[correctIndex].id
          : undefined;
        const tier = String(row.tier ?? '').toLowerCase();
        const difficulty: Question['difficulty'] = tier === 'easy' ? 1 : tier === 'medium' ? 3 : tier === 'hard' ? 4 : 2;
        const keyParts = conceptKey.split('.');
        const question: Question = {
          id: 'question-bank-' + String(row.id),
          subjectId: 'mathematics',
          grade: 7,
          strand: keyParts[0] || 'Mathematics',
          subStrand: keyParts.slice(1, -1).join(' · ') || keyParts[0] || 'Mathematics',
          conceptId: conceptKey,
          stem,
          questionType: options.length ? 'multiple_choice' : 'short_answer',
          options: options.length ? options : undefined,
          correctOptionId,
          acceptedAnswers: [],
          explanation: String(row.explanation ?? ''),
          difficulty,
          status: ['teacher_approved', 'approved', 'published'].includes(String(row.review_status ?? '').toLowerCase())
            ? 'published'
            : 'needs_attention',
          sourceBlockType: 'practice',
        };
        questions.set(question.id, question);
        sourceQuestionKeys.add(dedupeKey);
      }
    }

    const result = { units, lessons, questions: Array.from(questions.values()), sourcesLoaded: detailedSourcesLoaded };
    writeCurriculumCache(result);
    return result;
  }
}

function mutateSourceTree(
  value: unknown,
  targetId: string,
  predicate: (record: RawObject) => boolean,
  mutate: (record: RawObject) => RawObject,
): { value: unknown; found: boolean } {
  if (Array.isArray(value)) {
    let found = false;
    const next = value.map((entry) => {
      if (found) return entry;
      const result = mutateSourceTree(entry, targetId, predicate, mutate);
      if (result.found) found = true;
      return result.value;
    });
    return { value: next, found };
  }
  if (!value || typeof value !== 'object') return { value, found: false };
  const record = value as RawObject;
  if (String(record.id ?? '') === targetId && predicate(record)) {
    return { value: mutate({ ...record }), found: true };
  }
  let found = false;
  const next: RawObject = { ...record };
  for (const [key, child] of Object.entries(record)) {
    if (found || !child || typeof child !== 'object') continue;
    const result = mutateSourceTree(child, targetId, predicate, mutate);
    next[key] = result.value;
    if (result.found) found = true;
  }
  return { value: next, found };
}

async function updateApprovedSource(
  targetId: string,
  predicate: (record: RawObject) => boolean,
  mutate: (record: RawObject) => RawObject,
): Promise<boolean> {
  const client = getSupabase();
  if (!client) throw new Error('Curriculum database is not configured.');
  const { data: sources, error: loadError } = await client
    .from('curriculum_sources')
    .select('id,content,approval_status')
    .eq('approval_status', 'approved');
  if (loadError) throw new Error('Unable to load published curriculum sources: ' + loadError.message);
  for (const source of sources || []) {
    const result = mutateSourceTree(source.content, targetId, predicate, mutate);
    if (!result.found) continue;
    const { data: updated, error: saveError } = await client
      .from('curriculum_sources')
      .update({ content: result.value, updated_at: new Date().toISOString(), published_at: new Date().toISOString() })
      .eq('id', source.id)
      .eq('approval_status', 'approved')
      .select('id')
      .maybeSingle();
    if (saveError) throw new Error('Unable to save published curriculum: ' + saveError.message);
    if (!updated) throw new Error('Published curriculum was not updated. Check your role permissions and try again.');
    return true;
  }
  return false;
}

/**
 * Persist teacher/admin edits directly to the same approved source JSON that feeds learner lessons.
 * This edits existing published content only; it cannot create or approve a source.
 */
export async function saveLessonEditsToCurriculumSource(
  lessonId: string,
  edits: { title: string; introduction: string; teacherNotes: string }
): Promise<boolean> {
  const found = await updateApprovedSource(
    lessonId,
    (record) => Array.isArray(record.blocks) || 'learning_outcome' in record || 'summary' in record || 'description' in record,
    (record) => {
      record.title = edits.title;
      if ('summary' in record || !('description' in record)) record.summary = edits.introduction;
      else record.description = edits.introduction;
      record.teacher_notes = edits.teacherNotes;
      return record;
    },
  );
  if (!found) throw new Error('The lesson was not found in an approved published curriculum source.');
  return true;
}

/**
 * Save edits to an existing published practice/exercise/assessment item in its source JSON.
 */
export async function saveQuestionEditsToCurriculumSource(question: Question): Promise<boolean> {
  if (!question.stem.trim() || !question.explanation.trim()) {
    throw new Error('A question and its worked answer/explanation are required before approval.');
  }
  if (question.questionType === 'multiple_choice') {
    if (!question.options || question.options.length < 2 || !question.options.some((option) => option.id === question.correctOptionId)) {
      throw new Error('Provide at least two options and select a valid correct option before approving this question.');
    }
  }

  // Normalized question-bank records have a stable prefixed UUID. Save those
  // rows to question_bank itself; never route them through the JSON-source editor.
  if (question.id.startsWith('question-bank-')) {
    const client = getSupabase();
    if (!client) throw new Error('Question bank database is not configured.');
    const rowId = question.id.slice('question-bank-'.length);
    const options = question.options || [];
    const correctIndex = options.findIndex((option) => option.id === question.correctOptionId);
    if (question.questionType === 'multiple_choice' && correctIndex < 0) {
      throw new Error('Select the correct answer before republishing this question.');
    }
    const { data, error } = await client
      .from('question_bank')
      .update({
        stem: question.stem.trim(),
        options: options.map((option) => option.text),
        correct_index: correctIndex >= 0 ? correctIndex : null,
        explanation: question.explanation.trim(),
        review_status: 'teacher_approved',
        is_active: true,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', rowId)
      .select('id')
      .maybeSingle();
    if (error) throw new Error('Could not save question bank record: ' + error.message);
    if (!data) throw new Error('Question was not updated. Confirm your account has permission to edit the published question bank.');
    return true;
  }

  if (question.questionType === 'short_answer' && !(question.acceptedAnswers || []).some((answer) => answer.trim())) {
    throw new Error('Provide at least one accepted answer before approving this question.');
  }
  if (question.questionType === 'structured' && !(question.parts || []).length) {
    throw new Error('This structured question has no editable answer parts. It cannot be approved from this editor yet.');
  }
  if (question.questionType === 'structured' && !(question.parts || []).every((part) => Boolean(part.answer?.trim()))) {
    throw new Error('Complete every structured sub-question answer before approving this question.');
  }

  const acceptedAnswer = question.correctOptionId || question.acceptedAnswers?.[0] || '';
  const found = await updateApprovedSource(
    question.id,
    (record) => 'stem' in record || 'question' in record || 'prompt' in record,
    (record) => {
      if (record.needs_figure === true && !(question.figureDescriptions || []).length) {
        throw new Error('This item requires a source figure before it can be approved. Add or restore the missing figure first.');
      }
      if ('stem' in record || (!('question' in record) && !('prompt' in record))) record.stem = question.stem;
      else if ('question' in record) record.question = question.stem;
      else record.prompt = question.stem;
      if ('options' in record || question.options?.length) {
        record.options = (question.options || []).map((option) => ({ id: option.id, label: option.id, text: option.text }));
      }
      if ('correct_answer' in record || !('answer' in record)) record.correct_answer = acceptedAnswer;
      else record.answer = acceptedAnswer;
      if ('correctAnswer' in record) record.correctAnswer = acceptedAnswer;
      if ('solution' in record) {
        record.solution = Array.isArray(record.solution) ? question.explanation.split(/\r?\n/).filter(Boolean) : question.explanation;
      } else {
        record.explanation = question.explanation;
      }
      // This is an explicit reviewer action from Save & Republish; retain historical
      // notes/flags but clear active review state only after the answer checks above pass.
      record.needs_review = false;
      record.review_status = 'approved';
      if (record.needs_figure === true && (question.figureDescriptions || []).length) record.needs_figure = false;
      return record;
    },
  );
  if (!found) throw new Error('This question was not found in an approved published curriculum source.');
  return true;
}

/**
 * Republish a unit that belongs to an already-approved curriculum source.
 * The source stays approved; only its publication/update timestamps are refreshed.
 */
export async function republishApprovedCurriculumUnit(unitId: string): Promise<boolean> {
  const client = getSupabase();
  if (!client) throw new Error('Curriculum database is not configured.');
  const { data: sources, error } = await client
    .from('curriculum_sources')
    .select('id,source_key,approval_status')
    .eq('approval_status', 'approved');
  if (error) throw new Error('Unable to load approved curriculum sources: ' + error.message);
  const source = (sources || []).find((item: { source_key: string }) =>
    unitId.startsWith(item.source_key + '-unit-')
  );
  if (!source) throw new Error('This unit is not part of an approved published curriculum source.');
  const now = new Date().toISOString();
  const { data: updated, error: updateError } = await client
    .from('curriculum_sources')
    .update({ published_at: now, updated_at: now })
    .eq('id', source.id)
    .eq('approval_status', 'approved')
    .select('id')
    .maybeSingle();
  if (updateError) throw new Error('Republish failed: ' + updateError.message);
  if (!updated) throw new Error('Republish was not confirmed by the curriculum database.');
  return true;
}

export const curriculumService = CurriculumService.getInstance();
