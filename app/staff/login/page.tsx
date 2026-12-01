import App from '../../../src/App';
import { createServerSupabaseClient } from '../../../src/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function AdministrationLoginRoute() {
  const supabase = await createServerSupabaseClient();
  if (supabase) await supabase.auth.getUser();
  return <App />;
}
