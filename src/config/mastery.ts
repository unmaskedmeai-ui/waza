const readThreshold = (value: string | undefined, fallback: number) => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 0 && parsed <= 100 ? parsed : fallback;
};

const configuredExceeding = readThreshold(process.env.NEXT_PUBLIC_MASTERY_THRESHOLD_EE, 80);
const configuredMeeting = readThreshold(process.env.NEXT_PUBLIC_MASTERY_THRESHOLD_ME, 60);
const meeting = Math.max(40, Math.min(99, configuredMeeting));
const exceeding = Math.max(meeting + 1, Math.min(100, configuredExceeding));

export const MASTERY_THRESHOLDS = { exceeding, meeting } as const;

export function getCompetencyLevel(score: number): 'EE' | 'ME' | 'AE' | 'BE' {
  if (score >= MASTERY_THRESHOLDS.exceeding) return 'EE';
  if (score >= MASTERY_THRESHOLDS.meeting) return 'ME';
  if (score >= 40) return 'AE';
  return 'BE';
}

export function hasMastery(score: number): boolean {
  return score >= MASTERY_THRESHOLDS.exceeding;
}
