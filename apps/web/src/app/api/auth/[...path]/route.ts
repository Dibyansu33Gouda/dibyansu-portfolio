import { getNeonAuth } from "@/lib/auth/server";

type RouteContext = { params: Promise<{ path: string[] }> };

async function handle(
  method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH",
  request: Request,
  context: RouteContext,
): Promise<Response> {
  const auth = await getNeonAuth();
  if (!auth) {
    return Response.json({ error: "Neon Auth is not configured" }, { status: 503 });
  }
  return auth.handler()[method](request, context);
}

export async function GET(request: Request, context: RouteContext) {
  return handle("GET", request, context);
}

export async function POST(request: Request, context: RouteContext) {
  return handle("POST", request, context);
}

export async function PUT(request: Request, context: RouteContext) {
  return handle("PUT", request, context);
}

export async function DELETE(request: Request, context: RouteContext) {
  return handle("DELETE", request, context);
}

export async function PATCH(request: Request, context: RouteContext) {
  return handle("PATCH", request, context);
}
