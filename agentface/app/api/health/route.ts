export async function GET() {
  return Response.json({
    status: "ok",
    service: "agentfence",
    timestamp: new Date().toISOString(),
  });
}
