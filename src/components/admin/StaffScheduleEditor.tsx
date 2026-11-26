"use client";

import React, { useState, useEffect, useCallback } from "react";
import { format } from "date-fns";
import { Staff, StaffSchedule, StaffTimeOff } from "@prisma/client";
import {
  Clock,
  Coffee,
  Copy,
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
  CalendarOff,
  Plus,
  Trash2,
  CalendarDays,
} from "lucide-react";

interface StaffScheduleEditorProps {
  staff: Staff & { schedules?: StaffSchedule[] };
  onSaved?: () => void;
}

interface DayScheduleState {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  breakStart: string;
  breakEnd: string;
  isWorkingDay: boolean;
}

const ORDERED_DAYS: { dayOfWeek: number; label: string; short: string }[] = [
  { dayOfWeek: 1, label: "Thứ Hai", short: "T2" },
  { dayOfWeek: 2, label: "Thứ Ba", short: "T3" },
  { dayOfWeek: 3, label: "Thứ Tư", short: "T4" },
  { dayOfWeek: 4, label: "Thứ Năm", short: "T5" },
  { dayOfWeek: 5, label: "Thứ Sáu", short: "T6" },
  { dayOfWeek: 6, label: "Thứ Bảy", short: "T7" },
  { dayOfWeek: 0, label: "Chủ Nhật", short: "CN" },
];

function buildInitialScheduleMap(
  schedules?: StaffSchedule[]
): DayScheduleState[] {
  return ORDERED_DAYS.map((day) => {
    const found = schedules?.find((s) => s.dayOfWeek === day.dayOfWeek);
    return {
      dayOfWeek: day.dayOfWeek,
      startTime: found?.startTime || "08:30",
      endTime: found?.endTime || "18:00",
      breakStart: found?.breakStart || "12:00",
      breakEnd: found?.breakEnd || "13:00",
      isWorkingDay: found ? found.isWorkingDay : day.dayOfWeek !== 0,
    };
  });
}

