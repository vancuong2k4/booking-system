import prisma from "@/lib/prisma";
import {
  startOfDay,
  endOfDay,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  addDays,
  subDays,
  format,
} from "date-fns";
import { vi } from "date-fns/locale";

export type StatsPeriod = "today" | "week" | "month" | "all";

export interface DailyStatPoint {
  date: string; // yyyy-MM-dd
  label: string; // T2, T3...
  fullDateLabel: string;
  revenue: number;
  expectedRevenue: number;
  totalBookings: number;
  completedCount: number;
  cancelledCount: number;
}

export interface StaffPerformanceItem {
  staffId: string;
  name: string;
  role: string;
  avatar: string | null;
  isActive: boolean;
  totalBookings: number;
  completedCount: number;
  activeCount: number;
  cancelledOrNoShowCount: number;
  revenue: number;
  totalDurationMins: number;
  completionRate: number;
  revenueShare: number;
}

export interface TopServiceItem {
  serviceId: string;
  name: string;
  bookingCount: number;
  completedCount: number;
  revenue: number;
}

export interface AdminDashboardStats {
  period: StatsPeriod;
  range: {
    start: string | null;
    end: string | null;
  };
  quickComparison: {
    todayRevenue: number;
    todayCompleted: number;
    todayTotal: number;
    weekRevenue: number;
    weekCompleted: number;
    weekTotal: number;
  };
  summary: {
    totalBookings: number;
    pendingCount: number;
    confirmedCount: number;
    checkedInCount: number;
    completedCount: number;
    cancelledCount: number;
    noShowCount: number;
    actualRevenue: number;
    expectedRevenue: number;
    avgOrderValue: number;
    completionRate: number;
    cancelRate: number;
    noShowRate: number;
    cancellationAndNoShowRate: number;
  };
  dailyChart: DailyStatPoint[];
  staffPerformance: StaffPerformanceItem[];
  topServices: TopServiceItem[];
}

function roundOneDecimal(val: number): number {
  return Math.round(val * 10) / 10;
}

