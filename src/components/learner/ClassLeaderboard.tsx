import React, { useState } from 'react';
import {
  Trophy,
  Award,
  Flame,
  Star,
  Users,
  Sparkles,
  Heart,
  ChevronRight,
  TrendingUp,
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface ClassmateEntry {
  id: string;
  name: string;
  isCurrentUser?: boolean;
  avatarInitial: string;
  points: number;
  badgesCount: number;
  streakDays: number;
  recentBadgeName: string;
  cheerCount: number;
}

interface ClassLeaderboardProps {
  currentUserPoints: number;
  currentUserStreak: number;
  currentUserBadgesCount: number;
  classNameTitle?: string;
  onNavigateToBadges?: () => void;
}

export const ClassLeaderboard: React.FC<ClassLeaderboardProps> = ({
  currentUserPoints,
  currentUserStreak,
  currentUserBadgesCount,
  classNameTitle = 'Grade 7 Alpha',
  onNavigateToBadges,
}) => {
  const [timeframe, setTimeframe] = useState<'weekly' | 'all_time'>('weekly');
  const [cheeredIds, setCheeredIds] = useState<Record<string, boolean>>({});
  const [cheerNotice, setCheerNotice] = useState<string | null>(null);

  // Class cohort data
  const initialClassmates: ClassmateEntry[] = [
    {
      id: 'cm-1',
      name: 'Wanjiku Kamau',
      avatarInitial: 'W',
      points: timeframe === 'weekly' ? 18 : 52,
      badgesCount: 6,
      streakDays: 21,
      recentBadgeName: 'Algebra Master',
      cheerCount: 14,
    },
    {
      id: 'cm-2',
      name: 'Zawadi Otieno',
      avatarInitial: 'Z',
      points: timeframe === 'weekly' ? 14 : 44,
      badgesCount: 5,
      streakDays: 14,
      recentBadgeName: 'Geometry Master',
      cheerCount: 11,
    },
    {
      id: 'current-user',
      name: 'Amani Mwangi (You)',
      isCurrentUser: true,
      avatarInitial: 'A',
      points: currentUserPoints,
      badgesCount: currentUserBadgesCount,
      streakDays: currentUserStreak,
      recentBadgeName: 'Concept Master',
      cheerCount: 9,
    },
    {
      id: 'cm-3',
      name: 'Baraka Kiprop',
      avatarInitial: 'B',
      points: timeframe === 'weekly' ? 9 : 31,
      badgesCount: 3,
      streakDays: 6,
      recentBadgeName: 'Mistake Crusher',
      cheerCount: 7,
    },
    {
      id: 'cm-4',
      name: 'Kiprono Cheruiyot',
      avatarInitial: 'K',
      points: timeframe === 'weekly' ? 6 : 24,
      badgesCount: 2,
      streakDays: 3,
      recentBadgeName: 'Weekly Streak',
      cheerCount: 5,
    },
  ];

  // Sort by points descending
  const sorted = [...initialClassmates].sort((a, b) => b.points - a.points);

  const handleCheer = (id: string, name: string) => {
    if (cheeredIds[id]) return;
    setCheeredIds((prev) => ({ ...prev, [id]: true }));
    setCheerNotice(`High-five sent to ${name.replace(' (You)', '')}!`);

    try {
      confetti({
        particleCount: 25,
        spread: 45,
        origin: { y: 0.8 },
        colors: ['#F59E0B', '#2563EB', '#EC4899'],
      });
    } catch (e) {
      // ignore
    }

    setTimeout(() => {
      setCheerNotice(null);
    }, 2400);
  };

  return (
    <div className="waza-card p-5 space-y-4">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-500 fill-amber-500" />
            <h3 className="text-sm font-bold text-slate-900">
              Class Cohort Leaderboard · {classNameTitle}
            </h3>
          </div>
          <p className="text-[11px] text-slate-500">
            Celebrate consistent learning, badges earned, and peer encouragement.
          </p>
        </div>

        {/* Timeframe switch */}
        <div className="flex items-center bg-slate-100 p-0.5 rounded-lg text-xs font-semibold self-start sm:self-auto">
          <button
            onClick={() => setTimeframe('weekly')}
            className={`px-3 py-1 rounded-md transition-all ${
              timeframe === 'weekly' ? 'bg-white text-blue-800 shadow-xs font-bold' : 'text-slate-600'
            }`}
          >
            This Week
          </button>
          <button
            onClick={() => setTimeframe('all_time')}
            className={`px-3 py-1 rounded-md transition-all ${
              timeframe === 'all_time' ? 'bg-white text-blue-800 shadow-xs font-bold' : 'text-slate-600'
            }`}
          >
            All-Time
          </button>
        </div>
      </div>

      {/* Class Collective Goal Widget */}
      <div className="p-3 bg-gradient-to-r from-blue-50/70 via-indigo-50/50 to-white rounded-xl border border-blue-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div className="space-y-0.5">
          <div className="flex items-center gap-1.5 font-bold text-blue-900">
            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
            <span>Weekly Class Cohort Mission</span>
          </div>
          <p className="text-[11px] text-slate-600">
            Complete 250 concept exercises together. Progress: <span className="font-mono font-bold text-blue-800">218 / 250</span> (87%)
          </p>
        </div>
        <div className="w-full sm:w-32 bg-slate-200 h-2 rounded-full overflow-hidden shrink-0">
          <div className="bg-blue-600 h-full rounded-full" style={{ width: '87%' }} />
        </div>
      </div>

      {/* Cheer toast feedback */}
      {cheerNotice && (
        <div className="p-2 bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold rounded-lg flex items-center justify-between animate-in fade-in">
          <span>{cheerNotice}</span>
          <span className="text-[11px] text-amber-700">★ +1 Community Spirit</span>
        </div>
      )}

      {/* Leaderboard Table / Roster */}
      <div className="divide-y divide-slate-100 overflow-hidden">
        {sorted.map((item, idx) => {
          const rank = idx + 1;
          const isUser = item.isCurrentUser;
          const isCheered = cheeredIds[item.id];

          return (
            <div
              key={item.id}
              className={`py-3 px-3 rounded-xl transition-all flex items-center justify-between text-xs ${
                isUser
                  ? 'bg-blue-50/80 border border-blue-200 shadow-xs'
                  : 'hover:bg-slate-50'
              }`}
            >
              {/* Rank & User Info */}
              <div className="flex items-center gap-3">
                <div
                  className={`w-6 h-6 rounded-md flex items-center justify-center font-mono font-bold text-xs shrink-0 ${
                    rank === 1
                      ? 'bg-amber-100 text-amber-800 ring-1 ring-amber-300'
                      : rank === 2
                      ? 'bg-slate-200 text-slate-800'
                      : rank === 3
                      ? 'bg-amber-50 text-amber-700'
                      : 'text-slate-400'
                  }`}
                >
                  {rank}
                </div>

                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 text-white ${
                    isUser
                      ? 'bg-blue-700 ring-2 ring-blue-300'
                      : rank === 1
                      ? 'bg-amber-600'
                      : 'bg-slate-600'
                  }`}
                >
                  {item.avatarInitial}
                </div>

                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5 font-bold text-slate-900">
                    <span className={isUser ? 'text-blue-900' : ''}>{item.name}</span>
                    {rank === 1 && (
                      <span className="text-[10px] bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded font-mono">
                        Lead
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 flex items-center gap-2">
                    <span className="flex items-center gap-1 text-amber-700 font-semibold">
                      <Flame className="w-3 h-3 fill-amber-500 text-amber-500" />
                      {item.streakDays}d streak
                    </span>
                    <span>·</span>
                    <span className="text-slate-600 truncate max-w-[140px] sm:max-w-none">
                      Recent: {item.recentBadgeName}
                    </span>
                  </div>
                </div>
              </div>

              {/* Points & Cheer Action */}
              <div className="flex items-center gap-3 shrink-0">
                {/* Badges count pill */}
                <div
                  onClick={isUser && onNavigateToBadges ? onNavigateToBadges : undefined}
                  className={`hidden sm:flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold ${
                    isUser
                      ? 'bg-white border-blue-200 text-blue-700 cursor-pointer hover:bg-blue-100'
                      : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}
                  title={`${item.badgesCount} Badges Unlocked`}
                >
                  <Award className="w-3.5 h-3.5 text-blue-600" />
                  <span>{item.badgesCount} Badges</span>
                </div>

                {/* Score */}
                <div className="text-right min-w-[55px]">
                  <div className="text-sm font-extrabold font-mono text-blue-900 tabular-nums">
                    {item.points} pts
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {item.cheerCount + (isCheered ? 1 : 0)} cheers
                  </div>
                </div>

                {/* Cheer Button */}
                {!isUser ? (
                  <button
                    onClick={() => handleCheer(item.id, item.name)}
                    disabled={isCheered}
                    className={`p-1.5 rounded-lg border transition-all flex items-center gap-1 text-[11px] font-semibold ${
                      isCheered
                        ? 'bg-rose-50 text-rose-600 border-rose-200'
                        : 'bg-white hover:bg-rose-50 text-slate-500 hover:text-rose-600 border-slate-200'
                    }`}
                    title="Send a High Five / Cheer"
                  >
                    <Heart className={`w-3.5 h-3.5 ${isCheered ? 'fill-rose-500 text-rose-500' : ''}`} />
                    <span className="hidden sm:inline">{isCheered ? 'Cheered' : 'Cheer'}</span>
                  </button>
                ) : (
                  <div className="w-12 text-center text-[10px] font-bold text-blue-600 uppercase">
                    You
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
