import { POST as handlePost } from '@/src/lib/server/functions/admin-provision-user';

export const runtime = 'nodejs';
export async function POST(request: Request) { return handlePost(request); }
