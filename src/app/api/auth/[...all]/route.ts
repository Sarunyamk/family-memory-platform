import { handleAuthRequest } from "@/server/auth/handler";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return handleAuthRequest(request);
}

export async function POST(request: Request) {
  return handleAuthRequest(request);
}
