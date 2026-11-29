import { MASTERY_THRESHOLDS } from '../config/mastery';
import { Badge } from '../types/waza';

export interface MilestoneTriggerResult {
  newlyUnlockedBadge: Badge | null;
  updatedBadges: Badge[];
  pointsAwarded: number;
}

/**
 * Checks if achieving mastery on a concept unlocks a badge (e.g. Concept Master)
 */
export function evaluateConceptMasteryBadge(
  conceptTitle: string,
  score: number,
  badges: Badge[]
): MilestoneTriggerResult {
  if (score < MASTERY_THRESHOLDS.exceeding) {
    return { newlyUnlockedBadge: null, updatedBadges: badges, pointsAwarded: 0 };
  }

  let unlockedBadge: Badge | null = null;
  let points = 0;

  const updated = badges.map((b) => {
    // Check Concept Master generic badge
    if (b.id === 'badge-concept-master' && !b.unlocked) {
      unlockedBadge = {
        ...b,
        unlocked: true,
        unlockedAt: new Date().toISOString(),
        currentProgress: 1,
        encouragementVoiceText: `Hongera Amani! You scored ${score}% and mastered "${conceptTitle}". You have officially earned the Concept Master milestone badge!`,
      };
      points += b.rewardPoints;
      return unlockedBadge;
    }

    // Check Fractions Master if applicable
    if (b.id === 'badge-fractions-master' && conceptTitle.toLowerCase().includes('fraction')) {
      const nextProgress = Math.min(b.targetProgress, b.currentProgress + 1);
      const isNowUnlocked = nextProgress >= b.targetProgress && !b.unlocked;
      const mod = {
        ...b,
        currentProgress: nextProgress,
        unlocked: isNowUnlocked ? true : b.unlocked,
        unlockedAt: isNowUnlocked ? new Date().toISOString() : b.unlockedAt,
      };
      if (isNowUnlocked) {
        unlockedBadge = mod;
        points += b.rewardPoints;
      }
      return mod;
    }

    return b;
  });

  return {
    newlyUnlockedBadge: unlockedBadge,
    updatedBadges: updated,
    pointsAwarded: points,
  };
}

/**
 * Checks if advancing a streak unlocks Weekly Streak Achiever (7 days)
 */
export function evaluateStreakBadge(
  streakDays: number,
  badges: Badge[]
): MilestoneTriggerResult {
  let unlockedBadge: Badge | null = null;
  let points = 0;

  const updated = badges.map((b) => {
    if (b.id === 'badge-weekly-streak') {
      const nextProgress = Math.min(b.targetProgress, streakDays);
      const shouldUnlock = streakDays >= 7 && !b.unlocked;
      const mod = {
        ...b,
        currentProgress: nextProgress,
        unlocked: shouldUnlock ? true : b.unlocked,
        unlockedAt: shouldUnlock ? new Date().toISOString() : b.unlockedAt,
        encouragementVoiceText: `Incredible determination! With ${streakDays} continuous learning days, you have earned the Weekly Streak Achiever badge. Keep this strong learning habit going!`,
      };
      if (shouldUnlock) {
        unlockedBadge = mod;
        points += b.rewardPoints;
      }
      return mod;
    }
    return b;
  });

  return {
    newlyUnlockedBadge: unlockedBadge,
    updatedBadges: updated,
    pointsAwarded: points,
  };
}

/**
 * Checks if conquering a recurring error unlocks Mistake Crusher
 */
export function evaluateMistakeCrusherBadge(
  conqueredCount: number,
  badges: Badge[]
): MilestoneTriggerResult {
  let unlockedBadge: Badge | null = null;
  let points = 0;

  const updated = badges.map((b) => {
    if (b.id === 'badge-mistake-crusher') {
      const nextProgress = Math.min(b.targetProgress, conqueredCount);
      const shouldUnlock = conqueredCount >= b.targetProgress && !b.unlocked;
      const mod = {
        ...b,
        currentProgress: nextProgress,
        unlocked: shouldUnlock ? true : b.unlocked,
        unlockedAt: shouldUnlock ? new Date().toISOString() : b.unlockedAt,
      };
      if (shouldUnlock) {
        unlockedBadge = mod;
        points += b.rewardPoints;
      }
      return mod;
    }
    return b;
  });

  return {
    newlyUnlockedBadge: unlockedBadge,
    updatedBadges: updated,
    pointsAwarded: points,
  };
}

/**
 * Checks if improvement score triggers Personal Best
 */
export function evaluateImprovementBadge(
  oldScore: number,
  newScore: number,
  badges: Badge[]
): MilestoneTriggerResult {
  const gain = newScore - oldScore;
  if (gain < 15) {
    return { newlyUnlockedBadge: null, updatedBadges: badges, pointsAwarded: 0 };
  }

  let unlockedBadge: Badge | null = null;
  let points = 0;

  const updated = badges.map((b) => {
    if (b.id === 'badge-personal-best' && !b.unlocked) {
      unlockedBadge = {
        ...b,
        name: `Personal Best (+${gain}%)`,
        unlocked: true,
        unlockedAt: new Date().toISOString(),
        currentProgress: gain,
        encouragementVoiceText: `Spectacular growth! You advanced from ${oldScore}% to ${newScore}%, achieving a +${gain}% improvement and unlocking Personal Best.`,
      };
      points += b.rewardPoints;
      return unlockedBadge;
    }
    return b;
  });

  return {
    newlyUnlockedBadge: unlockedBadge,
    updatedBadges: updated,
    pointsAwarded: points,
  };
}
