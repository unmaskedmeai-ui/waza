import { NextRequest } from 'next/server';
import { handleApiRequest } from '../../../../../../src/lib/server/api-runtime';

export const runtime = 'nodejs';

export async function PATCH(request: NextRequest) { return handleApiRequest(request, request.nextUrl.pathname); }
