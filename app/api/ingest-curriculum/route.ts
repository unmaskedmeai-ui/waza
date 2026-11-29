import { POST as handlePost } from '@/src/lib/server/functions/ingest-curriculum';

export const runtime = 'nodejs';
export const maxDuration = 60;
export async function POST(request: Request) { return handlePost(request); }
