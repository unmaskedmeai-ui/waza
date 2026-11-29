import { POST as handlePost } from '@/src/lib/server/functions/extend-learner-subscription';

export const runtime = 'nodejs';
export async function POST(request: Request) { return handlePost(request); }
