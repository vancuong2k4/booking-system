"use client";

import React, { useState, useEffect } from "react";
import { format } from "date-fns";
import { Staff, Service } from "@prisma/client";
import {
  X,
  UserCheck,
  Scissors,
  Clock,
  Phone,
  User,
  AlertCircle,
  Loader2,
  Sparkles,
  PlusCircle,
} from "lucide-react";
import { formatVND, formatDuration } from "@/lib/utils";
import { useToast } from "@/components/ui/ToastProvider";

interface WalkInModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  staffList: Staff[];
  selectedDate: Date;
}

export default function WalkInModal({
  isOpen,
  onClose,
  onSuccess,
  staffList,
  selectedDate,
}: WalkInModalProps) {
  const toast = useToast();
  const [services, setServices] = useState<Service[]>([]);
  const [loadingServices, setLoadingServices] = useState(false);

  // Form State
  const [customerName, setCustomerName] = useState("Khách vãng lai");
  const [customerPhone, setCustomerPhone] = useState("0900000000");
  const [customerNote, setCustomerNote] = useState("Khách trực tiếp tại quầy");
  const [selectedStaffId, setSelectedStaffId] = useState<string>("");
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);

  // Time state (HH:mm)
  const [timeStr, setTimeStr] = useState<string>(() => {
    const now = new Date();
    const h = String(now.getHours()).padStart(2, "0");
    const m = String(Math.floor(now.getMinutes() / 15) * 15).padStart(2, "0");
    return `${h}:${m}`;
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch active services
  useEffect(() => {
    if (!isOpen) return;
    async function loadServices() {
      setLoadingServices(true);
      try {
        const res = await fetch("/api/admin/services");
        const json = await res.json();
        if (json.success) {
          setServices(json.data.filter((s: Service) => s.isActive));
        }
      } catch (err) {
        console.error("Failed to load services:", err);
      } finally {
        setLoadingServices(false);
      }
    }
    loadServices();

    // Default select first available staff if not set
    if (staffList.length > 0 && !selectedStaffId) {
      setSelectedStaffId(staffList[0].id);
    }
  }, [isOpen, staffList, selectedStaffId]);

  if (!isOpen) return null;

  // Calculations
  const selectedServices = services.filter((s) =>
    selectedServiceIds.includes(s.id)
  );
  const totalDurationMins = selectedServices.reduce(
    (sum, s) => sum + s.durationMins,
    0
  );
  const totalBufferMins = selectedServices.reduce(
    (sum, s) => sum + s.bufferMins,
    0
  );
  const totalPrice = selectedServices.reduce((sum, s) => sum + s.price, 0);

  const toggleService = (id: string) => {
    setSelectedServiceIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStaffId) {
      setError("Vui lòng chọn nhân viên phục vụ.");
      return;
    }
    if (selectedServiceIds.length === 0) {
      setError("Vui lòng chọn ít nhất 1 dịch vụ.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      // Build start DateTime from selectedDate + timeStr
      const [h, m] = timeStr.split(":").map(Number);
      const startDateTime = new Date(selectedDate);
      startDateTime.setHours(h, m, 0, 0);

      const payload = {
        customerName: customerName.trim() || "Khách vãng lai",
        customerPhone: customerPhone.trim() || "0900000000",
        customerNote: customerNote.trim() || "Khách trực tiếp tại quầy",
        staffId: selectedStaffId,
        serviceIds: selectedServiceIds,
        startTime: startDateTime.toISOString(),
      };

      const res = await fetch("/api/admin/bookings/walk-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json();

      if (!res.ok || !json.success) {
        throw new Error(
          json.message || "Không thể tạo lịch cho khách vãng lai."
        );
      }

      toast.success(
        `Đã tạo lịch Walk-in cho "${payload.customerName}" (Check-in)`,
        "Thêm khách thành công"
      );
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Đã có lỗi xảy ra khi tạo lịch.";
      setError(msg);
      toast.error(msg, "Không thể tạo Walk-in");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-7 border border-slate-200 shadow-2xl animate-in fade-in zoom-in-95 duration-200 my-8">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-md shadow-indigo-600/30">
              <PlusCircle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900 tracking-tight">
                Thêm lịch nhanh (Walk-in)
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                Tạo lịch phục vụ trực tiếp tại quầy — Tự động nhận trạng thái{" "}
                <span className="text-indigo-600 font-bold">CHECKED_IN</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-2xl hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Error message */}
        {error && (
          <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 flex items-start gap-2.5 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
            <p className="font-semibold">{error}</p>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Customer Name & Phone */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Tên khách hàng
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Khách vãng lai"
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Số điện thoại
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="0900000000"
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
                <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Staff & Start Time */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Chuyên viên phục vụ
              </label>
              <div className="relative">
                <select
                  value={selectedStaffId}
                  onChange={(e) => setSelectedStaffId(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-200 cursor-pointer appearance-none bg-white"
                >
                  <option value="" disabled>
                    -- Chọn nhân viên --
                  </option>
                  {staffList.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name} ({st.role})
                    </option>
                  ))}
                </select>
                <UserCheck className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Giờ bắt đầu phục vụ
              </label>
              <div className="relative">
                <input
                  type="time"
                  value={timeStr}
                  onChange={(e) => setTimeStr(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
                <Clock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Select Services */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-slate-700">
                Chọn Dịch vụ ({selectedServiceIds.length} đã chọn)
              </label>
              <span className="text-[11px] text-slate-400 font-medium">
                Ngày: {format(selectedDate, "dd/MM/yyyy")}
              </span>
            </div>

            {loadingServices ? (
              <div className="p-4 text-center text-xs text-slate-400 font-semibold">
                Đang tải danh mục dịch vụ...
              </div>
            ) : (
              <div className="max-h-48 overflow-y-auto rounded-2xl border border-slate-200/90 divide-y divide-slate-100 bg-slate-50/50 p-1">
                {services.map((s) => {
                  const isChecked = selectedServiceIds.includes(s.id);
                  return (
                    <div
                      key={s.id}
                      onClick={() => toggleService(s.id)}
                      className={`flex items-center justify-between p-2.5 rounded-xl cursor-pointer transition-all ${
                        isChecked
                          ? "bg-indigo-50/90 text-indigo-900 border border-indigo-200"
                          : "hover:bg-white text-slate-700"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {}}
                          className="rounded text-indigo-600 focus:ring-indigo-400 cursor-pointer"
                        />
                        <div>
                          <p className="text-xs font-bold leading-tight">
                            {s.name}
                          </p>
                          <p className="text-[10px] text-slate-400 font-medium">
                            {s.durationMins} phút (+{s.bufferMins}m nghỉ)
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-bold text-indigo-700">
                        {formatVND(s.price)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Note */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Ghi chú tại quầy
            </label>
            <input
              type="text"
              value={customerNote}
              onChange={(e) => setCustomerNote(e.target.value)}
              placeholder="Yêu cầu đặc biệt của khách..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>

          {/* Summary Box */}
          <div className="p-3.5 rounded-2xl bg-indigo-50/60 border border-indigo-100 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-semibold text-slate-500 block">
                Tổng thời lượng & Chi phí
              </span>
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5 mt-0.5">
                <Clock className="w-3.5 h-3.5 text-indigo-600" />
                {formatDuration(totalDurationMins)}
                {totalBufferMins > 0 && (
                  <span className="text-[10px] text-slate-400 font-normal">
                    (Buffer: +{totalBufferMins}m)
                  </span>
                )}
              </span>
            </div>
            <div className="text-right">
              <span className="text-[11px] font-semibold text-slate-500 block">
                Tổng tiền
              </span>
              <span className="text-lg font-black text-indigo-700">
                {formatVND(totalPrice)}
              </span>
            </div>
          </div>

          {/* Footer Submit Buttons */}
          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-bold transition-colors"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={isSubmitting || selectedServiceIds.length === 0}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-md shadow-indigo-600/25 flex items-center gap-1.5 disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Đang tạo lịch...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Xác nhận Khách vào làm
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
