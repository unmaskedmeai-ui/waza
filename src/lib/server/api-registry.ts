export type ApiAuthContext = { userId: string; role: string; schoolId: string | null; schoolName: string | null; phone: string | null; guardianPhone: string | null };
export type CompatRequest = { headers: { authorization?: string; [key: string]: any }; query: Record<string, string>; params: Record<string, string>; body: any; authContext?: ApiAuthContext };
export type CompatResponse = { statusCode: number; headers: Record<string, string>; payload: any; status(code: number): CompatResponse; json(value: any): CompatResponse; setHeader(name: string, value: string): void };
export type ApiHandler = (req: CompatRequest, res: CompatResponse) => Promise<unknown> | unknown;
export type RouteDefinition = { method: string; path: string; roles: string[]; handler: ApiHandler };
export const routes: RouteDefinition[] = [];
export function registerApiRoute(method: string, path: string, roles: string[], handler: ApiHandler) { routes.push({ method, path, roles, handler }); }
