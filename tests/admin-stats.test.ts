import prisma from "../src/lib/prisma";
import { setHours, setMinutes, setSeconds, setMilliseconds } from "date-fns";
import { GET as getStats } from "../src/app/api/admin/stats/route";
import { NextRequest } from "next/server";

let passedCount = 0;
let failedCount = 0;

function assert(condition: boolean, testName: string, detail?: string) {
  if (condition) {
    console.log(`  ✅ [PASS] ${testName}`);
    passedCount++;
  } else {
    console.error(`  ❌ [FAIL] ${testName}`);
    if (detail) console.error(`     ↳ ${detail}`);
    failedCount++;
  }
}

async function runStatsTests() {
  console.log("========================================================================");
  console.log("🧪 BẮT ĐẦU CHẠY TEST: DASHBOARD THỐNG KÊ & HIỆU SUẤT NHÂN VIÊN (TASK 5.1)");
  console.log("========================================================================\n");

  const business = await prisma.business.findFirst();
  const staffList = await prisma.staff.findMany({ where: { isActive: true }, take: 2 });
  const service = await prisma.service.findFirst({ where: { isActive: true } });

  if (!business || staffList.length < 2 || !service) {
    throw new Error("Cần ít nhất 1 business, 2 staff và 1 service trong DB!");
  }

  const staffA = staffList[0];
  const staffB = staffList[1];

  // Use a clean reference day far in the future (e.g. 2030-05-15 Wednesday) so seeded data doesn't interfere
  const refDate = new Date(2030, 4, 15, 10, 0, 0, 0);
  const createdIds: string[] = [];

  const makeTime = (hour: number, minute: number) =>
    setMilliseconds(setSeconds(setMinutes(setHours(refDate, hour), minute), 0), 0);

  // Create 4 test bookings on 2030-05-15:
  // 1. Staff A: COMPLETED (300,000 VND, 45 mins)
  // 2. Staff A: CANCELLED (200,000 VND)
  // 3. Staff B: COMPLETED (500,000 VND, 60 mins)
  // 4. Staff B: NO_SHOW (150,000 VND)
  const b1 = await prisma.booking.create({
    data: {
      businessId: business.id,
      staffId: staffA.id,
      customerName: "Test Stats 1",
      customerPhone: "0901000001",
      startTime: makeTime(9, 0),
      endTime: makeTime(9, 45),
      totalDurationMins: 45,
      totalPrice: 300000,
      status: "COMPLETED",
      bookingServices: {
        create: { serviceId: service.id, priceAtBooking: 300000, durationAtBooking: 45 },
      },
    },
  });
  createdIds.push(b1.id);

  const b2 = await prisma.booking.create({
    data: {
      businessId: business.id,
      staffId: staffA.id,
      customerName: "Test Stats 2",
      customerPhone: "0901000002",
      startTime: makeTime(11, 0),
      endTime: makeTime(11, 45),
      totalDurationMins: 45,
      totalPrice: 200000,
      status: "CANCELLED",
      bookingServices: {
        create: { serviceId: service.id, priceAtBooking: 200000, durationAtBooking: 45 },
      },
    },
  });
  createdIds.push(b2.id);

  const b3 = await prisma.booking.create({
    data: {
      businessId: business.id,
      staffId: staffB.id,
      customerName: "Test Stats 3",
      customerPhone: "0901000003",
      startTime: makeTime(13, 30),
      endTime: makeTime(14, 30),
      totalDurationMins: 60,
      totalPrice: 500000,
      status: "COMPLETED",
      bookingServices: {
        create: { serviceId: service.id, priceAtBooking: 500000, durationAtBooking: 60 },
      },
    },
  });
  createdIds.push(b3.id);

  const b4 = await prisma.booking.create({
    data: {
      businessId: business.id,
      staffId: staffB.id,
      customerName: "Test Stats 4",
      customerPhone: "0901000004",
      startTime: makeTime(16, 0),
      endTime: makeTime(16, 30),
      totalDurationMins: 30,
      totalPrice: 150000,
      status: "NO_SHOW",
      bookingServices: {
        create: { serviceId: service.id, priceAtBooking: 150000, durationAtBooking: 30 },
      },
    },
  });
  createdIds.push(b4.id);

  try {
    // -----------------------------------------------------------------------
    // TEST SUITE 1: THỐNG KÊ DOANH THU & TỶ LỆ HỦY / NO-SHOW THEO NGÀY
    // -----------------------------------------------------------------------
    console.log("📌 TEST SUITE 1: Thống kê doanh thu ngày, ca hoàn thành & tỷ lệ hủy/No-show");

    const reqToday = new NextRequest(
      `http://localhost:3000/api/admin/stats?period=today&date=${encodeURIComponent(refDate.toISOString())}`
    );
    const resToday = await getStats(reqToday);
    const jsonToday = await resToday.json();

    assert(resToday.status === 200 && jsonToday.success === true, "API GET /api/admin/stats trả về HTTP 200");

    const { summary, quickComparison, dailyChart, staffPerformance, topServices } = jsonToday.data;

    assert(summary.totalBookings === 4, `Tổng lịch hẹn trong ngày khớp 4 (Thực tế: ${summary.totalBookings})`);
    assert(summary.completedCount === 2, `Số ca hoàn thành khớp 2 (Thực tế: ${summary.completedCount})`);
    assert(summary.actualRevenue === 800000, `Doanh thu thực tế khớp 800,000 VND (Thực tế: ${summary.actualRevenue})`);
    assert(summary.avgOrderValue === 400000, `Giá trị trung bình/ca khớp 400,000 VND (Thực tế: ${summary.avgOrderValue})`);
    assert(summary.completionRate === 50, `Tỷ lệ hoàn thành khớp 50% (Thực tế: ${summary.completionRate}%)`);
    assert(summary.cancelRate === 25, `Tỷ lệ hủy khớp 25% (Thực tế: ${summary.cancelRate}%)`);
    assert(summary.noShowRate === 25, `Tỷ lệ No-show khớp 25% (Thực tế: ${summary.noShowRate}%)`);
    assert(
      summary.cancellationAndNoShowRate === 50,
      `Tổng tỷ lệ Hủy/No-show khớp 50% (Thực tế: ${summary.cancellationAndNoShowRate}%)`
    );
    assert(quickComparison.todayRevenue === 800000, "Quick comparison doanh thu ngày khớp 800,000 VND");
    assert(quickComparison.weekRevenue === 800000, "Quick comparison doanh thu tuần khớp 800,000 VND");

    // -----------------------------------------------------------------------
    // TEST SUITE 2: BIỂU ĐỒ 7 NGÀY & HIỆU SUẤT THEO NHÂN VIÊN
    // -----------------------------------------------------------------------
    console.log("\n📌 TEST SUITE 2: Biểu đồ 7 ngày, Hiệu suất nhân viên & Top dịch vụ");

    assert(Array.isArray(dailyChart) && dailyChart.length === 7, "Biểu đồ doanh thu có đủ 7 cột ngày");

    const perfB = staffPerformance.find((p: { staffId: string }) => p.staffId === staffB.id);
    const perfA = staffPerformance.find((p: { staffId: string }) => p.staffId === staffA.id);

    assert(staffPerformance[0].staffId === staffB.id, "Nhân viên doanh thu cao hơn (500k) xếp Top 1");
    assert(perfB?.revenue === 500000 && perfB?.revenueShare === 62.5, "Nhân viên B chiếm 62.5% tổng doanh thu");
    assert(perfA?.revenue === 300000 && perfA?.revenueShare === 37.5, "Nhân viên A chiếm 37.5% tổng doanh thu");
    assert(perfB?.totalDurationMins === 60, "Tổng phút phục vụ của nhân viên B khớp 60 phút");
    assert(topServices.length >= 1 && topServices[0].bookingCount === 2, "Top dịch vụ loại trừ ca hủy/vắng, đếm đúng 2 lượt hợp lệ");
  } finally {
    // Cleanup
    await prisma.bookingService.deleteMany({ where: { bookingId: { in: createdIds } } });
    await prisma.booking.deleteMany({ where: { id: { in: createdIds } } });
  }

  console.log("\n========================================================================");
  console.log(`📊 KẾT QUẢ TEST: ${passedCount} PASSED, ${failedCount} FAILED`);
  console.log("========================================================================\n");

  if (failedCount > 0) {
    process.exit(1);
  }
}

runStatsTests().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
