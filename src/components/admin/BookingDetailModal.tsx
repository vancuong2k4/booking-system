"use client";

import React, { useState, useEffect } from "react";
import { format } from "date-fns";
import { vi } from "date-fns/locale";
import { Staff } from "@prisma/client";
import { AdminBookingWithRelations } from "@/components/admin/CalendarGrid";
import {
  X,
  Phone,
  Clock,
  User,
  Scissors,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  Edit3,
  Calendar,
  Save,
  Loader2,
  AlertCircle,
  Coffee,
} from "lucide-react";
import { formatVND, formatDuration } from "@/lib/utils";
import { useToast } from "@/components/ui/ToastProvider";

interface BookingDetailModalProps {
  isOpen: boolean;
  booking: AdminBookingWithRelations | null;
  staffList: Staff[];
  onClose: () => void;
  onSuccess: () => void;
}

const STATUS_CONFIG: Record<
  string,
  { label: string; bg: string; text: string; border: string }
> = {
  CONFIRMED: {
    label: "Đã xác nhận",
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    border: "border-emerald-200",
  },
  CHECKED_IN: {
    label: "Đang phục vụ",
    bg: "bg-sky-50",
    text: "text-sky-700",
    border: "border-sky-200",
  },
  PENDING: {
    label: "Chờ duyệt",
    bg: "bg-amber-50",
    text: "text-amber-700",
    border: "border-amber-200",
  },
  COMPLETED: {
    label: "Hoàn thành",
    bg: "bg-slate-100",
    text: "text-slate-700",
    border: "border-slate-200",
  },
  CANCELLED: {
    label: "Đã hủy",
    bg: "bg-rose-50",
    text: "text-rose-700",
    border: "border-rose-200",
  },
  NO_SHOW: {
    label: "Khách vắng mặt",
    bg: "bg-orange-50",
    text: "text-orange-700",
    border: "border-orange-200",
  },
};

