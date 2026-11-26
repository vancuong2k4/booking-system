import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { createTimeOffSchema } from "@/lib/validations";
import { ZodError } from "zod";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/time-off?staffId=...
 * Fetch time-off entries for a staff member or all staff
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const staffId = searchParams.get("staffId");

    const timeOffs = await prisma.staffTimeOff.findMany({
      where: staffId ? { staffId } : {},
      include: {
        staff: {
          select: { id: true, name: true, role: true },
        },
      },
      orderBy: { startDateTime: "desc" },
    });

    return NextResponse.json({
      success: true,
      total: timeOffs.length,
      data: timeOffs,
    });
  } catch (error) {
    console.error("Error in GET /api/admin/time-off:", error);
    return NextResponse.json(
      { success: false, message: "Không thể lấy danh sách lịch nghỉ phép." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/time-off
 * Register a new time-off block for a staff member
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const validated = createTimeOffSchema.parse(body);

    const staff = await prisma.staff.findUnique({
      where: { id: validated.staffId },
    });

    if (!staff) {
      return NextResponse.json(
        { success: false, message: "Không tìm thấy nhân viên." },
        { status: 404 }
      );
    }

    const timeOff = await prisma.staffTimeOff.create({
      data: {
        staffId: validated.staffId,
        startDateTime: new Date(validated.startDateTime),
        endDateTime: new Date(validated.endDateTime),
        reason: validated.reason?.trim() || null,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: "Đã thêm lịch nghỉ phép thành công!",
        data: timeOff,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        {
          success: false,
          message:
            error.issues[0]?.message || "Dữ liệu nghỉ phép không hợp lệ.",
          errors: error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    console.error("Error in POST /api/admin/time-off:", error);
    return NextResponse.json(
      { success: false, message: "Lỗi hệ thống khi tạo lịch nghỉ phép." },
      { status: 500 }
    );
  }
}