export default function StaffScheduleEditor({
  staff,
  onSaved,
}: StaffScheduleEditorProps) {
  const [activeTab, setActiveTab] = useState<"weekly" | "timeoff">("weekly");

  // Weekly Schedule State
  const [days, setDays] = useState<DayScheduleState[]>(() =>
    buildInitialScheduleMap(staff.schedules)
  );
  const [isSavingSchedule, setIsSavingSchedule] = useState(false);

  // Time-off State
  const [timeOffs, setTimeOffs] = useState<StaffTimeOff[]>([]);
  const [loadingTimeOffs, setLoadingTimeOffs] = useState(false);
  const [offDate, setOffDate] = useState(() =>
    format(new Date(), "yyyy-MM-dd")
  );
  const [offStart, setOffStart] = useState("14:00");
  const [offEnd, setOffEnd] = useState("17:00");
  const [offReason, setOffReason] = useState("");
  const [isAddingTimeOff, setIsAddingTimeOff] = useState(false);

  // Feedback
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Reset schedule rows when selected staff changes
  useEffect(() => {
    setDays(buildInitialScheduleMap(staff.schedules));
    setError(null);
    setSuccessMsg(null);
  }, [staff]);

  // Fetch time-offs for this staff
  const fetchTimeOffs = useCallback(async () => {
    setLoadingTimeOffs(true);
    try {
      const res = await fetch(`/api/admin/time-off?staffId=${staff.id}`);
      const json = await res.json();
      if (json.success) {
        setTimeOffs(json.data || []);
      }
    } catch (err) {
      console.error("Failed to fetch time-offs:", err);
    } finally {
      setLoadingTimeOffs(false);
    }
  }, [staff.id]);

  useEffect(() => {
    fetchTimeOffs();
  }, [fetchTimeOffs]);

  const showSuccess = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 3500);
  };

  const updateDay = (
    dayOfWeek: number,
    patch: Partial<DayScheduleState>
  ) => {
    setDays((prev) =>
      prev.map((d) => (d.dayOfWeek === dayOfWeek ? { ...d, ...patch } : d))
    );
  };

  const handleCopyMondayToWorkingDays = () => {
    const monday = days.find((d) => d.dayOfWeek === 1);
    if (!monday) return;
    setDays((prev) =>
      prev.map((d) =>
        d.isWorkingDay && d.dayOfWeek !== 1
          ? {
              ...d,
              startTime: monday.startTime,
              endTime: monday.endTime,
              breakStart: monday.breakStart,
              breakEnd: monday.breakEnd,
            }
          : d
      )
    );
    showSuccess("Đã sao chép khung giờ Thứ Hai cho tất cả các ngày làm việc!");
  };

  const handleSaveSchedules = async () => {
    setError(null);

    // Client-side sanity check
    for (const d of days) {
      if (!d.isWorkingDay) continue;
      if (d.startTime >= d.endTime) {
        const label =
          ORDERED_DAYS.find((x) => x.dayOfWeek === d.dayOfWeek)?.label || "";
        setError(`${label}: Giờ vào ca phải nhỏ hơn giờ tan ca.`);
        return;
      }
      if ((d.breakStart && !d.breakEnd) || (!d.breakStart && d.breakEnd)) {
        const label =
          ORDERED_DAYS.find((x) => x.dayOfWeek === d.dayOfWeek)?.label || "";
        setError(
          `${label}: Vui lòng nhập đầy đủ cả giờ bắt đầu và kết thúc nghỉ trưa (hoặc xóa cả hai).`
        );
        return;
      }
      if (d.breakStart && d.breakEnd) {
        if (d.breakStart >= d.breakEnd) {
          const label =
            ORDERED_DAYS.find((x) => x.dayOfWeek === d.dayOfWeek)?.label || "";
          setError(`${label}: Giờ nghỉ trưa không hợp lệ.`);
          return;
        }
        if (d.breakStart < d.startTime || d.breakEnd > d.endTime) {
          const label =
            ORDERED_DAYS.find((x) => x.dayOfWeek === d.dayOfWeek)?.label || "";
          setError(`${label}: Giờ nghỉ trưa phải nằm trong khoảng giờ làm việc.`);
          return;
        }
      }
    }

    setIsSavingSchedule(true);
    try {
      const payload = {
        staffId: staff.id,
        schedules: days.map((d) => ({
          dayOfWeek: d.dayOfWeek,
          startTime: d.startTime,
          endTime: d.endTime,
          breakStart: d.breakStart || null,
          breakEnd: d.breakEnd || null,
          isWorkingDay: d.isWorkingDay,
        })),
      };

      const res = await fetch("/api/admin/schedules", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Không thể lưu lịch làm việc.");
      }

      showSuccess(`Đã lưu ca làm việc 7 ngày cho ${staff.name}!`);
      onSaved?.();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Đã có lỗi khi lưu lịch làm việc."
      );
    } finally {
      setIsSavingSchedule(false);
    }
  };

  const handleAddTimeOff = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!offDate || !offStart || !offEnd) {
      setError("Vui lòng chọn đầy đủ ngày và khung giờ nghỉ.");
      return;
    }

    const startDateTime = new Date(`${offDate}T${offStart}:00`);
    const endDateTime = new Date(`${offDate}T${offEnd}:00`);

    if (startDateTime >= endDateTime) {
      setError("Giờ kết thúc nghỉ phải sau giờ bắt đầu.");
      return;
    }

    setIsAddingTimeOff(true);
    try {
      const res = await fetch("/api/admin/time-off", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          staffId: staff.id,
          startDateTime: startDateTime.toISOString(),
          endDateTime: endDateTime.toISOString(),
          reason: offReason.trim() || null,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Không thể tạo đơn nghỉ phép.");
      }

      setOffReason("");
      showSuccess("Đã đăng ký lịch nghỉ phép thành công!");
      fetchTimeOffs();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Đã có lỗi khi tạo nghỉ phép."
      );
    } finally {
      setIsAddingTimeOff(false);
    }
  };

  const handleDeleteTimeOff = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/time-off/${id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Không thể xóa đơn nghỉ phép.");
      }
      showSuccess("Đã xóa đơn nghỉ phép!");
      fetchTimeOffs();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Lỗi khi xóa đơn nghỉ phép."
      );
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
      {/* Staff Profile Top Header */}
      <div className="p-5 border-b border-slate-100 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-600 flex items-center justify-center text-white font-black text-lg shadow-sm shrink-0 overflow-hidden">
            {staff.avatar ? (
              <img
                src={staff.avatar}
                alt={staff.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <span>{staff.name.charAt(0)}</span>
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-black text-slate-900">
                {staff.name}
              </h2>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                  staff.isActive
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-slate-100 text-slate-500 border-slate-200"
                }`}
              >
                {staff.isActive ? "Đang trực" : "Ngưng hoạt động"}
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium">
              {staff.role} • {staff.phone}
            </p>
          </div>
        </div>

        {/* Mode Tabs */}
        <div className="flex items-center gap-1.5 bg-white p-1 rounded-2xl border border-slate-200">
          <button
            onClick={() => setActiveTab("weekly")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              activeTab === "weekly"
                ? "bg-indigo-600 text-white shadow-xs"
                : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            <CalendarDays className="w-3.5 h-3.5" />
            Ca làm việc (7 ngày)
          </button>
          <button
            onClick={() => setActiveTab("timeoff")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              activeTab === "timeoff"
                ? "bg-indigo-600 text-white shadow-xs"
                : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            <CalendarOff className="w-3.5 h-3.5" />
            Nghỉ phép ({timeOffs.length})
          </button>
        </div>
      </div>

      {/* Banners */}
      <div className="px-5 pt-4 space-y-2">
        {successMsg && (
          <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-2 text-xs font-bold">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}
        {error && (
          <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center gap-2 text-xs font-bold">
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* TAB 1: WEEKLY SCHEDULE EDITOR */}
      {activeTab === "weekly" && (
        <div className="p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <p className="text-xs text-slate-500 font-medium">
              Cấu hình giờ vào ca, giờ tan ca và giờ nghỉ trưa cố định cho từng
              ngày trong tuần
            </p>
            <button
              type="button"
              onClick={handleCopyMondayToWorkingDays}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100 text-indigo-700 text-xs font-bold transition-colors self-start sm:self-auto"
            >
              <Copy className="w-3.5 h-3.5" />
              Áp dụng giờ Thứ Hai cho cả tuần
            </button>
          </div>

          <div className="space-y-2.5">
            {days.map((dayState) => {
              const dayInfo = ORDERED_DAYS.find(
                (d) => d.dayOfWeek === dayState.dayOfWeek
              )!;

              return (
                <div
                  key={dayState.dayOfWeek}
                  className={`p-3.5 rounded-2xl border transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${
                    dayState.isWorkingDay
                      ? "bg-white border-slate-200"
                      : "bg-slate-50/80 border-slate-200/70 opacity-75"
                  }`}
                >
                  {/* Day label + Toggle */}
                  <div className="flex items-center justify-between lg:w-44 shrink-0">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-black ${
                          dayState.isWorkingDay
                            ? "bg-indigo-100 text-indigo-700"
                            : "bg-slate-200 text-slate-500"
                        }`}
                      >
                        {dayInfo.short}
                      </span>
                      <span className="font-bold text-sm text-slate-800">
                        {dayInfo.label}
                      </span>
                    </div>

                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={dayState.isWorkingDay}
                        onChange={(e) =>
                          updateDay(dayState.dayOfWeek, {
                            isWorkingDay: e.target.checked,
                          })
                        }
                        className="sr-only peer"
                      />
                      <div className="w-9 h-5 bg-slate-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500" />
                    </label>
                  </div>

                  {/* Shift & Break inputs */}
                  {dayState.isWorkingDay ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
                      {/* Shift hours */}
                      <div className="flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200/80">
                        <Clock className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                        <span className="text-[11px] font-bold text-slate-500 whitespace-nowrap">
                          Ca làm:
                        </span>
                        <input
                          type="time"
                          value={dayState.startTime}
                          onChange={(e) =>
                            updateDay(dayState.dayOfWeek, {
                              startTime: e.target.value,
                            })
                          }
                          className="text-xs font-bold text-slate-800 bg-transparent focus:outline-none w-full"
                        />
                        <span className="text-slate-400">-</span>
                        <input
                          type="time"
                          value={dayState.endTime}
                          onChange={(e) =>
                            updateDay(dayState.dayOfWeek, {
                              endTime: e.target.value,
                            })
                          }
                          className="text-xs font-bold text-slate-800 bg-transparent focus:outline-none w-full"
                        />
                      </div>

                      {/* Break hours */}
                      <div className="flex items-center gap-2 bg-amber-50/50 px-3 py-1.5 rounded-xl border border-amber-200/70">
                        <Coffee className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span className="text-[11px] font-bold text-amber-700 whitespace-nowrap">
                          Nghỉ trưa:
                        </span>
                        <input
                          type="time"
                          value={dayState.breakStart}
                          onChange={(e) =>
                            updateDay(dayState.dayOfWeek, {
                              breakStart: e.target.value,
                            })
                          }
                          className="text-xs font-bold text-slate-800 bg-transparent focus:outline-none w-full"
                        />
                        <span className="text-amber-400">-</span>
                        <input
                          type="time"
                          value={dayState.breakEnd}
                          onChange={(e) =>
                            updateDay(dayState.dayOfWeek, {
                              breakEnd: e.target.value,
                            })
                          }
                          className="text-xs font-bold text-slate-800 bg-transparent focus:outline-none w-full"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="flex-1 text-xs font-semibold text-slate-400 italic py-1.5">
                      Nghỉ ca cả ngày — Không nhận lịch hẹn
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={handleSaveSchedules}
              disabled={isSavingSchedule}
              className="px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md shadow-indigo-600/25 flex items-center gap-2 transition-all disabled:opacity-50"
            >
              {isSavingSchedule ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Đang lưu lịch làm việc...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  Lưu Ca Làm Việc 7 Ngày
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: TIME-OFF MANAGEMENT */}
      {activeTab === "timeoff" && (
        <div className="p-5 space-y-5">
          {/* Add Time-Off Form */}
          <form
            onSubmit={handleAddTimeOff}
            className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3"
          >
            <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-indigo-600" />
              Đăng ký Khung giờ Nghỉ phép đột xuất
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Ngày nghỉ
                </label>
                <input
                  type="date"
                  value={offDate}
                  onChange={(e) => setOffDate(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Từ giờ
                </label>
                <input
                  type="time"
                  value={offStart}
                  onChange={(e) => setOffStart(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Đến giờ
                </label>
                <input
                  type="time"
                  value={offEnd}
                  onChange={(e) => setOffEnd(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={offReason}
                onChange={(e) => setOffReason(e.target.value)}
                placeholder="Lý do nghỉ (VD: Khám sức khỏe, việc gia đình...)"
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
              <button
                type="submit"
                disabled={isAddingTimeOff}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all flex items-center justify-center gap-1.5 disabled:opacity-50 shrink-0"
              >
                {isAddingTimeOff ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Plus className="w-3.5 h-3.5" />
                )}
                Thêm lịch nghỉ
              </button>
            </div>
          </form>

          {/* Time-Off List */}
          <div>
            <h4 className="text-xs font-bold text-slate-600 mb-2.5">
              Danh sách đơn nghỉ phép đã ghi nhận
            </h4>

            {loadingTimeOffs ? (
              <div className="p-6 text-center text-xs text-slate-400 font-semibold">
                Đang tải lịch nghỉ phép...
              </div>
            ) : timeOffs.length === 0 ? (
              <div className="p-8 text-center rounded-2xl border border-dashed border-slate-200 text-slate-400">
                <CalendarOff className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                <p className="text-xs font-semibold">
                  Chưa có đơn nghỉ phép nào cho nhân viên này
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {timeOffs.map((item) => {
                  const start = new Date(item.startDateTime);
                  const end = new Date(item.endDateTime);
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between p-3.5 rounded-2xl border border-slate-200 bg-white hover:border-slate-300 transition-colors"
                    >
                      <div>
                        <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                          <span>{format(start, "dd/MM/yyyy")}</span>
                          <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200">
                            {format(start, "HH:mm")} - {format(end, "HH:mm")}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-1">
                          {item.reason || "Không có ghi chú lý do"}
                        </p>
                      </div>
                      <button
                        onClick={() => handleDeleteTimeOff(item.id)}
                        className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 transition-colors"
                        title="Xóa lịch nghỉ phép"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
