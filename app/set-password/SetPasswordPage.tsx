"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Session } from "@supabase/supabase-js";
import { getSupabase } from "../../src/services/supabaseService";

type StaffRole = "teacher" | "admin" | "super_admin";

export default function SetPasswordPage() {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [role, setRole] = useState<StaffRole | null>(null);
  const [checking, setChecking] = useState(true);
  const [saving, setSaving] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) {
      setError("WazaSchool authentication is not configured. Please contact support.");
      setChecking(false);
      return;
    }

    let active = true;
    const loadSession = async () => {
      const { data, error: sessionError } = await supabase.auth.getSession();
      if (!active) return;
      if (sessionError) setError(sessionError.message);
      if (data.session) {
        setSession(data.session);
        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("role,is_active,invitation_status")
          .eq("id", data.session.user.id)
          .maybeSingle();
        if (!active) return;
        if (profileError || !profile || !["teacher", "admin", "super_admin"].includes(profile.role) || (profile.is_active === false && profile.invitation_status !== "invited")) {
          setError("This secure link is not associated with an active WazaSchool staff account. Request a new password link.");
        } else {
          setRole(profile.role as StaffRole);
          setError("");
        }
      } else {
        setError("This password link is invalid or has expired. Request a new invitation or password reset email, then open the newest link.");
      }
      setChecking(false);
    };

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active || !nextSession) return;
      setSession(nextSession);
      window.setTimeout(() => { void loadSession(); }, 0);
    });
    void loadSession();

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setMessage("");
    if (!session || !role) {
      setError("Your secure password session is missing. Request a new email link.");
      return;
    }
    if (password.length < 4) {
      setError("Use at least 4 characters for your password.");
      return;
    }
    if (password !== confirmation) {
      setError("The passwords do not match. Check both fields and try again.");
      return;
    }

    const supabase = getSupabase();
    if (!supabase) {
      setError("WazaSchool authentication is unavailable. Please try again.");
      return;
    }

    setSaving(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (updateError) {
      setSaving(false);
      setError(updateError.message);
      return;
    }

    const { error: profileError } = await supabase
      .from("profiles")
      .update({ is_active: true, must_change_password: false, invitation_status: "active", updated_at: new Date().toISOString() })
      .eq("id", session.user.id);
    if (profileError) {
      console.error("Password saved, but staff profile status did not update:", profileError.message);
    }

    await supabase.auth.signOut();
    setSaving(false);
    setMessage("Your password has been saved. Sign in with your staff email and your new password.");
    setPassword("");
    setConfirmation("");
    window.setTimeout(() => router.replace("/staff/login"), 1200);
  };

  return (
    <main className="waza-auth-page min-h-screen min-h-[100dvh] w-full overflow-y-auto overscroll-y-contain flex items-start justify-center bg-slate-50 px-4 py-8">
      <section className="waza-card w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-xl sm:p-9">
        <div className="mb-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0F3577] text-xl font-black text-white">W</div>
          <p className="mt-4 text-xs font-bold uppercase tracking-widest text-blue-700">WazaSchool secure account setup</p>
          <h1 className="mt-2 text-2xl font-extrabold text-slate-950">Set your password</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">Create a new password and confirm it to activate your staff account.</p>
        </div>

        {checking ? (
          <div className="rounded-xl bg-blue-50 p-4 text-center text-sm text-blue-900" role="status">Verifying your secure link…</div>
        ) : error && !session ? (
          <div className="space-y-4">
            <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed text-amber-950" role="alert">{error}</p>
            <a href="/staff/login" className="block rounded-xl bg-[#175CD3] px-4 py-3 text-center text-sm font-bold text-white">Return to staff sign in</a>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            {error && <p className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800" role="alert">{error}</p>}
            {message && <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800" role="status">{message}</p>}
            {session?.user.email && <p className="break-all rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600">Account: <strong>{session.user.email}</strong>{role && <span className="ml-2 capitalize">({role.replace("_", " ")})</span>}</p>}
            <div>
              <label htmlFor="new-password" className="mb-1.5 block text-sm font-semibold text-slate-800">New password</label>
              <input id="new-password" type={showPassword ? "text" : "password"} autoComplete="new-password" minLength={4} required value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-600 focus:ring-4 focus:ring-blue-100" placeholder="At least 4 characters" />
            </div>
            <div>
              <label htmlFor="confirm-password" className="mb-1.5 block text-sm font-semibold text-slate-800">Confirm new password</label>
              <input id="confirm-password" type={showPassword ? "text" : "password"} autoComplete="new-password" minLength={8} required value={confirmation} onChange={(event) => setConfirmation(event.target.value)} className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-600 focus:ring-4 focus:ring-blue-100" placeholder="Enter the same password again" />
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-600">
              <input type="checkbox" checked={showPassword} onChange={(event) => setShowPassword(event.target.checked)} />
              Show passwords
            </label>
            <button type="submit" disabled={saving || !role || !session} className="w-full rounded-xl bg-[#175CD3] px-4 py-3 text-sm font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60">
              {saving ? "Saving password…" : "Save new password"}
            </button>
          </form>
        )}
      </section>
    </main>
  );
}
