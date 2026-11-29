import React from 'react';
import { AssessmentResult, HandwrittenSubmission, SubjectId } from '../../types/waza';
import { UnifiedAssessmentResultsSummary } from './UnifiedAssessmentResultsSummary';

interface LearnerResultsProps {
  results: AssessmentResult[];
  submissions: HandwrittenSubmission[];
  onReviewTest?: (resultId: string) => void;
  assignedSubjects?: SubjectId[];
  onNavigateToAssessments?: (subjectId: SubjectId) => void;
  onNavigateToPractice?: (subjectId: SubjectId) => void;
  onNavigateToLearn?: (subjectId: SubjectId, conceptId?: string) => void;
}

export const LearnerResults: React.FC<LearnerResultsProps> = ({
  results,
  submissions,
  assignedSubjects = ['mathematics'],
  onNavigateToAssessments,
  onNavigateToPractice,
  onNavigateToLearn,
}) => {
  return (
    <UnifiedAssessmentResultsSummary
      results={results}
      submissions={submissions}
      assignedSubjects={assignedSubjects}
      onNavigateToAssessments={onNavigateToAssessments}
      onNavigateToPractice={onNavigateToPractice}
      onNavigateToLearn={onNavigateToLearn}
    />
  );
};
