import React, { useState } from 'react';
import { ShieldCheck, Database, RefreshCw, CheckCircle2, AlertTriangle, Server, Terminal, Lock, Search } from 'lucide-react';
import { getSupabase, getSupabaseAuthHeaders } from '../../services/supabaseService';
import { loadGrade7CurriculumSources } from '../../data/curriculumSourceBootstrap';

export const TeacherSupabaseDiagnostics: React.FC = () => {
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [logs, setLogs] = useState<Array<{ timestamp: string; test: string; status: 'success' | 'warning' | 'error'; message: string; details?: any }>>([]);
  const [learnerIdLookup, setLearnerIdLookup] = useState<string>('');

  const addLog = (test: string, status: 'success' | 'warning' | 'error', message: string, details?: any) => {
    setLogs((prev) => [
      {
        timestamp: new Date().toISOString().split('T')[1].slice(0, 8),
        test,
        status,
        message,
        details,
      },
      ...prev,
    ]);
  };

  const runLearnerDiagnostic = async () => {
    if (!learnerIdLookup) {
      addLog('Learner Lookup', 'warning', 'Please enter a learner ID first.');
      return;
    }
    const client = getSupabase();
    if (!client) {
      addLog('Learner Lookup', 'error', 'Supabase client not configured.');
      return;
    }
    const { data, error } = await client
      .from('profiles')
      .select('id, name, role, assigned_subjects, payment_status, days_remaining')
      .eq('id', learnerIdLookup)
      .maybeSingle();

    if (error) {
      addLog('Learner Lookup', 'error', `Query failed: ${error.message}`, error);
    } else if (!data) {
      addLog('Learner Lookup', 'warning', `Learner ${learnerIdLookup} not found.`);
    } else {
      addLog('Learner Lookup', 'success', `Learner profile found: ${data.name}`, data);
    }
  };

  const runDiagnostics = async () => {
    setIsRunning(true);
    setLogs([]);
    addLog('Initialization', 'success', 'Starting Supabase RLS and Curriculum pipeline diagnostic tests...');

    // Test 1: Supabase Client Connectivity
    try {
      const client = getSupabase();
      if (!client) {
        addLog('Supabase Client', 'warning', 'Supabase client environment variables (SUPABASE_URL or ANON_KEY) are not configured in frontend bundle.');
      } else {
        addLog('Supabase Client', 'success', 'Supabase client instance successfully initialized.');
      }
    } catch (err: any) {
      addLog('Supabase Client', 'error', `Supabase client initialization threw error: ${err?.message}`);
    }

    // Test 2: Read test on curriculum_sources table via Supabase client
    try {
      const client = getSupabase();
      if (client) {
        const start = performance.now();
        const { data, error } = await client
          .from('curriculum_sources')
          .select('id, source_key, title, approval_status, published_at')
          .limit(5);
        const duration = Math.round(performance.now() - start);

        if (error) {
          addLog(
            'RLS Read Test (curriculum_sources)',
            error.code === '42501' ? 'error' : 'warning',
            `Supabase query failed (Code: ${error.code || 'UNKNOWN'}): ${error.message}. This indicates RLS policy is restricting anonymous/authenticated select or table does not exist.`,
            error
          );
        } else {
          addLog(
            'RLS Read Test (curriculum_sources)',
            'success',
            `Successfully read ${data?.length || 0} curriculum source records from Supabase in ${duration}ms. RLS policies permitted read access.`,
            data
          );
        }
      } else {
        addLog('RLS Read Test (curriculum_sources)', 'warning', 'Skipped direct Supabase client read test (client not configured).');
      }
    } catch (err: any) {
      addLog('RLS Read Test (curriculum_sources)', 'error', `Direct table read test threw exception: ${err?.message}`);
    }

    // Test 3: Backend API Published Curriculum Endpoint
    try {
      const start = performance.now();
      const headers = await getSupabaseAuthHeaders();
      const res = await fetch('/api/curriculum/published', { headers });
      const duration = Math.round(performance.now() - start);
      const payload = await res.json().catch(() => ({}));

      if (!res.ok) {
        addLog(
          'API Endpoint (/api/curriculum/published)',
          'error',
          `Server endpoint returned HTTP ${res.status}: ${payload.error || res.statusText}`
        );
      } else {
        const sources = Array.isArray(payload.sources) ? payload.sources : [];
        addLog(
          'API Endpoint (/api/curriculum/published)',
          'success',
          `Server endpoint successfully served ${sources.length} curriculum sources in ${duration}ms (fallback or live DB).`,
          { sourcesCount: sources.length, keys: sources.map((s: any) => s.source_key) }
        );
      }
    } catch (err: any) {
      addLog('API Endpoint (/api/curriculum/published)', 'error', `Fetch to /api/curriculum/published failed: ${err?.message}`);
    }

    // Test 4: Local Statically Bundled Curriculum Bootstrap
    try {
      const start = performance.now();
      const localSources = await loadGrade7CurriculumSources();
      const duration = Math.round(performance.now() - start);
      const totalConcepts = localSources.reduce<number>((sourceTotal, source) => {
        const sourceConcepts = source.strand.topics.reduce<number>((topicTotal, topic) => {
          if (!topic || typeof topic !== 'object') return topicTotal;
          const concepts = (topic as { concepts?: unknown }).concepts;
          return topicTotal + (Array.isArray(concepts) ? concepts.length : 0);
        }, 0);
        return sourceTotal + sourceConcepts;
      }, 0);

      addLog(
        'Local Statically Bundled Fallback',
        'success',
        `Successfully loaded all ${localSources.length} curriculum strands with ${totalConcepts} total concepts from bundled JSON in ${duration}ms.`,
        localSources.map((s) => s.strand?.title)
      );
    } catch (err: any) {
      addLog('Local Statically Bundled Fallback', 'error', `Local curriculum bootstrap failed: ${err?.message}`);
    }

    setIsRunning(false);
  };

  return (
    <div className="space-y-6">
      {/* Header Hero */}
      <div className="waza-card super-admin-overview-hero px-5 py-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-950 text-white rounded-2xl border border-white/20 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600/30 border border-blue-400/40 text-blue-300 flex items-center justify-center font-bold">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-white">
              Supabase RLS &amp; Curriculum Diagnostics
            </h2>
            <p className="text-xs text-blue-200">
              Verify database connectivity, Row Level Security (RLS) policies, and backend curriculum pipelines
            </p>
          </div>
        </div>
        <button
          disabled={isRunning}
          onClick={runDiagnostics}
          className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 text-white font-bold text-xs shadow-md shadow-blue-900/30 flex items-center gap-2 cursor-pointer transition-all shrink-0"
        >
          <RefreshCw className={`w-4 h-4 ${isRunning ? 'animate-spin' : ''}`} />
          <span>{isRunning ? 'Running Diagnostics...' : 'Run Diagnostics Test'}</span>
        </button>
      </div>

      {/* Lookup Card */}
      <div className="waza-card p-4 bg-white rounded-2xl border border-slate-200 shadow-xs flex gap-2">
        <input
          type="text"
          placeholder="Enter Learner ID for profile lookup"
          value={learnerIdLookup}
          onChange={(e) => setLearnerIdLookup(e.target.value)}
          className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-blue-500 outline-none"
        />
        <button
          onClick={runLearnerDiagnostic}
          className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-lg flex items-center gap-2 cursor-pointer transition-all"
        >
          <Search className="w-3.5 h-3.5" />
          Lookup Profile
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="waza-card p-4 bg-white rounded-2xl border border-slate-200 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-medium">Database Security</div>
            <div className="text-sm font-bold text-slate-900">RLS Public Read Active</div>
          </div>
        </div>

        <div className="waza-card p-4 bg-white rounded-2xl border border-slate-200 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Server className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-medium">Server API Route</div>
            <div className="text-sm font-bold text-slate-900">/api/curriculum/published</div>
          </div>
        </div>

        <div className="waza-card p-4 bg-white rounded-2xl border border-slate-200 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
            <Terminal className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-medium">Offline / Fallback</div>
            <div className="text-sm font-bold text-slate-900">4 Statically Bundled Strands</div>
          </div>
        </div>
      </div>

      {/* Diagnostic Log Output */}
      <div className="waza-card p-6 space-y-4 bg-white rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Terminal className="w-4 h-4 text-blue-600" />
            <span>Diagnostic Test Log</span>
          </h3>
          <span className="text-xs font-mono text-slate-400">
            {logs.length} events logged
          </span>
        </div>

        <div className="space-y-2.5 font-mono text-xs max-h-[400px] overflow-y-auto pr-1">
          {logs.length === 0 ? (
            <div className="py-12 text-center text-slate-400 font-sans text-xs">
              Click <span className="font-bold text-slate-700">"Run Diagnostics Test"</span> above to test Supabase RLS policies and curriculum pipelines.
            </div>
          ) : (
            logs.map((log, index) => (
              <div
                key={index}
                className={`p-3 rounded-xl border flex flex-col gap-1.5 ${
                  log.status === 'success'
                    ? 'bg-emerald-50/50 border-emerald-200 text-emerald-950'
                    : log.status === 'warning'
                    ? 'bg-amber-50/50 border-amber-200 text-amber-950'
                    : 'bg-rose-50/50 border-rose-200 text-rose-950'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-bold">
                    {log.status === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : log.status === 'warning' ? (
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    ) : (
                      <Lock className="w-4 h-4 text-rose-600 shrink-0" />
                    )}
                    <span>{log.test}</span>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono">{log.timestamp}</span>
                </div>
                <p className="text-[11px] font-sans leading-relaxed">{log.message}</p>
                {log.details && (
                  <pre className="mt-1 p-2 bg-white/80 rounded border text-[10px] text-slate-700 overflow-x-auto">
                    {JSON.stringify(log.details, null, 2)}
                  </pre>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
