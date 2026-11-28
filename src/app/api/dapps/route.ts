import { NextRequest } from "next/server";
import { GET as getProjects } from "@/app/api/projects/route";

export async function GET(req: NextRequest) {
  return getProjects(req);
}
