import { POST as handlePost } from '@/src/lib/server/functions/manage-question-bank';

export const runtime = 'nodejs';
export const maxDuration = 60;
export async function POST(request: Request) { return handlePost(request); }
