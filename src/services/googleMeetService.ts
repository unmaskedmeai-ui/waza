import { getSupabase } from './supabaseService';
import { SubjectId } from '../types/waza';

export interface GoogleMeetUser {
  uid: string;
  displayName?: string;
  email?: string;
  photoURL?: string;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient(options: { client_id: string; scope: string; callback: (response: { access_token?: string; error?: string }) => void }): { requestAccessToken(): void };
          revoke(token: string, callback?: () => void): void;
        };
      };
    };
  }
}

let cachedAccessToken: string | null = null;
let cachedGoogleUser: GoogleMeetUser | null = null;

export interface OnlineClassSession {
  id: string;
  title: string;
  subjectId: SubjectId;
  grade: number;
  teacherName: string;
  teacherEmail?: string;
  meetUrl: string;
  meetingCode?: string;
  calendarEventId?: string;
  googleSpaceName?: string;
  targetAllLearners?: boolean;
  targetLearnerIds?: string[];
  scheduledStartTime: string;
  scheduledEndTime: string;
  status: 'live' | 'upcoming' | 'completed' | 'cancelled';
  description?: string;
  topicTitle?: string;
  createdAt: string;
}

// Memory / Local Store for persisted active online class records across app sessions
const SESSIONS_STORAGE_KEY = 'waza_online_class_sessions_v1';

export function getSavedOnlineClasses(): OnlineClassSession[] {
  try {
    const raw = localStorage.getItem(SESSIONS_STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch (err) {
    console.error('Failed to parse saved online classes:', err);
    return [];
  }
}

export function cacheOnlineClasses(sessions: OnlineClassSession[]): void {
  try {
    if (typeof window !== 'undefined') window.localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(sessions));
  } catch (err) { console.warn('Failed to cache online classes:', err); }
}

function mapDatabaseSession(row: any): OnlineClassSession {
  return {
    id: String(row.id), title: String(row.title || 'Online class'),
    subjectId: row.subject_id as SubjectId, grade: Number(row.grade || 7),
    teacherName: String(row.teacher_name || 'Educator'), teacherEmail: row.teacher_email || undefined,
    meetUrl: String(row.meet_url || ''), meetingCode: row.meeting_code || undefined,
    calendarEventId: row.calendar_event_id || undefined, googleSpaceName: row.google_space_name || undefined,
    targetAllLearners: row.target_all_learners !== false,
    targetLearnerIds: Array.isArray(row.target_learner_ids) ? row.target_learner_ids.map(String) : [],
    scheduledStartTime: String(row.scheduled_start_time || row.created_at),
    scheduledEndTime: String(row.scheduled_end_time || row.created_at),
    status: row.status as OnlineClassSession['status'], description: row.description || undefined,
    topicTitle: row.topic_title || undefined, createdAt: String(row.created_at || row.scheduled_start_time),
  };
}

/** Supabase is the shared source of truth; browser storage is only a cache. */
export async function loadOnlineClasses(): Promise<OnlineClassSession[]> {
  const supabase = getSupabase();
  if (!supabase) throw new Error('Supabase is not configured. Online classes cannot be shared between accounts.');
  const { data, error } = await supabase.from('online_class_sessions')
    .select('id,title,subject_id,grade,teacher_name,teacher_email,meet_url,meeting_code,calendar_event_id,google_space_name,target_all_learners,target_learner_ids,scheduled_start_time,scheduled_end_time,status,description,topic_title,school_name,created_at,created_by')
    .order('created_at', { ascending: false });
  if (error) {
    console.error('Unable to load shared online classes:', error);
    throw new Error('Could not load shared online classes. Check your school access and Supabase connection.');
  }
  const sessions = (data || []).map(mapDatabaseSession);
  cacheOnlineClasses(sessions);
  return sessions;
}

export async function persistOnlineClass(session: OnlineClassSession): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) throw new Error('Supabase is not configured. The meeting was not shared with learners.');
  const { data: authData, error: authError } = await supabase.auth.getUser();
  const user = authData?.user;
  if (authError || !user) throw new Error('Sign in to your WazaSchool account before publishing a meeting to learners.');
  const { data: profile, error: profileError } = await supabase.from('profiles')
    .select('school_name,is_active,role').eq('id', user.id).maybeSingle();
  if (profileError || !profile || profile.is_active === false) {
    throw new Error('Your active WazaSchool profile could not be verified, so the meeting was not shared.');
  }
  const payload = {
    id: session.id, title: session.title, subject_id: session.subjectId, grade: session.grade,
    teacher_name: session.teacherName, teacher_email: session.teacherEmail || user.email || null,
    meet_url: session.meetUrl, meeting_code: session.meetingCode || null,
    calendar_event_id: session.calendarEventId || null, google_space_name: session.googleSpaceName || null,
    target_all_learners: session.targetAllLearners !== false,
    target_learner_ids: Array.isArray(session.targetLearnerIds) ? [...new Set(session.targetLearnerIds)] : [],
    scheduled_start_time: session.scheduledStartTime, scheduled_end_time: session.scheduledEndTime,
    status: session.status, description: session.description || null, topic_title: session.topicTitle || null,
    school_name: profile.school_name || null, created_by: user.id,
  };
  const { error } = await supabase.from('online_class_sessions').upsert(payload, { onConflict: 'id' });
  if (error) {
    console.error('Unable to publish online class:', error);
    throw new Error('The meeting was created, but WazaSchool could not share it. Verify your role and school access.');
  }
}

