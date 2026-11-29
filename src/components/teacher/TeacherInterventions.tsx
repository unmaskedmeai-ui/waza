import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  User,
  Plus,
  ArrowRight,
  BookOpen,
  Calendar,
  MessageSquare,
  ShieldAlert,
} from 'lucide-react';
import { Intervention } from '../../types/waza';

interface TeacherInterventionsProps {
  interventions: Intervention[];
  onUpdateStatus: (interventionId: string, newStatus: any, note?: string) => void;
  onAddIntervention: (inv: Intervention) => void;
}

export const TeacherInterventions: React.FC<TeacherInterventionsProps> = ({
  interventions,
  onUpdateStatus,
  onAddIntervention,
}) => {
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [selectedIntervention, setSelectedIntervention] = useState<Intervention | null>(
    interventions[0] || null
  );
  const [noteInput, setNoteInput] = useState('');

  const filtered = interventions.filter(
    (i) => filterStatus === 'all' || i.status === filterStatus
  );

  const handleStatusChange = (status: any) => {
    if (!selectedIntervention) return;
    onUpdateStatus(selectedIntervention.id, status, noteInput);
    setSelectedIntervention({ ...selectedIntervention, status });
    setNoteInput('');
  };

  return (
    <div className="space-y-6">
      {/* 1. Compact Top Strip with Only Necessities */}
      <div className="waza-card super-admin-overview-hero px-4 py-2.5 sm:px-5 sm:py-3 bg-gradient-to-r from-blue-700 via-indigo-600 to-violet-700 text-white rounded-2xl border border-white/25 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-white font-bold text-[11px] tracking-wider border border-white/25 shrink-0">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-300" />
            Remediation
          </span>
          <h2 className="text-sm sm:text-base font-extrabold tracking-tight text-white truncate">
            Early-Warning &amp; Catch-up Plans
          </h2>
          <span className="text-xs text-blue-200 hidden md:inline">
            · {filtered.length} Interventions Queued
          </span>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1 bg-black/20 p-1 rounded-xl border border-white/20 shrink-0 self-start sm:self-auto text-xs">
          {[
            { id: 'all', label: 'All' },
            { id: 'in_progress', label: 'In Progress' },
            { id: 'raised', label: 'Raised' },
            { id: 'resolved', label: 'Resolved' },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setFilterStatus(f.id)}
              className={`px-2.5 py-1 rounded-lg font-bold transition-colors cursor-pointer ${
                filterStatus === f.id ? 'bg-white text-blue-900 shadow-2xs' : 'text-white/80 hover:text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Grid: List on Left (5 cols), Remediation Plan Detail on Right (7 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-3">
          {filtered.map((inv) => {
            const isSelected = selectedIntervention?.id === inv.id;
            return (
              <div
                key={inv.id}
                onClick={() => setSelectedIntervention(inv)}
                className={`waza-card p-4 cursor-pointer transition-all space-y-2 text-xs ${
                  isSelected ? 'border-amber-500 bg-amber-50/40 ring-1 ring-amber-400' : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2.5 h-2.5 rounded-full ${
                        inv.severity === 'red' ? 'bg-rose-600' : 'bg-amber-500'
                      }`}
                    />
                    <span className="font-bold text-slate-900 text-sm">{inv.learnerName}</span>
                    <span className="text-slate-500">(G{inv.learnerGrade})</span>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      inv.status === 'resolved'
                        ? 'bg-emerald-50 text-emerald-800'
                        : inv.status === 'in_progress'
                        ? 'bg-blue-50 text-blue-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {inv.status.replace('_', ' ')}
                  </span>
                </div>

                <div className="text-slate-700">
                  Concept: <span className="font-semibold text-slate-900">{inv.conceptTitle}</span>
                </div>

                <div className="flex justify-between items-center text-[11px] text-slate-500 font-mono pt-1">
                  <span>Accuracy: {inv.evidence.accuracy}%</span>
                  <span>Mastery: {inv.evidence.masteryScore}%</span>
                  <span className="text-rose-600 font-bold">{inv.trigger.replace('_', ' ')}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected Intervention Detailed Plan */}
        <div className="lg:col-span-7">
          {selectedIntervention ? (
            <div className="waza-card p-6 space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Remediation Plan: {selectedIntervention.learnerName}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Grade {selectedIntervention.learnerGrade} · Raised:{' '}
                    {new Date(selectedIntervention.createdAt).toLocaleDateString()}
                  </p>
                </div>

                <span
                  className={`text-xs font-bold px-3 py-1 rounded-full ${
                    selectedIntervention.severity === 'red'
                      ? 'bg-rose-100 text-rose-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {selectedIntervention.severity.toUpperCase()} ALERT
                </span>
              </div>

              {/* Evidence Box */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs">
                <div className="font-bold text-slate-800">Diagnostic Evidence & Trend:</div>
                <div className="grid grid-cols-3 gap-2 text-center font-mono">
                  <div className="p-2 bg-white rounded border border-slate-200">
                    <div className="text-[10px] text-slate-400">Attempts</div>
                    <div className="text-base font-bold text-slate-800">
                      {selectedIntervention.evidence.attempts}
                    </div>
                  </div>
                  <div className="p-2 bg-white rounded border border-slate-200">
                    <div className="text-[10px] text-slate-400">Accuracy</div>
                    <div className="text-base font-bold text-rose-600">
                      {selectedIntervention.evidence.accuracy}%
                    </div>
                  </div>
                  <div className="p-2 bg-white rounded border border-slate-200">
                    <div className="text-[10px] text-slate-400">Mastery Score</div>
                    <div className="text-base font-bold text-amber-600">
                      {selectedIntervention.evidence.masteryScore}%
                    </div>
                  </div>
                </div>
                <p className="text-slate-600 text-xs italic pt-1">
                  "{selectedIntervention.evidence.recentTrend}"
                </p>
              </div>

              {/* Prescribed Actions */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Recommended Pedagogical Actions:
                </div>
                <div className="space-y-2">
                  {selectedIntervention.recommendedActions.map((act, idx) => (
                    <div key={idx} className="flex items-start gap-2.5 text-xs text-slate-700 bg-blue-50/50 p-2.5 rounded-lg border border-blue-100">
                      <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                      <span>{act}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Teacher Notes & Action update */}
              <div className="space-y-3 pt-3 border-t border-slate-100">
                <label className="block text-xs font-semibold text-slate-700">
                  Update Teacher Consultation Notes:
                </label>
                <textarea
                  rows={2}
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Record remediation session outcomes, homework assignment, parent contact..."
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-200 bg-white"
                />

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <div className="text-xs text-slate-500">
                    Current Status: <span className="font-bold text-slate-800 capitalize">{selectedIntervention.status.replace('_', ' ')}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleStatusChange('in_progress')}
                      className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-semibold rounded-lg border border-blue-200"
                    >
                      Mark In Progress
                    </button>
                    <button
                      onClick={() => handleStatusChange('resolved')}
                      className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-xs"
                    >
                      Resolve & Clear Alert
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="waza-card p-12 text-center text-xs text-slate-400">
              Select an intervention from the list to view evidence and assign catch-up workflows.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