export default function BookingDetailModal({
  isOpen,
  booking,
  staffList,
  onClose,
  onSuccess,
}: BookingDetailModalProps) {
  const toast = useToast();
  // Edit mode states
  const [isEditMode, setIsEditMode] = useState(false);
  const [editStaffId, setEditStaffId] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editTime, setEditTime] = useState("");
  const [editNote, setEditNote] = useState("");

  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Sync edit form with current booking data
  useEffect(() => {
    if (booking) {
      setEditStaffId(booking.staffId);
      const start = new Date(booking.startTime);
      setEditDate(format(start, "yyyy-MM-dd"));
      setEditTime(format(start, "HH:mm"));
      setEditNote(booking.customerNote || "");
      setIsEditMode(false);
      setError(null);
    }
  }, [booking]);

  if (!isOpen || !booking) return null;

  const statusCfg =
    STATUS_CONFIG[booking.status] || STATUS_CONFIG.CONFIRMED;
  const startDate = new Date(booking.startTime);
  const endDate = new Date(booking.endTime);

  // Status transitions
  const handleUpdateStatus = async (newStatus: string) => {
    setLoadingAction(newStatus);
    setError(null);
    try {
      const res = await fetch(`/api/admin/bookings/${booking.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Không thể cập nhật trạng thái.");
      }
      const statusLabel = STATUS_CONFIG[newStatus]?.label || newStatus;
      toast.success(
        `Đã chuyển lịch #${booking.id.substring(0, 8).toUpperCase()} sang "${statusLabel}"`,
        "Cập nhật trạng thái"
      );
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Lỗi khi cập nhật trạng thái.";
      setError(msg);
      toast.error(msg, "Cập nhật thất bại");
    } finally {
      setLoadingAction(null);
    }
  };

  // Save changes (reassign staff / reschedule time)
  const handleSaveEdit = async () => {
    setLoadingAction("save-edit");
    setError(null);
    try {
      const [h, m] = editTime.split(":").map(Number);
      const [y, mon, d] = editDate.split("-").map(Number);
      const newStart = new Date(y, mon - 1, d, h, m, 0, 0);

      const payload = {
        staffId: editStaffId,
        startTime: newStart.toISOString(),
        customerNote: editNote,
      };

      const res = await fetch(`/api/admin/bookings/${booking.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(
          json.message || "Không thể đổi lịch/chuyên viên phục vụ."
        );
      }

      toast.success(
        `Đã lưu thay đổi cho lịch #${booking.id.substring(0, 8).toUpperCase()}`,
        "Đổi lịch thành công"
      );
      onSuccess();
      setIsEditMode(false);
      onClose();
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Đã có lỗi khi lưu thay đổi.";
      setError(msg);
      toast.error(msg, "Không thể đổi lịch");
    } finally {
      setLoadingAction(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-7 border border-slate-200 shadow-2xl animate-in fade-in zoom-in-95 duration-200 my-8">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-5">
          <div className="flex items-center gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Lịch hẹn
                </span>
                <span className="font-mono font-black text-slate-900 text-lg">
                  #{booking.id.substring(0, 8).toUpperCase()}
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium">
                {format(startDate, "EEEE, dd/MM/yyyy", { locale: vi })}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold border ${statusCfg.bg} ${statusCfg.text} ${statusCfg.border}`}
            >
              {statusCfg.label}
            </span>
            <button
              onClick={onClose}
              className="p-1.5 rounded-2xl hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Error notice */}
        {error && (
          <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 flex items-start gap-2 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
            <p className="font-semibold">{error}</p>
          </div>
        )}

        {/* Content body */}
        <div className="space-y-4">
          {/* Customer info card */}
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 font-black flex items-center justify-center shrink-0">
                <User className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-black text-slate-900 text-sm">
                  {booking.customerName}
                </h4>
                <a
                  href={`tel:${booking.customerPhone}`}
                  className="text-xs font-bold text-indigo-600 hover:underline flex items-center gap-1 mt-0.5"
                >
                  <Phone className="w-3 h-3" />
                  {booking.customerPhone}
                </a>
              </div>
            </div>

            {!isEditMode && (
              <button
                onClick={() => setIsEditMode(true)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-white text-slate-600 hover:text-indigo-600 text-xs font-bold transition-all flex items-center gap-1 shadow-xs"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Đổi giờ / Đổi thợ
              </button>
            )}
          </div>

          {/* Edit Mode Panel */}
          {isEditMode ? (
            <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-200 space-y-3">
              <div className="flex items-center justify-between">
                <h5 className="text-xs font-black text-indigo-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Edit3 className="w-3.5 h-3.5 text-indigo-600" />
                  Chỉnh sửa Giờ hẹn & Chuyên viên
                </h5>
                <button
                  type="button"
                  onClick={() => setIsEditMode(false)}
                  className="text-xs font-bold text-slate-500 hover:text-slate-800"
                >
                  Hủy chỉnh sửa
                </button>
              </div>

              {/* Staff Reassignment */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Đổi Chuyên viên phục vụ
                </label>
                <select
                  value={editStaffId}
                  onChange={(e) => setEditStaffId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-300"
                >
                  {staffList.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name} ({st.role})
                    </option>
                  ))}
                </select>
              </div>

              {/* Date & Time Reschedule */}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Ngày mới
                  </label>
                  <input
                    type="date"
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Giờ mới
                  </label>
                  <input
                    type="time"
                    value={editTime}
                    onChange={(e) => setEditTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  />
                </div>
              </div>

              {/* Note */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Ghi chú lịch hẹn
                </label>
                <input
                  type="text"
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  placeholder="Ghi chú thêm..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-300"
                />
              </div>

              {/* Save Button */}
              <div className="pt-1 flex justify-end">
                <button
                  type="button"
                  onClick={handleSaveEdit}
                  disabled={loadingAction === "save-edit"}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-md shadow-indigo-600/25 disabled:opacity-50"
                >
                  {loadingAction === "save-edit" ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Đang lưu...
                    </>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />
                      Lưu thay đổi
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            /* Normal Overview Details */
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                <span className="text-slate-400 font-medium block mb-1">
                  Khung giờ phục vụ
                </span>
                <div className="font-bold text-slate-800 flex items-center gap-1.5 text-sm">
                  <Clock className="w-4 h-4 text-slate-500" />
                  {format(startDate, "HH:mm")} - {format(endDate, "HH:mm")}
                </div>
                <span className="text-slate-400 text-[11px] block mt-0.5">
                  Thời lượng: {formatDuration(booking.totalDurationMins)}
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                <span className="text-slate-400 font-medium block mb-1">
                  Chuyên viên đảm nhiệm
                </span>
                <div className="font-bold text-slate-800 text-sm truncate">
                  {booking.staff?.name || "Chưa phân công"}
                </div>
                <span className="text-slate-400 text-[11px] block mt-0.5 truncate">
                  {booking.staff?.role || "Kỹ thuật viên"}
                </span>
              </div>
            </div>
          )}

          {/* Services breakdown */}
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
            <span className="text-slate-400 font-medium text-xs block mb-2">
              Danh mục dịch vụ
            </span>
            <div className="space-y-2">
              {booking.bookingServices.map((bs) => (
                <div
                  key={bs.id}
                  className="flex items-center justify-between text-xs py-1 border-b border-slate-100 last:border-none"
                >
                  <div className="flex items-center gap-2">
                    <Scissors className="w-3.5 h-3.5 text-slate-400" />
                    <div>
                      <p className="font-bold text-slate-800">
                        {bs.service.name}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {formatDuration(bs.durationAtBooking)}
                      </p>
                    </div>
                  </div>
                  <span className="font-black text-indigo-700">
                    {formatVND(bs.priceAtBooking)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Notes display */}
          {booking.customerNote && !isEditMode && (
            <div className="p-3 rounded-2xl bg-amber-50/70 border border-amber-200/80 text-xs text-amber-900">
              <span className="font-bold block mb-0.5">Ghi chú:</span>
              <p>{booking.customerNote}</p>
            </div>
          )}

          {/* Total Price & Summary */}
          <div className="flex items-center justify-between pt-1">
            <div>
              <span className="text-xs text-slate-400 block font-medium">
                Tổng thanh toán
              </span>
              <span className="text-2xl font-black text-indigo-700">
                {formatVND(booking.totalPrice)}
              </span>
            </div>
          </div>

          {/* Quick Status Action Buttons */}
          <div className="pt-3 border-t border-slate-100">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
              Thao tác trạng thái nhanh tại quầy
            </span>

            <div className="flex flex-wrap items-center gap-2">
              {/* Check-in */}
              {["PENDING", "CONFIRMED"].includes(booking.status) && (
                <button
                  type="button"
                  onClick={() => handleUpdateStatus("CHECKED_IN")}
                  disabled={loadingAction !== null}
                  className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold transition-all shadow-sm shadow-sky-600/25 flex items-center gap-1.5 disabled:opacity-50"
                >
                  {loadingAction === "CHECKED_IN" ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  Khách đã đến (Check-in)
                </button>
              )}

              {/* Complete */}
              {booking.status === "CHECKED_IN" && (
                <button
                  type="button"
                  onClick={() => handleUpdateStatus("COMPLETED")}
                  disabled={loadingAction !== null}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-sm shadow-emerald-600/25 flex items-center gap-1.5 disabled:opacity-50"
                >
                  {loadingAction === "COMPLETED" ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  )}
                  Hoàn thành & Thu tiền
                </button>
              )}

              {/* Confirm if pending */}
              {booking.status === "PENDING" && (
                <button
                  type="button"
                  onClick={() => handleUpdateStatus("CONFIRMED")}
                  disabled={loadingAction !== null}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all flex items-center gap-1.5 disabled:opacity-50"
                >
                  {loadingAction === "CONFIRMED" ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  )}
                  Xác nhận lịch
                </button>
              )}

              {/* No-show */}
              {booking.status === "CONFIRMED" && (
                <button
                  type="button"
                  onClick={() => handleUpdateStatus("NO_SHOW")}
                  disabled={loadingAction !== null}
                  className="px-3 py-2 rounded-xl border border-orange-200 text-orange-700 hover:bg-orange-50 text-xs font-bold transition-colors flex items-center gap-1.5 disabled:opacity-50"
                >
                  {loadingAction === "NO_SHOW" ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5" />
                  )}
                  Vắng mặt (No-show)
                </button>
              )}

              {/* Cancel */}
              {["PENDING", "CONFIRMED", "CHECKED_IN"].includes(
                booking.status
              ) && (
                <button
                  type="button"
                  onClick={() => handleUpdateStatus("CANCELLED")}
                  disabled={loadingAction !== null}
                  className="px-3 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-bold transition-colors flex items-center gap-1.5 disabled:opacity-50"
                >
                  {loadingAction === "CANCELLED" ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <X className="w-3.5 h-3.5" />
                  )}
                  Hủy lịch
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-6 pt-4 border-t border-slate-100 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
