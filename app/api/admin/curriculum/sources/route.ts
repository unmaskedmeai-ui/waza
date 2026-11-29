import { NextRequest } from 'next/server';
import { handleApiRequest } from '../../../../../src/lib/server/api-runtime';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) { return handleApiRequest(request, request.nextUrl.pathname); }
