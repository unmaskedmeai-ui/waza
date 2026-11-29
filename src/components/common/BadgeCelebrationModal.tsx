import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import {
  Award,
  Flame,
  Target,
  Sparkles,
  Zap,
  Compass,
  Trophy,
  TrendingUp,
  Volume2,
  X,
  Star,
  CheckCircle2,
  ArrowRight,
  Share2,
} from 'lucide-react';
import { Badge } from '../../types/waza';
import { speakTeacherVoice, stopTeacherVoice } from '../../services/aiService';

interface BadgeCelebrationModalProps {
  badge: Badge | null;
  isOpen: boolean;
  onClose: () => void;
  onViewBadges?: () => void;
}

export const BadgeCelebrationModal: React.FC<BadgeCelebrationModalProps> = ({
  badge,
  isOpen,
  onClose,
  onViewBadges,
}) => {
  useEffect(() => {
    if (isOpen && badge) {
      // Trigger festive confetti burst
      try {
        confetti({
          particleCount: 100,
          spread: 80,
          origin: { y: 0.6 },
          colors: ['#2563EB', '#10B981', '#F59E0B', '#8B5CF6'],
        });
      } catch (e) {
        // ignore
      }

      // Natural teacher voice encouragement
      if (badge.encouragementVoiceText) {
        speakTeacherVoice(badge.encouragementVoiceText);
      }
    } else {
      stopTeacherVoice();
    }
  }, [isOpen, badge]);

  if (!isOpen || !badge) return null;

  const getIcon = (name: string) => {
    switch (name) {
      case 'Flame':
        return <Flame className="w-12 h-12 text-amber-500 fill-amber-500 animate-bounce" />;
      case 'Target':
        return <Target className="w-12 h-12 text-rose-500" />;
      case 'Sparkles':
        return <Sparkles className="w-12 h-12 text-indigo-500" />;
      case 'Zap':
        return <Zap className="w-12 h-12 text-amber-400 fill-amber-400" />;
      case 'Compass':
        return <Compass className="w-12 h-12 text-blue-500" />;
      case 'Trophy':
        return <Trophy className="w-12 h-12 text-yellow-500 fill-yellow-500" />;
      case 'TrendingUp':
        return <TrendingUp className="w-12 h-12 text-emerald-500" />;
      default:
        return <Award className="w-12 h-12 text-blue-600 fill-blue-100" />;
    }
  };

  const handleReplayVoice = () => {
    if (badge.encouragementVoiceText) {
      speakTeacherVoice(badge.encouragementVoiceText);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-blue-100 overflow-hidden relative text-center">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors z-10"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Decorative Top Sunburst Glow */}
        <div className="bg-gradient-to-b from-blue-600 via-indigo-600 to-indigo-700 p-8 text-white relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(255,255,255,0.25),transparent_70%)]" />

          {/* Insignia Card */}
          <div className="relative z-10">
            <div className="w-24 h-24 mx-auto rounded-2xl bg-white shadow-xl flex items-center justify-center mb-4 border-4 border-amber-300 transform hover:scale-105 transition-transform">
              {getIcon(badge.iconName)}
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-xs text-[11px] font-bold text-amber-200 uppercase tracking-widest mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Milestone Achieved</span>
            </div>

            <h2 className="text-2xl font-black tracking-tight text-white">{badge.name}</h2>
            <div className="text-xs text-blue-100 font-medium mt-1">
              Category: <span className="capitalize">{badge.category.replace('_', ' ')}</span>
            </div>
          </div>
        </div>

        {/* Card Body */}
        <div className="p-6 space-y-4">
          {/* Points reward banner */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 font-bold text-sm shadow-xs font-mono">
            <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
            <span>+{badge.rewardPoints} Waza Points Earned</span>
          </div>

          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-sans max-w-sm mx-auto">
            {badge.description}
          </p>

          {/* AI Teacher Voice Audio Bubble */}
          <div className="p-3.5 bg-purple-50/70 border border-purple-200/80 rounded-2xl text-left space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-purple-900">
                <span className="w-2 h-2 rounded-full bg-purple-600 animate-pulse" />
                <span>Waza AI Teacher Encouragement</span>
              </div>
              <button
                onClick={handleReplayVoice}
                className="p-1 text-purple-700 hover:text-purple-900 hover:bg-purple-100 rounded-lg text-xs flex items-center gap-1 font-semibold"
                title="Replay Voice Encouragement"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>Hear Voice</span>
              </button>
            </div>
            <p className="text-xs text-slate-700 italic leading-relaxed">
              "{badge.encouragementVoiceText}"
            </p>
          </div>

          {/* Action buttons */}
          <div className="pt-2 flex flex-col gap-2">
            <button
              onClick={() => {
                onClose();
                if (onViewBadges) onViewBadges();
              }}
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-2 active:scale-98"
            >
              <span>View in Badges Collection</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-colors"
            >
              Continue Learning
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