export async function removeOnlineClass(session: OnlineClassSession): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.from('online_class_sessions').delete().eq('id', session.id);
  if (error) {
    console.error('Unable to remove shared online class:', error);
    throw new Error('WazaSchool could not remove this session. Check that you own it or have school-admin access.');
  }
}

export function saveOnlineClasses(sessions: OnlineClassSession[]): void {
  // Compatibility helper: cache only. Shared writes must use persistOnlineClass.
  cacheOnlineClasses(sessions);
}

// Google Meet access uses Google Identity Services directly. Supabase remains the
// application's only user authentication and profile system.
export const initAuth = (
  onAuthSuccess?: (user: GoogleMeetUser, token: string) => void,
  onAuthFailure?: () => void
) => {
  if (cachedAccessToken && cachedGoogleUser) onAuthSuccess?.(cachedGoogleUser, cachedAccessToken);
  else onAuthFailure?.();
  return () => undefined;
};

export const googleSignIn = async (): Promise<{ user: GoogleMeetUser; accessToken: string } | null> => {
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  const oauth2 = typeof window !== 'undefined' ? window.google?.accounts?.oauth2 : undefined;
  if (!clientId) throw new Error('Set NEXT_PUBLIC_GOOGLE_CLIENT_ID to connect Google Meet.');
  if (!oauth2) throw new Error('Google Identity Services has not loaded. Refresh the page and retry.');

  const accessToken = await new Promise<string>((resolve, reject) => {
    const client = oauth2.initTokenClient({
      client_id: clientId,
      scope: 'openid email profile https://www.googleapis.com/auth/meetings.space.created https://www.googleapis.com/auth/calendar.events',
      callback: (response) => {
        if (response.error || !response.access_token) reject(new Error(response.error || 'Google did not return an access token.'));
        else resolve(response.access_token);
      },
    });
    client.requestAccessToken();
  });

  const profileResponse = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!profileResponse.ok) throw new Error('Google account details could not be loaded.');
  const profile = await profileResponse.json();
  cachedAccessToken = accessToken;
  cachedGoogleUser = {
    uid: String(profile.sub || ''),
    displayName: String(profile.name || profile.email || 'Google Account'),
    email: profile.email ? String(profile.email) : undefined,
    photoURL: profile.picture ? String(profile.picture) : undefined,
  };
  return { user: cachedGoogleUser, accessToken };
};

