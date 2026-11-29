import React from 'react';
import {
  LayoutDashboard,
  BookOpen,
  Dumbbell,
  CheckSquare,
  Video,
  Sparkles,
  Lock,
  Home,
  UserRound,
} from 'lucide-react';

interface LearnerMobileBottomNavProps {
  activeTab: string;
  onSelectTab: (tabId: string) => void;
  isSubscriptionOverdue?: boolean;
  onOpenAskAi?: () => void;
}

export const LearnerMobileBottomNav: React.FC<LearnerMobileBottomNavProps> = ({
  activeTab,
  onSelectTab,
  isSubscriptionOverdue = false,
  onOpenAskAi,
}) => {
  const tabs = [
    { id: 'overview', label: 'Home', icon: Home, requiresAccess: false },
    { id: 'ask_waza_ai', label: 'Ask Waza', icon: Sparkles, requiresAccess: true, highlight: true },
    { id: 'profile', label: 'Profile', icon: UserRound, requiresAccess: false },
  ];

  return (
    <nav
      aria-label="Mobile Navigation"
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[#d9b76b]/30 bg-gradient-to-r from-[#071321] via-[#0b192c] to-[#102746] px-3 py-1.5 text-white shadow-[0_-8px_25px_rgba(7,19,33,0.28)] transition-all"
      style={{ paddingBottom: 'max(6px, env(safe-area-inset-bottom))' }}
    >
      <div className="mx-auto flex max-w-md items-center justify-around gap-3">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          const isLocked = isSubscriptionOverdue && tab.requiresAccess;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                if (tab.id === 'profile') { window.dispatchEvent(new CustomEvent('waza:open-profile')); return; }
                if (isLocked) { onSelectTab('billing'); return; }
                if (tab.id === 'ask_waza_ai' && onOpenAskAi) { onOpenAskAi(); return; }
                onSelectTab(tab.id);
              }}
              className={`flex-1 flex flex-col items-center justify-center py-1 px-2 rounded-2xl relative transition-all duration-200 cursor-pointer min-w-0 ${
                isActive
                  ? tab.highlight
                    ? 'text-[#f2d28a]'
                    : 'text-[#f2d28a]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {/* Active Indicator Top Pill */}
              {isActive && (
                <span
                  className={`absolute -top-1.5 w-6 h-1 rounded-full ${
                    'bg-[#f59e0b]'
                  } shadow-xs`}
                />
              )}

              {/* Icon Container */}
              <div
                className={`w-9 h-8 rounded-xl flex items-center justify-center transition-all ${
                  isActive
                    ? tab.highlight
                      ? 'bg-[#f59e0b] text-[#071321] scale-105'
                      : 'bg-white/10 text-white scale-105'
                    : tab.highlight
                    ? 'bg-[#f59e0b] text-[#071321] shadow-md shadow-amber-500/20 hover:bg-amber-300'
                    : 'text-white/80 hover:bg-white/10'
                }`}
              >
                {isLocked ? (
                  <Lock className="w-4 h-4 text-rose-500" />
                ) : (
                  <Icon
                    className={`w-5 h-5 ${
                      tab.highlight && isActive ? 'fill-[#071321]' : ''
                    }`}
                  />
                )}
              </div>

              {/* Label */}
              <span
                className={`text-[10px] font-bold tracking-tight truncate max-w-full leading-tight mt-0.5 ${
                  isActive
                    ? tab.highlight
                      ? 'text-[#f2d28a] font-extrabold'
                      : 'text-white font-extrabold'
                    : isLocked
                    ? 'text-rose-300'
                    : 'text-slate-300'
                }`}
              >
                {isLocked ? 'Locked' : tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
