export async function checkHealth(ping: () => Promise<unknown>) {
  const timestamp = new Date().toISOString();
  try {
    await ping();
    return Response.json({
      status: "ok",
      service: "agentfence",
      database: "ok",
      timestamp,
    });
  } catch {
    return Response.json(
      {
        status: "degraded",
        service: "agentfence",
        database: "unavailable",
        timestamp,
      },
      { status: 503 },
    );
  }
}
