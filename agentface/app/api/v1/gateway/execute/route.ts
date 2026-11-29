import { execute } from "@/server/gateway/service";
export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const result = await execute(body, request.headers.get("authorization"));
  return Response.json(result.body, { status: result.status });
}
