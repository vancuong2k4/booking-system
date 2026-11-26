import prisma from "../src/lib/prisma";
import { addDays, setHours, setMinutes, setSeconds, setMilliseconds } from "date-fns";
import { GET as getServices, POST as postService } from "../src/app/api/admin/services/route";
import { PUT as putService, DELETE as deleteService } from "../src/app/api/admin/services/[id]/route";
import { GET as getStaff, POST as postStaff } from "../src/app/api/admin/staff/route";
import { PUT as putStaff, DELETE as deleteStaff } from "../src/app/api/admin/staff/[id]/route";
import { GET as getSchedules, PUT as putSchedules } from "../src/app/api/admin/schedules/route";
import { GET as getTimeOff, POST as postTimeOff } from "../src/app/api/admin/time-off/route";
import { DELETE as deleteTimeOff } from "../src/app/api/admin/time-off/[id]/route";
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

async function runServicesAndStaffTests() {
  console.log("========================================================================");
  console.log("🧪 BẮT ĐẦU CHẠY TEST: QUẢN LÝ DỊCH VỤ, NHÂN SỰ, CA LÀM & NGHỈ PHÉP (TASK 4.3)");
  console.log("========================================================================\n");

  const business = await prisma.business.findFirst();
  if (!business) throw new Error("Chưa seed dữ liệu business!");

  // -------------------------------------------------------------------------
  // TEST SUITE 1: QUẢN LÝ DỊCH VỤ QUA API (SERVICES CRUD + BUFFER TIME)
  // -------------------------------------------------------------------------
  console.log("📌 TEST SUITE 1: API Quản lý Dịch vụ (Services CRUD)");

  const reqCreateSvc = new NextRequest("http://localhost:3000/api/admin/services", {
    method: "POST",
    body: JSON.stringify({
      name: "Phục hồi tóc Keratin Test",
      description: "Dịch vụ test Task 4.3",
      price: 450000,
      durationMins: 60,
      bufferMins: 15,
      isActive: true,
      businessId: business.id,
    }),
  });
  const resCreateSvc = await postService(reqCreateSvc);
  const jsonCreateSvc = await resCreateSvc.json();
  assert(resCreateSvc.status === 201, "Tạo dịch vụ mới thành công (HTTP 201)");
  assert(jsonCreateSvc.data.bufferMins === 15, "Lưu đúng Buffer Time 15 phút");

  const serviceId = jsonCreateSvc.data.id;

  // Cập nhật giá & tạm ngưng dịch vụ
  const reqUpdateSvc = new NextRequest(`http://localhost:3000/api/admin/services/${serviceId}`, {
    method: "PUT",
    body: JSON.stringify({ price: 480000, bufferMins: 20, isActive: false }),
  });
  const resUpdateSvc = await putService(reqUpdateSvc, {
    params: Promise.resolve({ id: serviceId }),
  });
  const jsonUpdateSvc = await resUpdateSvc.json();
  assert(resUpdateSvc.status === 200, "Cập nhật giá & trạng thái dịch vụ thành công");
  assert(jsonUpdateSvc.data.price === 480000, "Giá mới là 480,000 VND");
  assert(jsonUpdateSvc.data.bufferMins === 20, "Buffer time mới là 20 phút");
  assert(jsonUpdateSvc.data.isActive === false, "Trạng thái chuyển sang tạm ngưng");

  // Lấy danh sách bao gồm inactive
  const reqListSvc = new NextRequest("http://localhost:3000/api/admin/services?includeInactive=true");
  const resListSvc = await getServices(reqListSvc);
  const jsonListSvc = await resListSvc.json();
  assert(
    jsonListSvc.data.some((s: { id: string }) => s.id === serviceId),
    "includeInactive=true trả về cả dịch vụ đang tạm ngưng"
  );

  // Xóa dịch vụ
  const reqDelSvc = new NextRequest(`http://localhost:3000/api/admin/services/${serviceId}`, {
    method: "DELETE",
  });
  const resDelSvc = await deleteService(reqDelSvc, {
    params: Promise.resolve({ id: serviceId }),
  });
  assert(resDelSvc.status === 200, "Xóa dịch vụ chưa có lịch sử thành công");

  // -------------------------------------------------------------------------
  // TEST SUITE 2: QUẢN LÝ NHÂN SỰ & CA LÀM VIỆC 7 NGÀY
  // -------------------------------------------------------------------------
  console.log("\n📌 TEST SUITE 2: API Quản lý Nhân sự & Ca làm việc 7 ngày");

  const reqCreateStaff = new NextRequest("http://localhost:3000/api/admin/staff", {
    method: "POST",
    body: JSON.stringify({
      name: "Trần Thị Stylist Test",
      phone: "0912345678",
      role: "Senior Stylist",
      isActive: true,
      businessId: business.id,
    }),
  });
  const resCreateStaff = await postStaff(reqCreateStaff);
  const jsonCreateStaff = await resCreateStaff.json();
  assert(resCreateStaff.status === 201, "Tạo nhân viên mới thành công (HTTP 201)");

  const staffId = jsonCreateStaff.data.id;

  // Kiểm tra 7 ngày schedule được tạo mặc định
  const reqGetSched = new NextRequest(`http://localhost:3000/api/admin/schedules?staffId=${staffId}`);
  const resGetSched = await getSchedules(reqGetSched);
  const jsonGetSched = await resGetSched.json();
  assert(jsonGetSched.data.length === 7, "Khởi tạo đủ 7 ngày ca làm việc mặc định");

  // Cập nhật ca làm việc Thứ Hai & Chủ Nhật
  const reqPutSched = new NextRequest("http://localhost:3000/api/admin/schedules", {
    method: "PUT",
    body: JSON.stringify({
      staffId,
      schedules: [
        {
          dayOfWeek: 1,
          startTime: "09:00",
          endTime: "19:00",
          breakStart: "12:00",
          breakEnd: "13:00",
          isWorkingDay: true,
        },
        {
          dayOfWeek: 0,
          startTime: "09:00",
          endTime: "17:00",
          breakStart: null,
          breakEnd: null,
          isWorkingDay: false,
        },
      ],
    }),
  });
  const resPutSched = await putSchedules(reqPutSched);
  const jsonPutSched = await resPutSched.json();
  assert(resPutSched.status === 200, "Cập nhật hàng loạt ca làm việc thành công");
  const mondaySched = jsonPutSched.data.find((s: { dayOfWeek: number }) => s.dayOfWeek === 1);
  assert(mondaySched?.startTime === "09:00" && mondaySched?.endTime === "19:00", "Ca Thứ Hai cập nhật chuẩn 09:00 - 19:00");

  // Cập nhật thông tin hồ sơ nhân viên
  const reqPutStaff = new NextRequest(`http://localhost:3000/api/admin/staff/${staffId}`, {
    method: "PUT",
    body: JSON.stringify({ role: "Master Stylist" }),
  });
  const resPutStaff = await putStaff(reqPutStaff, {
    params: Promise.resolve({ id: staffId }),
  });
  const jsonPutStaff = await resPutStaff.json();
  assert(resPutStaff.status === 200 && jsonPutStaff.data.role === "Master Stylist", "Cập nhật chức danh nhân viên thành công");

  // -------------------------------------------------------------------------
  // TEST SUITE 3: QUẢN LÝ NGHỈ PHÉP ĐỘT XUẤT (STAFF TIME-OFF)
  // -------------------------------------------------------------------------
  console.log("\n📌 TEST SUITE 3: API Quản lý Lịch nghỉ phép (Staff Time-Off)");

  const targetDay = addDays(new Date(), 4);
  const offStart = setMilliseconds(setSeconds(setMinutes(setHours(targetDay, 14), 0), 0), 0);
  const offEnd = setMilliseconds(setSeconds(setMinutes(setHours(targetDay, 17), 0), 0), 0);

  // 3.1 Validation lỗi khi end <= start
  const reqInvalidOff = new NextRequest("http://localhost:3000/api/admin/time-off", {
    method: "POST",
    body: JSON.stringify({
      staffId,
      startDateTime: offEnd.toISOString(),
      endDateTime: offStart.toISOString(),
      reason: "Lỗi thời gian",
    }),
  });
  const resInvalidOff = await postTimeOff(reqInvalidOff);
  assert(resInvalidOff.status === 400, "Chặn tạo đơn nghỉ phép có giờ kết thúc <= giờ bắt đầu (HTTP 400)");

  // 3.2 Tạo đơn nghỉ phép hợp lệ
  const reqCreateOff = new NextRequest("http://localhost:3000/api/admin/time-off", {
    method: "POST",
    body: JSON.stringify({
      staffId,
      startDateTime: offStart.toISOString(),
      endDateTime: offEnd.toISOString(),
      reason: "Khám sức khỏe định kỳ",
    }),
  });
  const resCreateOff = await postTimeOff(reqCreateOff);
  const jsonCreateOff = await resCreateOff.json();
  assert(resCreateOff.status === 201, "Tạo đơn nghỉ phép thành công (HTTP 201)");
  assert(jsonCreateOff.data.reason === "Khám sức khỏe định kỳ", "Lưu đúng lý do nghỉ phép");

  const timeOffId = jsonCreateOff.data.id;

  // 3.3 Lấy danh sách nghỉ phép của nhân viên
  const reqListOff = new NextRequest(`http://localhost:3000/api/admin/time-off?staffId=${staffId}`);
  const resListOff = await getTimeOff(reqListOff);
  const jsonListOff = await resListOff.json();
  assert(resListOff.status === 200 && jsonListOff.data.length === 1, "Lấy đúng danh sách nghỉ phép theo staffId");

  // 3.4 Xóa đơn nghỉ phép
  const reqDelOff = new NextRequest(`http://localhost:3000/api/admin/time-off/${timeOffId}`, {
    method: "DELETE",
  });
  const resDelOff = await deleteTimeOff(reqDelOff, {
    params: Promise.resolve({ id: timeOffId }),
  });
  assert(resDelOff.status === 200, "Xóa đơn nghỉ phép thành công");

  // Kiểm tra GET staff includeInactive
  const reqGetAllStaff = new NextRequest("http://localhost:3000/api/admin/staff?includeInactive=true");
  const resGetAllStaff = await getStaff(reqGetAllStaff);
  const jsonGetAllStaff = await resGetAllStaff.json();
  assert(jsonGetAllStaff.data.some((s: { id: string }) => s.id === staffId), "Danh sách nhân sự tìm thấy nhân viên test");

  // Dọn dẹp nhân viên test
  const reqDelStaff = new NextRequest(`http://localhost:3000/api/admin/staff/${staffId}`, {
    method: "DELETE",
  });
  const resDelStaff = await deleteStaff(reqDelStaff, {
    params: Promise.resolve({ id: staffId }),
  });
  assert(resDelStaff.status === 200, "Xóa nhân viên test thành công");

  console.log("\n========================================================================");
  console.log(`📊 KẾT QUẢ TEST: ${passedCount} PASSED, ${failedCount} FAILED`);
  console.log("========================================================================\n");

  if (failedCount > 0) {
    process.exit(1);
  }
}

runServicesAndStaffTests().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