export const getAccessToken = async (): Promise<string | null> => cachedAccessToken;

export const googleSignOut = async (): Promise<void> => {
  if (cachedAccessToken && typeof window !== 'undefined') {
    window.google?.accounts?.oauth2?.revoke(cachedAccessToken);
  }
  cachedAccessToken = null;
  cachedGoogleUser = null;
};

/**
 * Creates an instant Google Meet Space via the Google Meet REST API v2
 * POST https://meet.googleapis.com/v2/spaces
 */
export async function createInstantMeetSpace(title: string): Promise<{
  meetUrl: string;
  meetingCode: string;
  name: string;
}> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('Not authenticated. Please connect your Google account first.');
  }

  // 1. Try Google Meet REST API v2 (spaces endpoint)
  try {
    const res = await fetch('https://meet.googleapis.com/v2/spaces', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        config: {
          accessType: 'OPEN',
        },
      }),
    });

    if (res.ok) {
      const data = await res.json();
      const meetUrl = data.meetingUri;
      if (!meetUrl) throw new Error('Google Meet did not return a meeting link.');
      return {
        meetUrl,
        meetingCode: data.meetingCode || data.name?.replace('spaces/', '') || '',
        name: data.name || '',
      };
    }
  } catch (err) {
    console.warn('Google Meet API v2 spaces call failed, falling back to Calendar Conference Meet link:', err);
  }

  // 2. Fallback: Create instant Google Calendar event with conferenceData Google Meet link
  const now = new Date();
  const endTime = new Date(now.getTime() + 60 * 60 * 1000); // 1 hour duration
  const requestId = `meet-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  const calendarRes = await fetch(
    'https://www.googleapis.com/calendar/v3/calendars/primary/events?conferenceDataVersion=1&sendUpdates=all',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        summary: `Live Online Class: ${title}`,
        description: `Live interactive online class hosted via Google Meet on WazaSchool CBC platform.`,
        start: { dateTime: now.toISOString() },
        end: { dateTime: endTime.toISOString() },
        conferenceData: {
          createRequest: {
            requestId,
            conferenceSolutionKey: { type: 'hangoutsMeet' },
          },
        },
      }),
    }
  );

  if (!calendarRes.ok) {
    const errorData = await calendarRes.json().catch(() => ({}));
    throw new Error(errorData.error?.message || `Failed to create Google Meet session (${calendarRes.status})`);
  }

  const calData = await calendarRes.json();
  const meetEntry = calData.conferenceData?.entryPoints?.find(
    (ep: any) => ep.entryPointType === 'video'
  );

  const meetUrl = meetEntry?.uri || calData.hangoutLink;
  if (!meetUrl) throw new Error('Google did not return a Meet link. Check Calendar API permissions.');
  const meetingCode = meetUrl.replace('https://meet.google.com/', '').split('?')[0];

  return {
    meetUrl,
    meetingCode,
    name: calData.id,
  };
}

/**
 * Schedules an online learning class in Google Calendar with Google Meet video link
 */
export async function scheduleMeetClass({
  title,
  description,
  subjectId,
  grade,
  startTime,
  durationMinutes = 45,
  teacherName,
  teacherEmail,
  learnerEmails = [],
  targetAllLearners = true,
  targetLearnerIds = [],
}: {
  title: string;
  description: string;
  subjectId: SubjectId;
  grade: number;
  startTime: string; // ISO string
  durationMinutes?: number;
  teacherName: string;
  teacherEmail?: string;
  learnerEmails?: string[];
  targetAllLearners?: boolean;
  targetLearnerIds?: string[];
}): Promise<OnlineClassSession> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('Not authenticated with Google. Please sign in with Google first.');
  }

  const start = new Date(startTime);
  if (!Number.isFinite(start.getTime()) || start.getTime() <= Date.now()) throw new Error('Choose a future date and time for the online class.');
  if (!Number.isFinite(durationMinutes) || durationMinutes < 5 || durationMinutes > 240) throw new Error('Class duration must be between 5 minutes and 4 hours.');
  const end = new Date(start.getTime() + durationMinutes * 60 * 1000);
  const requestId = `sched-meet-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  const attendees = learnerEmails
    .filter((email) => email && email.includes('@'))
    .map((email) => ({ email }));

  const res = await fetch(
    'https://www.googleapis.com/calendar/v3/calendars/primary/events?conferenceDataVersion=1&sendUpdates=all',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        summary: `[Grade ${grade}] ${title}`,
        description: `${description}\n\nSubject: ${subjectId.replace('_', ' ').toUpperCase()}\nEducator: ${teacherName}\nHosted on WazaSchool Online Learning platform with Google Meet.`,
        start: { dateTime: start.toISOString() },
        end: { dateTime: end.toISOString() },
        attendees,
        conferenceData: {
          createRequest: {
            requestId,
            conferenceSolutionKey: { type: 'hangoutsMeet' },
          },
        },
      }),
    }
  );

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error?.message || `Failed to schedule Google Meet class (${res.status})`);
  }

  let eventData = await res.json();
  const getMeetUrl = (event: any): string | undefined => {
    const meetEntry = event.conferenceData?.entryPoints?.find(
      (ep: any) => ep.entryPointType === 'video'
    );
    return meetEntry?.uri || event.hangoutLink || undefined;
  };

  // Google creates conference data asynchronously. Poll the event briefly rather
  // than treating a still-pending Meet link as a failed schedule.
  let meetUrl = getMeetUrl(eventData);
  for (let attempt = 0; !meetUrl && eventData.id && attempt < 8; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    const refreshRes = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/primary/events/${encodeURIComponent(eventData.id)}?conferenceDataVersion=1`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (!refreshRes.ok) {
      const refreshError = await refreshRes.json().catch(() => ({}));
      console.warn('Google Calendar conference link is not ready yet:', refreshError.error?.message || refreshRes.status);
      continue;
    }
    eventData = await refreshRes.json();
    meetUrl = getMeetUrl(eventData);
  }

  if (!meetUrl) {
    // Avoid leaving an unlinked Calendar event behind when Google never provides
    // the conference details.
    if (eventData.id) {
      await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/primary/events/${encodeURIComponent(eventData.id)}?sendUpdates=all`,
        { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } }
      ).catch((cleanupError) => console.warn('Could not clean up the incomplete Calendar event:', cleanupError));
    }
    throw new Error('Google Calendar accepted the event but did not provide a Meet link after waiting. No WazaSchool lesson was published; please retry and check that Google Calendar and Meet are enabled.');
  }
  const meetingCode = meetUrl.replace('https://meet.google.com/', '').split('?')[0];

  const newSession: OnlineClassSession = {
    id: crypto.randomUUID(),
    title,
    subjectId,
    grade,
    teacherName,
    teacherEmail,
    meetUrl,
    meetingCode,
    calendarEventId: eventData.id,
    targetAllLearners,
    targetLearnerIds: targetAllLearners ? [] : [...new Set(targetLearnerIds)],
    scheduledStartTime: start.toISOString(),
    scheduledEndTime: end.toISOString(),
    status: 'upcoming',
    description,
    createdAt: new Date().toISOString(),
  };

  await persistOnlineClass(newSession);
  cacheOnlineClasses([newSession, ...getSavedOnlineClasses().filter((item) => item.id !== newSession.id)]);

  return newSession;
}

/**
 * Deletes a scheduled class event from Google Calendar (Requires user confirmation before invoking)
 */
export async function deleteScheduledClassEvent(calendarEventId: string): Promise<boolean> {
  const token = await getAccessToken();
  if (!token) return false;

  try {
    const res = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/primary/events/${calendarEventId}`,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
    return res.ok || res.status === 404;
  } catch (err) {
    console.error('Error deleting calendar event:', err);
    return false;
  }
}
