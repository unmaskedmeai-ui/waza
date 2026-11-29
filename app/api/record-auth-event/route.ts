import { POST as handlePost } from '@/src/lib/server/functions/record-auth-event';

export const runtime = 'nodejs';
export async function POST(request: Request) { return handlePost(request); }
