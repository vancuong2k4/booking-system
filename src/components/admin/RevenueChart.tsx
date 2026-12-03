"use client";

import React, { useState } from "react";
import { AdminDashboardStats } from "@/lib/stats-service";
import { BarChart3, PieChart } from "lucide-react";
import { formatVND } from "@/lib/utils";

interface RevenueChartProps {
  stats: AdminDashboardStats | null;
  isLoading: boolean;
}

export default function RevenueChart({ stats, isLoading }: RevenueChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (isLoading || !stats) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 h-80 rounded-3xl bg-white border border-slate-200/80 animate-pulse" />
        <div className="lg:col-span-4 h-80 rounded-3xl bg-white border border-slate-200/80 animate-pulse" />
      </div>
    );
  }

  const { dailyChart, summary } = stats;
  const maxVal = Math.max(
    ...dailyChart.map((d) => Math.max(d.revenue, d.expectedRevenue)),
    100000
  );

  const statusItems = [
    {
      label: "Hoàn thành",
      count: summary.completedCount,
      color: "bg-emerald-500",
      textColor: "text-emerald-700",
      dotColor: "bg-emerald-500",
    },
    {
      label: "Đang phục vụ",
      count: summary.checkedInCount,
      color: "bg-sky-500",
      textColor: "text-sky-700",
      dotColor: "bg-sky-500",
    },
    {
      label: "Đã xác nhận",
      count: summary.confirmedCount,
      color: "bg-indigo-500",
      textColor: "text-indigo-700",
      dotColor: "bg-indigo-500",
    },
    {
      label: "Chờ duyệt",
      count: summary.pendingCount,
      color: "bg-amber-400",
      textColor: "text-amber-700",
      dotColor: "bg-amber-400",
    },
    {
      label: "Đã hủy",
      count: summary.cancelledCount,
      color: "bg-rose-500",
      textColor: "text-rose-700",
      dotColor: "bg-rose-500",
    },
    {
      label: "Vắng mặt (No-show)",
      count: summary.noShowCount,
      color: "bg-orange-500",
      textColor: "text-orange-700",
      dotColor: "bg-orange-500",
    },
  ];

  const totalForBar = Math.max(summary.totalBookings, 1);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left: 7-Day Revenue & Bookings Column Chart */}
      <div className="lg:col-span-8 bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs flex flex-col justify-between">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
          <div>
            <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-indigo-600" />
              Biểu đồ Doanh thu 7 ngày
            </h2>
            <p className="text-xs text-slate-500 font-medium">
              So sánh Doanh thu thực tế (Hoàn thành) và Doanh thu dự kiến theo
              từng ngày
            </p>
          </div>

          <div className="flex items-center gap-4 text-[11px] font-bold">
            <span className="flex items-center gap-1.5 text-slate-700">
              <span className="w-2.5 h-2.5 rounded-sm bg-indigo-600 inline-block" />
              Thực thu
            </span>
            <span className="flex items-center gap-1.5 text-slate-500">
              <span className="w-2.5 h-2.5 rounded-sm bg-indigo-100 border border-indigo-200 inline-block" />
              Dự kiến
            </span>
          </div>
        </div>

        {/* Chart Area */}
        <div className="relative h-56 flex items-end justify-between gap-2 sm:gap-4 pt-6 border-b border-slate-200 pb-1">
          {dailyChart.map((point, idx) => {
            const actualHeightPct = Math.round((point.revenue / maxVal) * 100);
            const expectedHeightPct = Math.round(
              (point.expectedRevenue / maxVal) * 100
            );
            const isHovered = hoveredIdx === idx;

            return (
              <div
                key={point.date}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="flex-1 h-full flex flex-col items-center justify-end group relative cursor-pointer"
              >
                {/* Hover Tooltip */}
                {isHovered && (
                  <div className="absolute -top-2 left-1/2 -translate-x-1/2 -translate-y-full z-20 bg-slate-900 text-white rounded-xl px-3 py-2 text-[11px] shadow-xl whitespace-nowrap pointer-events-none">
                    <p className="font-bold text-indigo-300 mb-0.5">
                      {point.label} ({point.fullDateLabel})
                    </p>
                    <p>Thực thu: {formatVND(point.revenue)}</p>
                    <p className="text-slate-300">
                      Dự kiến: {formatVND(point.expectedRevenue)}
                    </p>
                    <p className="text-emerald-300 mt-0.5">
                      {point.completedCount}/{point.totalBookings} ca hoàn thành
                    </p>
                  </div>
                )}

                {/* Bar Wrapper */}
                <div className="w-full max-w-[44px] h-full flex items-end justify-center relative">
                  {/* Expected revenue ghost bar */}
                  <div
                    className="w-full rounded-t-xl bg-indigo-100/80 border border-indigo-200/70 transition-all duration-300 absolute bottom-0"
                    style={{
                      height: `${Math.max(
                        expectedHeightPct,
                        point.expectedRevenue > 0 ? 6 : 2
                      )}%`,
                    }}
                  />
                  {/* Actual revenue foreground bar */}
                  <div
                    className={`w-full rounded-t-xl transition-all duration-300 relative z-10 ${
                      isHovered
                        ? "bg-indigo-700 shadow-md shadow-indigo-600/30"
                        : "bg-indigo-600"
                    }`}
                    style={{
                      height: `${Math.max(
                        actualHeightPct,
                        point.revenue > 0 ? 6 : 0
                      )}%`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* X-Axis Labels */}
        <div className="flex items-center justify-between gap-2 sm:gap-4 pt-2.5">
          {dailyChart.map((point) => (
            <div key={point.date} className="flex-1 text-center">
              <span className="text-xs font-black text-slate-800 block">
                {point.label}
              </span>
              <span className="text-[10px] font-medium text-slate-400">
                {point.fullDateLabel}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Right: Status Breakdown Card */}
      <div className="lg:col-span-4 bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs flex flex-col justify-between">
        <div>
          <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
            <PieChart className="w-5 h-5 text-indigo-600" />
            Cơ cấu Trạng thái Lịch hẹn
          </h2>
          <p className="text-xs text-slate-500 font-medium mt-0.5 mb-5">
            Tổng cộng {summary.totalBookings} lịch hẹn trong kỳ báo cáo
          </p>

          {/* Stacked Bar */}
          <div className="w-full h-3.5 rounded-full bg-slate-100 overflow-hidden flex mb-5">
            {summary.totalBookings > 0 &&
              statusItems.map((item) => {
                if (item.count === 0) return null;
                const widthPct = (item.count / totalForBar) * 100;
                return (
                  <div
                    key={item.label}
                    className={`${item.color} h-full transition-all duration-300`}
                    style={{ width: `${widthPct}%` }}
                    title={`${item.label}: ${item.count}`}
                  />
                );
              })}
          </div>

          {/* Legend List */}
          <div className="space-y-2.5">
            {statusItems.map((item) => {
              const pct =
                summary.totalBookings > 0
                  ? Math.round((item.count / summary.totalBookings) * 1000) / 10
                  : 0;
              return (
                <div
                  key={item.label}
                  className="flex items-center justify-between text-xs py-1 border-b border-slate-100 last:border-none"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2.5 h-2.5 rounded-full ${item.dotColor}`}
                    />
                    <span className="font-semibold text-slate-700">
                      {item.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`font-black ${item.textColor}`}>
                      {item.count}
                    </span>
                    <span className="text-[11px] text-slate-400 w-11 text-right">
                      ({pct}%)
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
