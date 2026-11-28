import { NextRequest, NextResponse } from "next/server";
import { adminLoginSchema } from "@/lib/validation/schemas";
import {
  checkRateLimit,
  setAdminSessionCookie,
  verifyAdminCredentials,
} from "@/lib/security/auth";

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const rate = checkRateLimit(`admin-login:${ip}`, 10, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many login attempts. Try again shortly." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = adminLoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid credentials format." }, { status: 400 });
    }

    if (!verifyAdminCredentials(parsed.data.email, parsed.data.password)) {
      return NextResponse.json({ error: "Invalid admin email or password." }, { status: 401 });
    }

    await setAdminSessionCookie(parsed.data.email);
    return NextResponse.json({
      data: { email: parsed.data.email, role: "ADMIN" },
    });
  } catch (err) {
    console.error("POST /api/admin/auth/login error:", err);
    return NextResponse.json({ error: "Login failed." }, { status: 500 });
  }
}
