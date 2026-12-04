"use client";

import React, { useState, useEffect, useCallback } from "react";
import { AdminDashboardStats, StatsPeriod } from "@/lib/stats-service";
import StatsOverviewCards from "@/components/admin/StatsOverviewCards";
import RevenueChart from "@/components/admin/RevenueChart";
import StaffPerformanceTable from "@/components/admin/StaffPerformanceTable";
import { BarChart3, RotateCw, AlertCircle } from "lucide-react";
import { useToast } from "@/components/ui/ToastProvider";

const PERIOD_TABS: { id: StatsPeriod; label: string }[] = [
  { id: "today", label: "Hôm nay" },
  { id: "week", label: "Tuần này" },
  { id: "month", label: "Tháng này" },
  { id: "all", label: "Tất cả" },
];

export default function AdminStatsPage() {
  const toast = useToast();
  const [period, setPeriod] = useState<StatsPeriod>("week");
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/stats?period=${period}`);
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Không thể tải dữ liệu thống kê.");
      }
      setStats(json.data);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Đã có lỗi khi tải báo cáo.";
      setError(msg);
      toast.error(msg, "Lỗi tải báo cáo");
    } finally {
      setIsLoading(false);
    }
  }, [period, toast]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  return (
    <div className="space-y-6">
      {/* Header & Period Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-indigo-600" />
            Dashboard Tổng quan & Thống kê
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 font-medium">
            Theo dõi doanh thu ngày/tuần, tỷ lệ hoàn thành, tỷ lệ hủy/vắng mặt
            và hiệu suất nhân viên
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center bg-white border border-slate-200 p-1 rounded-2xl shadow-xs">
            {PERIOD_TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setPeriod(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  period === tab.id
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            onClick={fetchStats}
            disabled={isLoading}
            className="p-2.5 rounded-2xl border border-slate-200 bg-white text-slate-600 hover:text-indigo-600 hover:border-indigo-200 transition-all shadow-xs disabled:opacity-50"
            title="Làm mới báo cáo"
          >
            <RotateCw
              className={`w-4 h-4 ${isLoading ? "animate-spin text-indigo-600" : ""}`}
            />
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center gap-2.5 text-xs font-bold">
          <AlertCircle className="w-5 h-5 text-rose-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* KPI Cards */}
      <StatsOverviewCards stats={stats} period={period} isLoading={isLoading} />

      {/* Charts & Status Breakdown */}
      <RevenueChart stats={stats} isLoading={isLoading} />

      {/* Staff Performance & Top Services */}
      <StaffPerformanceTable stats={stats} isLoading={isLoading} />
    </div>
  );
}
