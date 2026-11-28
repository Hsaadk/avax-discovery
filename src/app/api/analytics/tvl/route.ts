import { NextRequest, NextResponse } from "next/server";
import { getAvalancheEcosystemTvl } from "@/lib/providers/analytics/defillama";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const daysParam = Number(searchParams.get("days") || 30);
  const days: 7 | 30 | 90 = daysParam === 7 ? 7 : daysParam === 90 ? 90 : 30;

  const data = await getAvalancheEcosystemTvl(days);
  return NextResponse.json({ data });
}
