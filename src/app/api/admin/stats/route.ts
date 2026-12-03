import { NextRequest, NextResponse } from "next/server";
import { getAdminDashboardStats, StatsPeriod } from "@/lib/stats-service";

export const dynamic = "force-dynamic";

const ALLOWED_PERIODS: StatsPeriod[] = ["today", "week", "month", "all"];

/**
 * GET /api/admin/stats?period=today|week|month|all
 * Returns revenue metrics, completion/cancellation rates, daily trends, and staff performance
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const periodParam = (searchParams.get("period") || "week") as StatsPeriod;

    const period: StatsPeriod = ALLOWED_PERIODS.includes(periodParam)
      ? periodParam
      : "week";

    const dateParam = searchParams.get("date");
    const refDate = dateParam ? new Date(dateParam) : new Date();

    if (isNaN(refDate.getTime())) {
      return NextResponse.json(
        { success: false, message: "Tham số ngày không hợp lệ." },
        { status: 400 }
      );
    }

    const stats = await getAdminDashboardStats(period, refDate);

    return NextResponse.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    console.error("Error in GET /api/admin/stats:", error);
    return NextResponse.json(
      { success: false, message: "Lỗi hệ thống khi tổng hợp báo cáo thống kê." },
      { status: 500 }
    );
  }
}
