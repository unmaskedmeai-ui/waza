export interface QuestionPart {
  label: string;
  text: string;
  answer?: string;
  solution?: string[];
}

export interface QuestionItem {
  id: string;
  n: number;
  stem: string;
  parts?: QuestionPart[];
  answer: string | null;
  solution: string[];
  type?: 'open' | 'mcq';
  options?: { label: string; text: string }[];
  needsFigure?: boolean;
  figureDescriptions?: string[];
  sourceTables?: string[];
  sourceFlags?: string[];
  diagramType?: string;
}

export interface ExampleItem {
  id: string;
  n: number;
  question: string;
  solution: string[];
  diagramType?: string;
  figureDescriptions?: string[];
  sourceTables?: string[];
  sourceFlags?: string[];
}

export interface ExplanationBlock {
  type: 'explanation';
  id: string;
  heading?: string;
  paragraphs: string[];
  diagramType?: string;
  figureDescriptions?: string[];
  sourceTables?: string[];
}

export interface ExamplesBlock {
  type: 'examples';
  id: string;
  items: ExampleItem[];
}

export interface ExerciseBlock {
  type: 'exercise' | 'practice';
  id: string;
  label: string;
  instructions?: string;
  items: QuestionItem[];
}

export type ConceptBlock = ExplanationBlock | ExamplesBlock | ExerciseBlock;

export interface ConceptItem {
  id: string;
  title: string;
  order: number;
  lessonNo?: string;
  summary: string;
  narrative?: string;
  interactiveType?: 'place_value' | 'factors_basket' | 'fractions_flip' | 'square_numbers' | 'decimals_model' | 'none';
  blocks: ConceptBlock[];
}

export interface AssessmentItem {
  id: string;
  title: string;
  covers: string[];
  items: QuestionItem[];
}

export interface SubStrandData {
  id: string;
  title: string;
  order: number;
  concepts: ConceptItem[];
  assessments: AssessmentItem[];
}
