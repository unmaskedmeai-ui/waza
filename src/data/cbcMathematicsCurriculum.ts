import { WHOLE_NUMBERS_DATA } from './numbers/wholeNumbersData';
import { FRACTIONS_DATA } from './numbers/fractionsData';
import { DECIMALS_DATA } from './numbers/decimalsData';
import { SQUARES_DATA } from './numbers/squaresData';
import { ConceptBlock, QuestionItem, SubStrandData } from './numbers/types';
import {
  ALGEBRA_SUBSTRANDS,
  MEASUREMENTS_SUBSTRANDS,
  GEOMETRY_SUBSTRANDS,
  DATA_HANDLING_SUBSTRANDS,
} from './curriculum/otherStrandsData';

export * from './numbers/types';

export interface EnrichedTopicItem {
  id: string;
  title: string;
  lessonNo: string;
  summary: string;
  narrative: string;
  interactiveType: 'place_value' | 'factors_basket' | 'fractions_flip' | 'square_numbers' | 'decimals_model' | 'none';
  blocks: ConceptBlock[];
}

export interface EnrichedSubStrandItem {
  name: string;
  id: string;
  topics: EnrichedTopicItem[];
}

export interface EnrichedStrandItem {
  name: string;
  id: string;
  subStrands: EnrichedSubStrandItem[];
}

export const COMPLETE_NUMBERS_SUBSTRANDS: SubStrandData[] = [
  WHOLE_NUMBERS_DATA,
  FRACTIONS_DATA,
  DECIMALS_DATA,
  SQUARES_DATA
];

// Complete 5 Strands of Kenya Grade 7 CBC Mathematics
export const CBC_MATHEMATICS_CURRICULUM: EnrichedStrandItem[] = [
  {
    name: 'Numbers Strand',
    id: 'numbers',
    subStrands: COMPLETE_NUMBERS_SUBSTRANDS.map((sub) => ({
      name: sub.title,
      id: sub.id,
      topics: sub.concepts.map((c) => ({
        id: c.id,
        title: c.title,
        lessonNo: c.lessonNo || `Lesson ${c.order}`,
        summary: c.summary,
        narrative: c.narrative || c.summary,
        interactiveType: c.interactiveType || 'place_value',
        blocks: c.blocks
      }))
    }))
  },
  {
    name: 'Algebra Strand',
    id: 'algebra',
    subStrands: ALGEBRA_SUBSTRANDS
  },
  {
    name: 'Measurements Strand',
    id: 'measurements',
    subStrands: MEASUREMENTS_SUBSTRANDS
  },
  {
    name: 'Geometry Strand',
    id: 'geometry',
    subStrands: GEOMETRY_SUBSTRANDS
  },
  {
    name: 'Data Handling Strand',
    id: 'data_handling',
    subStrands: DATA_HANDLING_SUBSTRANDS
  }
];

export type TopicItem = EnrichedTopicItem;
export type SubStrandItem = EnrichedSubStrandItem;
export type StrandItem = EnrichedStrandItem;
