import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { updateBookingDetailsSchema } from "@/lib/validations";
import { addMinutes, isOverlapping } from "@/lib/date-utils";
import { ZodError } from "zod";

export const dynamic = "force-dynamic";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/admin/bookings/[id]
 * Fetch detailed booking information for admin view
 */
export async function GET(_req: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const booking = await prisma.booking.findUnique({
      where: { id },
      include: {
        business: true,
        staff: true,
        bookingServices: {
          include: {
            service: true,
          },
        },
      },
    });

    if (!booking) {
      return NextResponse.json(
        { success: false, message: "Không tìm thấy lịch hẹn." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: booking,
    });
  } catch (error) {
    console.error("Error in GET /api/admin/bookings/[id]:", error);
    return NextResponse.json(
      { success: false, message: "Lỗi hệ thống khi tải chi tiết lịch hẹn." },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/admin/bookings/[id]
 * Update booking details: reschedule time, reassign staff, edit notes, or update status
 */
export async function PATCH(req: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await req.json();
    const validated = updateBookingDetailsSchema.parse(body);

    const booking = await prisma.booking.findUnique({
      where: { id },
      include: {
        bookingServices: {
          include: { service: true },
        },
        staff: true,
      },
    });

    if (!booking) {
      return NextResponse.json(
        { success: false, message: "Không tìm thấy lịch hẹn." },
        { status: 404 }
      );
    }

    const targetStaffId = validated.staffId || booking.staffId;
    const targetStartTime = validated.startTime
      ? new Date(validated.startTime)
      : booking.startTime;

    const timeChanged =
      validated.startTime &&
      targetStartTime.getTime() !== booking.startTime.getTime();
    const staffChanged =
      validated.staffId && validated.staffId !== booking.staffId;

    let targetEndTime = booking.endTime;
    if (timeChanged) {
      targetEndTime = addMinutes(targetStartTime, booking.totalDurationMins);
    }

    // If staff or time changed, perform overlap check inside a transaction
    const updatedBooking = await prisma.$transaction(async (tx) => {
      if (timeChanged || staffChanged) {
        // Calculate buffer time
        const totalBufferMins = booking.bookingServices.reduce(
          (sum, bs) => sum + (bs.service?.bufferMins || 0),
          0
        );
        const occupancyEnd = addMinutes(
          targetStartTime,
          booking.totalDurationMins + totalBufferMins
        );

        // Check conflicts with existing active bookings of target staff (exclude this booking)
        const existingBookings = await tx.booking.findMany({
          where: {
            id: { not: booking.id },
            staffId: targetStaffId,
            status: { in: ["PENDING", "CONFIRMED", "CHECKED_IN"] },
            startTime: { lte: occupancyEnd },
            endTime: { gte: targetStartTime },
          },
          include: {
            bookingServices: { include: { service: true } },
          },
        });

        const hasConflict = existingBookings.some((b) => {
          const bBuffer = b.bookingServices.reduce(
            (sum, bs) => sum + (bs.service?.bufferMins || 0),
            0
          );
          const bOccupancyEnd = addMinutes(b.endTime, bBuffer);
          return isOverlapping(
            targetStartTime,
            occupancyEnd,
            b.startTime,
            bOccupancyEnd
          );
        });

        if (hasConflict) {
          const targetStaff = targetStaffId
            ? await tx.staff.findUnique({
                where: { id: targetStaffId },
              })
            : null;
          throw new Error(
            `Nhân viên ${targetStaff?.name || "được chọn"} đã có lịch hẹn khác trong khung giờ này!`
          );
        }
      }

      // Update booking
      return await tx.booking.update({
        where: { id },
        data: {
          staffId: targetStaffId,
          startTime: targetStartTime,
          endTime: targetEndTime,
          customerName: validated.customerName ?? booking.customerName,
          customerPhone: validated.customerPhone ?? booking.customerPhone,
          customerNote:
            validated.customerNote !== undefined
              ? validated.customerNote
              : booking.customerNote,
          status: validated.status ?? booking.status,
        },
        include: {
          staff: true,
          bookingServices: {
            include: { service: true },
          },
        },
      });
    });

    return NextResponse.json({
      success: true,
      message: "Cập nhật thông tin lịch hẹn thành công!",
      data: updatedBooking,
    });
  } catch (error: unknown) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        {
          success: false,
          message: "Dữ liệu cập nhật không hợp lệ.",
          errors: error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    if (error instanceof Error) {
      return NextResponse.json(
        {
          success: false,
          message: error.message,
        },
        { status: 409 }
      );
    }

    console.error("Error in PATCH /api/admin/bookings/[id]:", error);
    return NextResponse.json(
      { success: false, message: "Lỗi hệ thống khi cập nhật lịch hẹn." },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/bookings/[id]
 * Cancel or delete booking from admin
 */
export async function DELETE(_req: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const booking = await prisma.booking.findUnique({ where: { id } });
    if (!booking) {
      return NextResponse.json(
        { success: false, message: "Không tìm thấy lịch hẹn." },
        { status: 404 }
      );
    }

    // Soft cancel
    const updated = await prisma.booking.update({
      where: { id },
      data: { status: "CANCELLED" },
    });

    return NextResponse.json({
      success: true,
      message: "Đã hủy lịch hẹn thành công.",
      data: updated,
    });
  } catch (error) {
    console.error("Error in DELETE /api/admin/bookings/[id]:", error);
    return NextResponse.json(
      { success: false, message: "Lỗi hệ thống khi hủy lịch hẹn." },
      { status: 500 }
    );
  }
}
