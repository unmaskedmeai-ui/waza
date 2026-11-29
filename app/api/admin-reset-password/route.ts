import { POST as handlePost } from '@/src/lib/server/functions/admin-reset-password';

export const runtime = 'nodejs';
export async function POST(request: Request) { return handlePost(request); }
