import { POST as handlePost } from '@/src/lib/server/functions/admin-learner-directory';

export const runtime = 'nodejs';
export async function POST(request: Request) { return handlePost(request); }
