"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Staff, StaffSchedule } from "@prisma/client";
import StaffFormModal from "@/components/admin/StaffFormModal";
import StaffScheduleEditor from "@/components/admin/StaffScheduleEditor";
import {
  Users,
  Plus,
  Edit3,
  Trash2,
  Phone,
  AlertCircle,
  CheckCircle2,
  UserCheck,
  CalendarDays,
} from "lucide-react";

type StaffWithSchedules = Staff & {
  schedules?: StaffSchedule[];
};

export default function AdminStaffPage() {
  const [staffList, setStaffList] = useState<StaffWithSchedules[]>([]);
  const [selectedStaffId, setSelectedStaffId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<Staff | null>(null);

  const fetchStaff = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/staff?includeInactive=true");
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Không thể tải danh sách nhân sự.");
      }
      const list: StaffWithSchedules[] = json.data || [];
      setStaffList(list);

      // Select first staff if none selected or selected no longer exists
      setSelectedStaffId((prev) => {
        if (prev && list.some((s) => s.id === prev)) return prev;
        return list.length > 0 ? list[0].id : null;
      });
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Đã có lỗi khi tải dữ liệu."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStaff();
  }, [fetchStaff]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const handleDeleteStaff = async (
    e: React.MouseEvent,
    staffMember: Staff
  ) => {
    e.stopPropagation();
    if (
      !window.confirm(
        `Bạn có chắc muốn xóa nhân viên "${staffMember.name}"?\n(Nếu nhân viên đã có lịch sử đặt lịch, hệ thống sẽ chuyển sang Ngưng hoạt động)`
      )
    ) {
      return;
    }

    try {
      const res = await fetch(`/api/admin/staff/${staffMember.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Không thể xóa nhân viên.");
      }
      showToast(json.message || "Đã xóa nhân viên!");
      fetchStaff();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Lỗi khi xóa nhân viên.");
    }
  };

  const selectedStaff =
    staffList.find((s) => s.id === selectedStaffId) || null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Users className="w-6 h-6 text-indigo-600" />
            Quản lý Nhân sự & Ca làm việc
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 font-medium">
            Quản lý hồ sơ kỹ thuật viên, thiết lập lịch làm việc 7 ngày và đăng
            ký lịch nghỉ phép
          </p>
        </div>

        <button
          onClick={() => {
            setEditingStaff(null);
            setIsModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md shadow-indigo-600/25 transition-all active:scale-95"
        >
          <Plus className="w-4 h-4" />
          Thêm Nhân viên Mới
        </button>
      </div>

      {/* Banners */}
      {toastMsg && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-2.5 text-xs font-bold">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center gap-2.5 text-xs font-bold">
          <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Main Grid Layout: Left Staff Directory + Right Schedule Editor */}
      {isLoading && staffList.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 border border-slate-200/80 text-center">
          <div className="animate-spin w-8 h-8 rounded-full border-4 border-indigo-200 border-t-indigo-600 mx-auto mb-3" />
          <p className="text-xs font-bold text-slate-500">
            Đang tải danh sách nhân sự...
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Panel: Staff Directory */}
          <div className="lg:col-span-4 bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
              <h2 className="text-xs font-black text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-indigo-600" />
                Đội ngũ Nhân viên ({staffList.length})
              </h2>
            </div>

            <div className="divide-y divide-slate-100 max-h-[650px] overflow-y-auto">
              {staffList.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400">
                  Chưa có nhân viên nào. Hãy bấm &quot;Thêm Nhân viên Mới&quot;.
                </div>
              ) : (
                staffList.map((member) => {
                  const isSelected = member.id === selectedStaffId;
                  const workingDaysCount =
                    member.schedules?.filter((s) => s.isWorkingDay).length ?? 0;

                  return (
                    <div
                      key={member.id}
                      onClick={() => setSelectedStaffId(member.id)}
                      className={`p-3.5 cursor-pointer transition-all flex items-center justify-between gap-2 ${
                        isSelected
                          ? "bg-indigo-50/90 border-l-4 border-l-indigo-600"
                          : "hover:bg-slate-50"
                      } ${!member.isActive ? "opacity-60" : ""}`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-500 to-violet-600 flex items-center justify-center text-white font-bold text-sm shrink-0 overflow-hidden">
                          {member.avatar ? (
                            <img
                              src={member.avatar}
                              alt={member.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span>{member.name.charAt(0)}</span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <h3 className="font-bold text-sm text-slate-900 truncate">
                              {member.name}
                            </h3>
                            {!member.isActive && (
                              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-200 text-slate-600">
                                Nghỉ
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 font-medium truncate">
                            {member.role}
                          </p>
                          <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5">
                            <span className="flex items-center gap-0.5">
                              <Phone className="w-2.5 h-2.5" />
                              {member.phone}
                            </span>
                            <span>•</span>
                            <span className="flex items-center gap-0.5 text-indigo-600 font-semibold">
                              <CalendarDays className="w-2.5 h-2.5" />
                              {workingDaysCount} ngày/tuần
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingStaff(member);
                            setIsModalOpen(true);
                          }}
                          className="p-1.5 rounded-xl text-slate-400 hover:text-indigo-600 hover:bg-white transition-colors"
                          title="Sửa hồ sơ"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(e) => handleDeleteStaff(e, member)}
                          className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-white transition-colors"
                          title="Xóa / Ngưng hoạt động"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Panel: Weekly Schedule & Time-Off Editor */}
          <div className="lg:col-span-8">
            {selectedStaff ? (
              <StaffScheduleEditor
                staff={selectedStaff}
                onSaved={fetchStaff}
              />
            ) : (
              <div className="bg-white rounded-3xl p-12 border border-slate-200/80 text-center text-slate-400">
                <Users className="w-10 h-10 mx-auto mb-2 text-slate-300" />
                <p className="text-sm font-bold text-slate-600">
                  Chọn một nhân viên để cấu hình ca làm việc
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add/Edit Staff Modal */}
      <StaffFormModal
        isOpen={isModalOpen}
        staff={editingStaff}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => {
          showToast(
            editingStaff
              ? "Đã cập nhật hồ sơ nhân viên!"
              : "Đã thêm nhân viên mới thành công!"
          );
          fetchStaff();
        }}
      />
    </div>
  );
}
