import React, { useEffect, useState } from 'react';
import { Video, Radio, Calendar, ExternalLink, X, CheckCircle2 } from 'lucide-react';
import { loadOnlineClasses, OnlineClassSession } from '../../services/googleMeetService';
import { getSupabase } from '../../services/supabaseService';

export const OnlineClassInviteNotification: React.FC = () => {
  const [activeInvite, setActiveInvite] = useState<OnlineClassSession | null>(null);
  const [dismissedIds, setDismissedIds] = useState<string[]>(() => {
    try {
      const raw = sessionStorage.getItem('waza_dismissed_invites');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    let mounted = true;
    const maybeShowInvite = (sessions: OnlineClassSession[]) => {
      const now = Date.now();
      const candidate = sessions.find((session) => {
        const createdAt = new Date(session.createdAt).getTime();
        return !dismissedIds.includes(session.id) &&
          (session.status === 'live' || (Number.isFinite(createdAt) && now - createdAt < 15 * 60 * 1000));
      });
      if (mounted) setActiveInvite(candidate || null);
    };

    void loadOnlineClasses()
      .then(maybeShowInvite)
      .catch((error) => console.warn('Could not load shared class invitations:', error));

    const supabase = getSupabase();
    let channel: any = null;
    if (supabase) {
      channel = supabase
        .channel('public:online_class_sessions')
        .on('postgres_changes', {
          event: '*',
          schema: 'public',
          table: 'online_class_sessions',
        }, (payload) => {
          if (payload.eventType === 'DELETE') {
            const deletedId = String((payload.old as any)?.id || '');
            if (deletedId) setActiveInvite((current) => current?.id === deletedId ? null : current);
          }
          void loadOnlineClasses()
            .then(maybeShowInvite)
            .catch((error) => console.warn('Could not refresh shared class invitations:', error));
        })
        .subscribe((status) => {
          if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
            console.warn('Supabase Realtime is not available for online class invitations:', status);
          }
        });
    }

    return () => {
      mounted = false;
      if (channel && supabase) void supabase.removeChannel(channel);
    };
  }, [dismissedIds]);

  const handleDismiss = () => {
    if (!activeInvite) return;
    const updatedDismissed = [...dismissedIds, activeInvite.id];
    setDismissedIds(updatedDismissed);
    try {
      sessionStorage.setItem('waza_dismissed_invites', JSON.stringify(updatedDismissed));
    } catch {}
    setActiveInvite(null);
  };

  if (!activeInvite) return null;

  return (
    <div className="fixed inset-0 z-[200] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-300">
      <div className="waza-card max-w-lg w-full bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 rounded-3xl p-6 sm:p-7 shadow-2xl border-2 border-emerald-400 text-white space-y-5 relative overflow-hidden animate-in zoom-in-95 duration-300">
        <div className="absolute -right-12 -top-12 w-40 h-40 bg-emerald-500/20 blur-3xl rounded-full pointer-events-none" />
        <div className="flex items-start justify-between gap-3 relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-slate-950 flex items-center justify-center shrink-0 shadow-lg shadow-emerald-500/30 animate-bounce">
              <Video className="w-6 h-6" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-extrabold text-[10px] tracking-wider uppercase border border-emerald-500/30">
                <Radio className="w-3 h-3 animate-pulse" />
                <span>Live Lesson Invitation</span>
              </div>
              <h2 className="text-lg sm:text-xl font-black text-white mt-1 tracking-tight">Teacher Invited You to Online Class!</h2>
            </div>
          </div>
          <button type="button" onClick={handleDismiss} className="text-slate-400 hover:text-white p-1.5 rounded-xl hover:bg-white/10 transition-colors cursor-pointer" aria-label="Dismiss invitation">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-4 bg-white/10 backdrop-blur-md rounded-2xl border border-white/15 space-y-3 relative z-10">
          <div className="space-y-1">
            <span className="text-[10px] uppercase font-mono text-cyan-300 tracking-wider">Grade {activeInvite.grade} · {activeInvite.subjectId.replace('_', ' ').toUpperCase()}</span>
            <h3 className="text-base sm:text-lg font-extrabold text-white leading-snug">{activeInvite.title}</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-blue-100 pt-1">
            <div className="flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>Host: <strong className="text-white">{activeInvite.teacherName}</strong></span>
            </div>
            <div className="flex items-center gap-2 font-mono text-emerald-300">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>Code: {activeInvite.meetingCode || 'Google Meet'}</span>
            </div>
          </div>
          {activeInvite.description && <p className="text-xs text-slate-300 bg-black/20 p-2.5 rounded-xl border border-white/10 leading-relaxed">{activeInvite.description}</p>}
          <p className="text-[11px] text-blue-100/80">Scheduled: {new Date(activeInvite.scheduledStartTime).toLocaleString()}</p>
        </div>
        <div className="flex items-center justify-end gap-3 pt-2 relative z-10">
          <button type="button" onClick={handleDismiss} className="px-4 py-2.5 text-xs font-bold text-slate-300 hover:text-white hover:bg-white/10 rounded-xl transition-colors cursor-pointer">Dismiss / Join Later</button>
          <a href={activeInvite.meetUrl} target="_blank" rel="noopener noreferrer" onClick={handleDismiss} className="flex items-center gap-2 px-6 py-3 bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-slate-950 font-black text-xs rounded-xl shadow-lg shadow-emerald-500/30 transition-all cursor-pointer">
            <span>Join Google Meet Now</span>
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </div>
    </div>
  );
};
