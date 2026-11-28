import { NextRequest } from "next/server";
import { GET as getProjectBySlug } from "@/app/api/projects/[slug]/route";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  return getProjectBySlug(req, context);
}