export async function getAdminDashboardStats(
  period: StatsPeriod = "week",
  referenceDate: Date = new Date()
): Promise<AdminDashboardStats> {
  const todayStart = startOfDay(referenceDate);
  const todayEnd = endOfDay(referenceDate);
  const weekStart = startOfWeek(referenceDate, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(referenceDate, { weekStartsOn: 1 });
  const monthStart = startOfMonth(referenceDate);
  const monthEnd = endOfMonth(referenceDate);

  let rangeStart: Date | null = null;
  let rangeEnd: Date | null = null;

  if (period === "today") {
    rangeStart = todayStart;
    rangeEnd = todayEnd;
  } else if (period === "week") {
    rangeStart = weekStart;
    rangeEnd = weekEnd;
  } else if (period === "month") {
    rangeStart = monthStart;
    rangeEnd = monthEnd;
  }

  // Fetch quick comparison bookings (today + this week)
  const weekBookings = await prisma.booking.findMany({
    where: {
      startTime: {
        gte: weekStart,
        lte: weekEnd,
      },
    },
    select: {
      startTime: true,
      status: true,
      totalPrice: true,
    },
  });

  const todayBookingsSlice = weekBookings.filter(
    (b) => b.startTime >= todayStart && b.startTime <= todayEnd
  );

  const quickComparison = {
    todayRevenue: todayBookingsSlice
      .filter((b) => b.status === "COMPLETED")
      .reduce((sum, b) => sum + b.totalPrice, 0),
    todayCompleted: todayBookingsSlice.filter((b) => b.status === "COMPLETED")
      .length,
    todayTotal: todayBookingsSlice.length,
    weekRevenue: weekBookings
      .filter((b) => b.status === "COMPLETED")
      .reduce((sum, b) => sum + b.totalPrice, 0),
    weekCompleted: weekBookings.filter((b) => b.status === "COMPLETED").length,
    weekTotal: weekBookings.length,
  };

  // Fetch period bookings with relations
  const periodBookings = await prisma.booking.findMany({
    where:
      rangeStart && rangeEnd
        ? {
            startTime: {
              gte: rangeStart,
              lte: rangeEnd,
            },
          }
        : {},
    include: {
      staff: true,
      bookingServices: {
        include: {
          service: true,
        },
      },
    },
    orderBy: { startTime: "asc" },
  });

  const totalBookings = periodBookings.length;
  const pendingCount = periodBookings.filter((b) => b.status === "PENDING").length;
  const confirmedCount = periodBookings.filter(
    (b) => b.status === "CONFIRMED"
  ).length;
  const checkedInCount = periodBookings.filter(
    (b) => b.status === "CHECKED_IN"
  ).length;
  const completedCount = periodBookings.filter(
    (b) => b.status === "COMPLETED"
  ).length;
  const cancelledCount = periodBookings.filter(
    (b) => b.status === "CANCELLED"
  ).length;
  const noShowCount = periodBookings.filter(
    (b) => b.status === "NO_SHOW"
  ).length;

  const actualRevenue = periodBookings
    .filter((b) => b.status === "COMPLETED")
    .reduce((sum, b) => sum + b.totalPrice, 0);

  const expectedRevenue = periodBookings
    .filter((b) => !["CANCELLED", "NO_SHOW"].includes(b.status))
    .reduce((sum, b) => sum + b.totalPrice, 0);

  const avgOrderValue =
    completedCount > 0 ? Math.round(actualRevenue / completedCount) : 0;

  const completionRate =
    totalBookings > 0 ? roundOneDecimal((completedCount / totalBookings) * 100) : 0;
  const cancelRate =
    totalBookings > 0 ? roundOneDecimal((cancelledCount / totalBookings) * 100) : 0;
  const noShowRate =
    totalBookings > 0 ? roundOneDecimal((noShowCount / totalBookings) * 100) : 0;
  const cancellationAndNoShowRate =
    totalBookings > 0
      ? roundOneDecimal(((cancelledCount + noShowCount) / totalBookings) * 100)
      : 0;

  // Build 7-day trend chart (current week Mon->Sun, or trailing 7 days for "today"/"all")
  const chartStart =
    period === "today" ? subDays(todayStart, 6) : weekStart;

  const chartBookings =
    period === "today"
      ? await prisma.booking.findMany({
          where: {
            startTime: {
              gte: chartStart,
              lte: todayEnd,
            },
          },
          select: {
            startTime: true,
            status: true,
            totalPrice: true,
          },
        })
      : weekBookings;

  const dailyChart: DailyStatPoint[] = [];
  for (let i = 0; i < 7; i++) {
    const dayDate = addDays(chartStart, i);
    const dayKey = format(dayDate, "yyyy-MM-dd");
    const dayStart = startOfDay(dayDate);
    const dayEnd = endOfDay(dayDate);

    const daySlice = chartBookings.filter(
      (b) => b.startTime >= dayStart && b.startTime <= dayEnd
    );

    const dayOfWeekIndex = dayDate.getDay();
    const shortLabels = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

    dailyChart.push({
      date: dayKey,
      label: shortLabels[dayOfWeekIndex],
      fullDateLabel: format(dayDate, "dd/MM", { locale: vi }),
      revenue: daySlice
        .filter((b) => b.status === "COMPLETED")
        .reduce((sum, b) => sum + b.totalPrice, 0),
      expectedRevenue: daySlice
        .filter((b) => !["CANCELLED", "NO_SHOW"].includes(b.status))
        .reduce((sum, b) => sum + b.totalPrice, 0),
      totalBookings: daySlice.length,
      completedCount: daySlice.filter((b) => b.status === "COMPLETED").length,
      cancelledCount: daySlice.filter((b) =>
        ["CANCELLED", "NO_SHOW"].includes(b.status)
      ).length,
    });
  }

  // Staff Performance breakdown
  const allStaff = await prisma.staff.findMany({
    orderBy: { name: "asc" },
  });

  const staffPerfMap = new Map<string, StaffPerformanceItem>();
  for (const st of allStaff) {
    staffPerfMap.set(st.id, {
      staffId: st.id,
      name: st.name,
      role: st.role,
      avatar: st.avatar,
      isActive: st.isActive,
      totalBookings: 0,
      completedCount: 0,
      activeCount: 0,
      cancelledOrNoShowCount: 0,
      revenue: 0,
      totalDurationMins: 0,
      completionRate: 0,
      revenueShare: 0,
    });
  }

  for (const b of periodBookings) {
    if (!b.staffId) continue;
    let entry = staffPerfMap.get(b.staffId);
    if (!entry && b.staff) {
      entry = {
        staffId: b.staff.id,
        name: b.staff.name,
        role: b.staff.role,
        avatar: b.staff.avatar,
        isActive: b.staff.isActive,
        totalBookings: 0,
        completedCount: 0,
        activeCount: 0,
        cancelledOrNoShowCount: 0,
        revenue: 0,
        totalDurationMins: 0,
        completionRate: 0,
        revenueShare: 0,
      };
      staffPerfMap.set(b.staffId, entry);
    }
    if (!entry) continue;

    entry.totalBookings += 1;
    if (b.status === "COMPLETED") {
      entry.completedCount += 1;
      entry.revenue += b.totalPrice;
      entry.totalDurationMins += b.totalDurationMins;
    } else if (["PENDING", "CONFIRMED", "CHECKED_IN"].includes(b.status)) {
      entry.activeCount += 1;
    } else if (["CANCELLED", "NO_SHOW"].includes(b.status)) {
      entry.cancelledOrNoShowCount += 1;
    }
  }

  const staffPerformance: StaffPerformanceItem[] = Array.from(
    staffPerfMap.values()
  )
    .filter((item) => item.isActive || item.totalBookings > 0)
    .map((item) => ({
      ...item,
      completionRate:
        item.totalBookings > 0
          ? roundOneDecimal((item.completedCount / item.totalBookings) * 100)
          : 0,
      revenueShare:
        actualRevenue > 0
          ? roundOneDecimal((item.revenue / actualRevenue) * 100)
          : 0,
    }))
    .sort((a, b) => {
      if (b.revenue !== a.revenue) return b.revenue - a.revenue;
      if (b.completedCount !== a.completedCount)
        return b.completedCount - a.completedCount;
      return b.totalBookings - a.totalBookings;
    });

  // Top Services breakdown
  const serviceMap = new Map<string, TopServiceItem>();
  for (const b of periodBookings) {
    if (["CANCELLED", "NO_SHOW"].includes(b.status)) continue;
    const isCompleted = b.status === "COMPLETED";

    for (const bs of b.bookingServices) {
      const existing = serviceMap.get(bs.serviceId) || {
        serviceId: bs.serviceId,
        name: bs.service?.name || "Dịch vụ đã xóa",
        bookingCount: 0,
        completedCount: 0,
        revenue: 0,
      };
      existing.bookingCount += 1;
      if (isCompleted) {
        existing.completedCount += 1;
        existing.revenue += bs.priceAtBooking;
      }
      serviceMap.set(bs.serviceId, existing);
    }
  }

  const topServices: TopServiceItem[] = Array.from(serviceMap.values())
    .sort((a, b) => {
      if (b.bookingCount !== a.bookingCount)
        return b.bookingCount - a.bookingCount;
      return b.revenue - a.revenue;
    })
    .slice(0, 6);

  return {
    period,
    range: {
      start: rangeStart ? rangeStart.toISOString() : null,
      end: rangeEnd ? rangeEnd.toISOString() : null,
    },
    quickComparison,
    summary: {
      totalBookings,
      pendingCount,
      confirmedCount,
      checkedInCount,
      completedCount,
      cancelledCount,
      noShowCount,
      actualRevenue,
      expectedRevenue,
      avgOrderValue,
      completionRate,
      cancelRate,
      noShowRate,
      cancellationAndNoShowRate,
    },
    dailyChart,
    staffPerformance,
    topServices,
  };
}
