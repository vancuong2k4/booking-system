"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { Service } from "@prisma/client";
import ServiceFormModal from "@/components/admin/ServiceFormModal";
import {
  Scissors,
  Plus,
  Search,
  Edit3,
  Trash2,
  Clock,
  Sparkles,
  CheckCircle2,
  PauseCircle,
  AlertCircle,
  DollarSign,
  Layers,
} from "lucide-react";
import { formatVND, formatDuration } from "@/lib/utils";
import { useToast } from "@/components/ui/ToastProvider";

export default function AdminServicesPage() {
  const toast = useToast();
  const [services, setServices] = useState<Service[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "INACTIVE">("ALL");

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);

  const fetchServices = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/services?includeInactive=true");
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Không thể tải danh mục dịch vụ.");
      }
      setServices(json.data || []);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Đã có lỗi khi tải dữ liệu."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchServices();
  }, [fetchServices]);

  // Toggle active status directly
  const handleToggleActive = async (service: Service) => {
    try {
      const res = await fetch(`/api/admin/services/${service.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !service.isActive }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Không thể cập nhật trạng thái.");
      }
      toast.success(
        !service.isActive
          ? `Đã kích hoạt lại dịch vụ "${service.name}"`
          : `Đã tạm ngưng dịch vụ "${service.name}"`
      );
      fetchServices();
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Lỗi cập nhật trạng thái.";
      setError(msg);
      toast.error(msg);
    }
  };

  // Delete or soft-deactivate service
  const handleDelete = async (service: Service) => {
    if (
      !window.confirm(
        `Bạn có chắc muốn xóa dịch vụ "${service.name}"?\n(Nếu dịch vụ đã từng được khách đặt, hệ thống sẽ chuyển sang trạng thái Tạm ngưng để bảo toàn lịch sử)`
      )
    ) {
      return;
    }

    try {
      const res = await fetch(`/api/admin/services/${service.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Không thể xóa dịch vụ.");
      }
      toast.success(json.message || "Đã xóa dịch vụ!");
      fetchServices();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Lỗi khi xóa dịch vụ.";
      setError(msg);
      toast.error(msg);
    }
  };

  // Filtered list
  const filteredServices = useMemo(() => {
    return services.filter((s) => {
      const matchesSearch =
        s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (s.description || "").toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && s.isActive) ||
        (statusFilter === "INACTIVE" && !s.isActive);
      return matchesSearch && matchesStatus;
    });
  }, [services, searchQuery, statusFilter]);

  // Metrics
  const stats = useMemo(() => {
    const active = services.filter((s) => s.isActive);
    const inactive = services.filter((s) => !s.isActive);
    const avgPrice =
      active.length > 0
        ? Math.round(
            active.reduce((sum, s) => sum + s.price, 0) / active.length
          )
        : 0;
    return {
      total: services.length,
      active: active.length,
      inactive: inactive.length,
      avgPrice,
    };
  }, [services]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Scissors className="w-6 h-6 text-indigo-600" />
            Quản lý Danh mục Dịch vụ
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 font-medium">
            Thiết lập đơn giá, thời lượng thực hiện và thời gian dọn dẹp
            (Buffer Time) cho từng dịch vụ
          </p>
        </div>

        <button
          onClick={() => {
            setEditingService(null);
            setIsModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md shadow-indigo-600/25 transition-all active:scale-95"
        >
          <Plus className="w-4 h-4" />
          Thêm Dịch vụ Mới
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-bold text-slate-500 uppercase">
              Tổng dịch vụ
            </span>
            <Layers className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="text-2xl font-black text-slate-900">{stats.total}</p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-bold text-slate-500 uppercase">
              Đang phục vụ
            </span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-black text-emerald-700">{stats.active}</p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-bold text-slate-500 uppercase">
              Tạm ngưng
            </span>
            <PauseCircle className="w-4 h-4 text-slate-400" />
          </div>
          <p className="text-2xl font-black text-slate-600">{stats.inactive}</p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-bold text-slate-500 uppercase">
              Giá trung bình
            </span>
            <DollarSign className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-900">
            {formatVND(stats.avgPrice)}
          </p>
        </div>
      </div>

      {/* Error banner */}
      {error && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center gap-2.5 text-xs font-bold">
          <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Search & Filter Controls */}
      <div className="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm kiếm dịch vụ theo tên hoặc mô tả..."
            className="w-full pl-10 pr-4 py-2 rounded-2xl border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </div>

        <div className="flex items-center gap-1.5 bg-slate-100/80 p-1 rounded-2xl">
          {(
            [
              { id: "ALL", label: "Tất cả" },
              { id: "ACTIVE", label: "Đang mở" },
              { id: "INACTIVE", label: "Tạm ngưng" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                statusFilter === tab.id
                  ? "bg-white text-indigo-700 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Services Table / List */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center">
            <div className="animate-spin w-8 h-8 rounded-full border-4 border-indigo-200 border-t-indigo-600 mx-auto mb-3" />
            <p className="text-xs font-bold text-slate-500">
              Đang tải danh mục dịch vụ...
            </p>
          </div>
        ) : filteredServices.length === 0 ? (
          <div className="p-12 text-center">
            <Scissors className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="text-sm font-bold text-slate-700">
              Không tìm thấy dịch vụ nào
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Thử thay đổi bộ lọc hoặc bấm nút &quot;Thêm Dịch vụ Mới&quot;
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Card View (< md) */}
            <div className="md:hidden divide-y divide-slate-100">
              {filteredServices.map((service) => (
                <div
                  key={service.id}
                  className={`p-4 space-y-3 ${
                    !service.isActive ? "opacity-65 bg-slate-50/50" : ""
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-bold text-slate-900 text-sm">
                        {service.name}
                      </h3>
                      {service.description && (
                        <p className="text-slate-500 text-xs line-clamp-2 mt-0.5">
                          {service.description}
                        </p>
                      )}
                    </div>
                    <span className="font-black text-indigo-700 text-sm whitespace-nowrap">
                      {formatVND(service.price)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 font-bold">
                      <Clock className="w-3 h-3 text-slate-500" />
                      {formatDuration(service.durationMins)}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-200/70 font-bold">
                      <Sparkles className="w-3 h-3 text-amber-500" />+
                      {service.bufferMins}p buffer
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <button
                      onClick={() => handleToggleActive(service)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-bold text-[11px] border transition-colors ${
                        service.isActive
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-slate-100 text-slate-600 border-slate-200"
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          service.isActive ? "bg-emerald-500" : "bg-slate-400"
                        }`}
                      />
                      {service.isActive ? "Đang hoạt động" : "Tạm ngưng"}
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => {
                          setEditingService(service);
                          setIsModalOpen(true);
                        }}
                        className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:text-indigo-600"
                        title="Chỉnh sửa"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(service)}
                        className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:text-rose-600"
                        title="Xóa"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table View (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/90 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3.5 px-5">Dịch vụ</th>
                    <th className="py-3.5 px-4">Đơn giá</th>
                    <th className="py-3.5 px-4">Thời lượng</th>
                    <th className="py-3.5 px-4">Buffer dọn dẹp</th>
                    <th className="py-3.5 px-4">Trạng thái</th>
                    <th className="py-3.5 px-5 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredServices.map((service) => (
                    <tr
                      key={service.id}
                      className={`hover:bg-slate-50/70 transition-colors ${
                        !service.isActive ? "opacity-65 bg-slate-50/40" : ""
                      }`}
                    >
                      <td className="py-3.5 px-5 max-w-xs">
                        <p className="font-bold text-slate-900 text-sm">
                          {service.name}
                        </p>
                        {service.description && (
                          <p className="text-slate-500 text-[11px] line-clamp-1 mt-0.5">
                            {service.description}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-black text-indigo-700 text-sm whitespace-nowrap">
                        {formatVND(service.price)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-bold">
                          <Clock className="w-3.5 h-3.5 text-slate-500" />
                          {formatDuration(service.durationMins)}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 border border-amber-200/70 font-bold">
                          <Sparkles className="w-3 h-3 text-amber-500" />+
                          {service.bufferMins} phút
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <button
                          onClick={() => handleToggleActive(service)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-bold text-[11px] border transition-colors ${
                            service.isActive
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                              : "bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200"
                          }`}
                          title="Bấm để bật/tắt dịch vụ"
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              service.isActive ? "bg-emerald-500" : "bg-slate-400"
                            }`}
                          />
                          {service.isActive ? "Đang hoạt động" : "Tạm ngưng"}
                        </button>
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => {
                              setEditingService(service);
                              setIsModalOpen(true);
                            }}
                            className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:text-indigo-600 hover:border-indigo-200 hover:bg-indigo-50/50 transition-colors"
                            title="Chỉnh sửa"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(service)}
                            className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50/50 transition-colors"
                            title="Xóa hoặc Ngưng hoạt động"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Add/Edit Service Modal */}
      <ServiceFormModal
        isOpen={isModalOpen}
        service={editingService}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => {
          toast.success(
            editingService
              ? "Đã cập nhật dịch vụ thành công!"
              : "Đã tạo dịch vụ mới thành công!"
          );
          fetchServices();
        }}
      />
    </div>
  );
}
