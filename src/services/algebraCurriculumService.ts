import algebraJson from '../../curriculum/sources/waza_g7_strand2_algebra.json';
import { EnrichedSubStrandItem } from '../data/cbcMathematicsCurriculum';
import { Unit, Lesson, Question } from '../types/waza';

export interface AlgebraCurriculumDataset {
  meta: typeof algebraJson.meta;
  strand: typeof algebraJson.strand;
  /**
   * The committed Algebra source currently contains topic names and count metadata
   * only. Do not substitute the separate legacy hard-coded content for the source.
   */
  subStrands: EnrichedSubStrandItem[];
}

export class AlgebraCurriculumService {
  private static instance: AlgebraCurriculumService;
  private readonly dataset: AlgebraCurriculumDataset;

  private constructor() {
    this.dataset = {
      meta: algebraJson.meta,
      strand: algebraJson.strand,
      subStrands: [],
    };
  }

  public static getInstance(): AlgebraCurriculumService {
    if (!AlgebraCurriculumService.instance) {
      AlgebraCurriculumService.instance = new AlgebraCurriculumService();
    }
    return AlgebraCurriculumService.instance;
  }

  public getDataset(): AlgebraCurriculumDataset {
    return this.dataset;
  }

  public getSubStrands(): EnrichedSubStrandItem[] {
    return this.dataset.subStrands;
  }

  /**
   * Never promote a metadata-only manifest or alternate hard-coded content into
   * lessons/questions. The full Algebra examples, exercises, answers and solutions
   * must be supplied in the source JSON before these are mapped.
   */
  public parseAndMapAlgebraCurriculum(): { units: Unit[]; lessons: Record<string, Lesson>; questions: Question[] } {
    return { units: [], lessons: {}, questions: [] };
  }

  public validateIntegrity(): { success: boolean; message: string; stats: Record<string, number | string> } {
    const topics = Array.isArray(algebraJson.strand.topics) ? algebraJson.strand.topics : [];
    const hasDetailedBlocks = topics.some((topic: any) =>
      Array.isArray(topic.concepts) ||
      Array.isArray(topic.blocks) ||
      Array.isArray(topic.assessments),
    );
    return {
      success: hasDetailedBlocks,
      message: hasDetailedBlocks
        ? 'Algebra source contains detailed blocks and can be reviewed for mapping.'
        : 'Algebra source is a topic/count manifest only. Detailed examples, exercises, assessment questions, answers and worked solutions are required before import into learner lessons.',
      stats: {
        topicsCount: topics.length,
        declaredExamples: Number(algebraJson.meta.stats.examples ?? 0),
        declaredExerciseItems: Number(algebraJson.meta.stats.exercise_items ?? 0),
        declaredAssessmentItems: Number(algebraJson.meta.stats.assessment_items ?? 0),
        importedUnits: 0,
        importedLessons: 0,
        importedQuestions: 0,
      },
    };
  }
}

export const algebraService = AlgebraCurriculumService.getInstance();
