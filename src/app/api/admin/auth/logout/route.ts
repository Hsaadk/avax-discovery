import { NextResponse } from "next/server";
import { clearAdminSessionCookie } from "@/lib/security/auth";

export async function POST() {
  await clearAdminSessionCookie();
  return NextResponse.json({ ok: true });
}
