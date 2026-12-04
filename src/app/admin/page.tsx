"use client";

import React, { useState, useEffect, useCallback } from "react";
import { format } from "date-fns";
import CalendarMetrics, {
  BookingSummaryStats,
} from "@/components/admin/CalendarMetrics";
import CalendarHeader from "@/components/admin/CalendarHeader";
import CalendarGrid, {
  AdminBookingWithRelations,
  StaffWithSchedules,
} from "@/components/admin/CalendarGrid";
import WalkInModal from "@/components/admin/WalkInModal";
import BookingDetailModal from "@/components/admin/BookingDetailModal";
import { AlertCircle, Calendar } from "lucide-react";
import { useToast } from "@/components/ui/ToastProvider";

export default function AdminCalendarPage() {
  const toast = useToast();
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [staffList, setStaffList] = useState<StaffWithSchedules[]>([]);
  const [bookings, setBookings] = useState<AdminBookingWithRelations[]>([]);
  const [summary, setSummary] = useState<BookingSummaryStats | null>(null);

  const [selectedStaffId, setSelectedStaffId] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Modal states
  const [isWalkInModalOpen, setIsWalkInModalOpen] = useState(false);
  const [activeBooking, setActiveBooking] =
    useState<AdminBookingWithRelations | null>(null);

  // 1. Fetch Staff with Schedules
  useEffect(() => {
    async function fetchStaff() {
      try {
        const res = await fetch("/api/admin/staff");
        const json = await res.json();
        if (json.success) {
          setStaffList(json.data);
        }
      } catch (err) {
        console.error("Failed to fetch staff:", err);
      }
    }
    fetchStaff();
  }, []);

  // 2. Fetch Bookings for the selected date, staff and status
  const fetchBookings = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const dateStr = format(selectedDate, "yyyy-MM-dd");
      const params = new URLSearchParams({ date: dateStr });

      if (selectedStaffId) params.append("staffId", selectedStaffId);
      if (selectedStatus) params.append("status", selectedStatus);

      const res = await fetch(`/api/admin/bookings?${params.toString()}`);
      const json = await res.json();

      if (!res.ok || !json.success) {
        throw new Error(json.message || "Không thể tải danh sách lịch.");
      }

      setBookings(json.data || []);
      setSummary(json.summary || null);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Đã có lỗi xảy ra khi tải dữ liệu.";
      setError(msg);
      toast.error(msg, "Lỗi tải lịch biểu");
    } finally {
      setIsLoading(false);
    }
  }, [selectedDate, selectedStaffId, selectedStatus, toast]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  // Filter staff columns if a specific staff member is selected
  const visibleStaffList = selectedStaffId
    ? staffList.filter((s) => s.id === selectedStaffId)
    : staffList;

  return (
    <div className="space-y-6">
      {/* Page Title & Breadcrumb */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Calendar className="w-6 h-6 text-indigo-600" />
            Lịch biểu Theo ngày (Calendar Grid)
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 font-medium">
            Theo dõi phân bổ ca làm việc, thời lượng dịch vụ và trạng thái khách
            hàng theo từng chuyên viên
          </p>
        </div>
      </div>

      {/* KPI Metrics Summary */}
      <CalendarMetrics summary={summary} isLoading={isLoading && !summary} />

      {/* Calendar Header with Controls & Filters & WalkIn Button */}
      <CalendarHeader
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
        staffList={staffList}
        selectedStaffId={selectedStaffId}
        onSelectStaffId={setSelectedStaffId}
        selectedStatus={selectedStatus}
        onSelectStatus={setSelectedStatus}
        onRefresh={fetchBookings}
        onOpenWalkInModal={() => setIsWalkInModalOpen(true)}
        isLoading={isLoading}
      />

      {/* Error state */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-500" />
          <div>
            <h4 className="font-bold text-sm">Không thể tải dữ liệu lịch hẹn</h4>
            <p className="text-xs mt-0.5 text-rose-600">{error}</p>
          </div>
        </div>
      )}

      {/* Calendar Grid View */}
      <CalendarGrid
        selectedDate={selectedDate}
        staffList={visibleStaffList}
        bookings={bookings}
        businessOpenTime="08:30"
        businessCloseTime="20:00"
        onSelectBooking={(booking) => setActiveBooking(booking)}
        isLoading={isLoading}
      />

      {/* Modal 1: Walk-In Quick Dispatch */}
      <WalkInModal
        isOpen={isWalkInModalOpen}
        onClose={() => setIsWalkInModalOpen(false)}
        onSuccess={fetchBookings}
        staffList={staffList}
        selectedDate={selectedDate}
      />

      {/* Modal 2: Full Booking Detail & Status Transitions & Reschedule */}
      <BookingDetailModal
        isOpen={activeBooking !== null}
        booking={activeBooking}
        staffList={staffList}
        onClose={() => setActiveBooking(null)}
        onSuccess={fetchBookings}
      />
    </div>
  );
}
