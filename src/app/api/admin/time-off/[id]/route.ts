import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * DELETE /api/admin/time-off/[id]
 * Remove a staff time-off entry
 */
export async function DELETE(_req: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const existing = await prisma.staffTimeOff.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Không tìm thấy bản ghi nghỉ phép." },
        { status: 404 }
      );
    }

    await prisma.staffTimeOff.delete({ where: { id } });

    return NextResponse.json({
      success: true,
      message: "Đã xóa lịch nghỉ phép thành công!",
    });
  } catch (error) {
    console.error("Error in DELETE /api/admin/time-off/[id]:", error);
    return NextResponse.json(
      { success: false, message: "Lỗi hệ thống khi xóa lịch nghỉ phép." },
      { status: 500 }
    );
  }
}
