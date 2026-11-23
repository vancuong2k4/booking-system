import prisma from "../src/lib/prisma";
import { addDays, setHours, setMinutes, setSeconds, setMilliseconds } from "date-fns";
import { POST as postWalkIn } from "../src/app/api/admin/bookings/walk-in/route";
import { PATCH as patchBookingStatus } from "../src/app/api/admin/bookings/[id]/status/route";
import { GET as getBooking, PATCH as patchBooking, DELETE as deleteBooking } from "../src/app/api/admin/bookings/[id]/route";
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

async function runBookingModalTests() {
  console.log("========================================================================");
  console.log("🧪 BẮT ĐẦU CHẠY TEST: WALK-IN & MODAL CHI TIẾT / ĐỔI THỢ / ĐỔI GIỜ (TASK 4.2)");
  console.log("========================================================================\n");

  const business = await prisma.business.findFirst();
  const staffList = await prisma.staff.findMany({ where: { isActive: true }, take: 2 });
  const service = await prisma.service.findFirst({ where: { isActive: true } });

  if (!business || staffList.length < 2 || !service) {
    throw new Error("Cần ít nhất 1 business, 2 staff và 1 service trong database!");
  }

  const staffA = staffList[0];
  const staffB = staffList[1];

  // -------------------------------------------------------------------------
  // TEST SUITE 1: THÊM LỊCH NHANH WALK-IN TẠI QUẦY
  // -------------------------------------------------------------------------
  console.log("📌 TEST SUITE 1: Tạo lịch nhanh Walk-in tại quầy (POST /api/admin/bookings/walk-in)");

  const targetDay = addDays(new Date(), 5);
  const walkInStart = setMilliseconds(setSeconds(setMinutes(setHours(targetDay, 9), 0), 0), 0);

  const reqWalkIn = new NextRequest("http://localhost:3000/api/admin/bookings/walk-in", {
    method: "POST",
    body: JSON.stringify({
      customerName: "Khách vãng lai VIP",
      customerPhone: "0911223344",
      customerNote: "Khách trực tiếp tại quầy",
      staffId: staffA.id,
      serviceIds: [service.id],
      startTime: walkInStart.toISOString(),
      businessId: business.id,
    }),
  });

  const resWalkIn = await postWalkIn(reqWalkIn);
  const jsonWalkIn = await resWalkIn.json();

  assert(resWalkIn.status === 201, "Tạo đơn Walk-in thành công với HTTP 201");
  assert(jsonWalkIn.success === true, "Payload thành công");
  assert(jsonWalkIn.data.status === "CHECKED_IN", "Lịch Walk-in tự động nhận trạng thái CHECKED_IN");
  assert(jsonWalkIn.data.customerName === "Khách vãng lai VIP", "Tên khách khớp chính xác");

  const walkInId = jsonWalkIn.data.id;

  // 1.2 Chặn tạo Walk-in trùng giờ với thợ đó
  const reqWalkInConflict = new NextRequest("http://localhost:3000/api/admin/bookings/walk-in", {
    method: "POST",
    body: JSON.stringify({
      customerName: "Khách thứ hai",
      customerPhone: "0999888777",
      staffId: staffA.id,
      serviceIds: [service.id],
      startTime: walkInStart.toISOString(),
      businessId: business.id,
    }),
  });
  const resWalkInConflict = await postWalkIn(reqWalkInConflict);
  assert(resWalkInConflict.status === 409, "Chặn tạo Walk-in trùng lịch với HTTP 409 Conflict");

  // -------------------------------------------------------------------------
  // TEST SUITE 2: ĐỔI TRẠNG THÁI NHANH TẠI QUẦY (STATUS LIFECYCLE)
  // -------------------------------------------------------------------------
  console.log("\n📌 TEST SUITE 2: Đổi trạng thái nhanh tại quầy (PATCH .../status)");

  // 2.1 CHECKED_IN -> COMPLETED
  const reqStatusComplete = new NextRequest(`http://localhost:3000/api/admin/bookings/${walkInId}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status: "COMPLETED" }),
  });
  const resStatusComplete = await patchBookingStatus(reqStatusComplete, {
    params: Promise.resolve({ id: walkInId }),
  });
  const jsonStatusComplete = await resStatusComplete.json();

  assert(resStatusComplete.status === 200, "Chuyển trạng thái sang COMPLETED thành công");
  assert(jsonStatusComplete.data.status === "COMPLETED", "Trạng thái cập nhật thành COMPLETED");

  // -------------------------------------------------------------------------
  // TEST SUITE 3: CHỈNH SỬA LỊCH HẸN: ĐỔI GIỜ / ĐỔI THỢ (PATCH .../bookings/[id])
  // -------------------------------------------------------------------------
  console.log("\n📌 TEST SUITE 3: Chỉnh sửa thông tin lịch hẹn: Đổi thợ & Đổi giờ");

  // Tạo một booking mới ở trạng thái CONFIRMED để test đổi giờ/đổi thợ
  const booking2Start = setMilliseconds(setSeconds(setMinutes(setHours(targetDay, 14), 0), 0), 0);
  const booking2End = setMilliseconds(setSeconds(setMinutes(setHours(targetDay, 14), 45), 0), 0);

  const booking2 = await prisma.booking.create({
    data: {
      businessId: business.id,
      staffId: staffA.id,
      customerName: "Khách Cần Đổi Thợ",
      customerPhone: "0933445566",
      startTime: booking2Start,
      endTime: booking2End,
      totalDurationMins: 45,
      totalPrice: service.price,
      status: "CONFIRMED",
      bookingServices: {
        create: {
          serviceId: service.id,
          priceAtBooking: service.price,
          durationAtBooking: 45,
        },
      },
    },
    include: {
      bookingServices: { include: { service: true } },
    },
  });

  // 3.1 Đổi thợ từ Staff A sang Staff B
  const reqChangeStaff = new NextRequest(`http://localhost:3000/api/admin/bookings/${booking2.id}`, {
    method: "PATCH",
    body: JSON.stringify({
      staffId: staffB.id,
      customerNote: "Đã đổi sang thợ B theo yêu cầu",
    }),
  });
  const resChangeStaff = await patchBooking(reqChangeStaff, {
    params: Promise.resolve({ id: booking2.id }),
  });
  const jsonChangeStaff = await resChangeStaff.json();

  assert(resChangeStaff.status === 200, "Đổi thợ thành công với HTTP 200");
  assert(jsonChangeStaff.data.staffId === staffB.id, "Staff ID được cập nhật sang Staff B");
  assert(jsonChangeStaff.data.customerNote === "Đã đổi sang thợ B theo yêu cầu", "Ghi chú được cập nhật");

  // 3.2 Đổi giờ hẹn sang 15:30
  const newTime = setMilliseconds(setSeconds(setMinutes(setHours(targetDay, 15), 30), 0), 0);
  const reqReschedule = new NextRequest(`http://localhost:3000/api/admin/bookings/${booking2.id}`, {
    method: "PATCH",
    body: JSON.stringify({
      startTime: newTime.toISOString(),
    }),
  });
  const resReschedule = await patchBooking(reqReschedule, {
    params: Promise.resolve({ id: booking2.id }),
  });
  const jsonReschedule = await resReschedule.json();

  assert(resReschedule.status === 200, "Đổi giờ hẹn thành công với HTTP 200");
  const updatedStartTime = new Date(jsonReschedule.data.startTime);
  assert(updatedStartTime.getHours() === 15 && updatedStartTime.getMinutes() === 30, "Giờ bắt đầu mới là 15:30");

  // 3.3 Tra cứu chi tiết booking (GET /api/admin/bookings/[id])
  const reqGetDetail = new NextRequest(`http://localhost:3000/api/admin/bookings/${booking2.id}`);
  const resGetDetail = await getBooking(reqGetDetail, {
    params: Promise.resolve({ id: booking2.id }),
  });
  const jsonGetDetail = await resGetDetail.json();
  assert(resGetDetail.status === 200, "Tra cứu chi tiết admin trả về HTTP 200");
  assert(jsonGetDetail.data.id === booking2.id, "Mã lịch hẹn khớp chính xác");

  // 3.4 Hủy lịch hẹn (DELETE /api/admin/bookings/[id])
  const reqDelete = new NextRequest(`http://localhost:3000/api/admin/bookings/${booking2.id}`);
  const resDelete = await deleteBooking(reqDelete, {
    params: Promise.resolve({ id: booking2.id }),
  });
  const jsonDelete = await resDelete.json();
  assert(resDelete.status === 200, "Hủy lịch hẹn thành công (HTTP 200)");
  assert(jsonDelete.data.status === "CANCELLED", "Trạng thái được cập nhật thành CANCELLED");

  // Dọn dẹp dữ liệu test
  await prisma.bookingService.deleteMany({
    where: { bookingId: { in: [walkInId, booking2.id] } },
  });
  await prisma.booking.deleteMany({
    where: { id: { in: [walkInId, booking2.id] } },
  });

  console.log("\n========================================================================");
  console.log(`📊 KẾT QUẢ TEST: ${passedCount} PASSED, ${failedCount} FAILED`);
  console.log("========================================================================\n");

  if (failedCount > 0) {
    process.exit(1);
  }
}

runBookingModalTests().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
