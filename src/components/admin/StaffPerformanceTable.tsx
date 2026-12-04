"use client";

import React from "react";
import { AdminDashboardStats } from "@/lib/stats-service";
import { Award, Scissors, Clock, Users } from "lucide-react";
import { formatVND, formatDuration } from "@/lib/utils";

interface StaffPerformanceTableProps {
  stats: AdminDashboardStats | null;
  isLoading: boolean;
}

export default function StaffPerformanceTable({
  stats,
  isLoading,
}: StaffPerformanceTableProps) {
  if (isLoading || !stats) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 h-72 rounded-3xl bg-white border border-slate-200/80 animate-pulse" />
        <div className="lg:col-span-4 h-72 rounded-3xl bg-white border border-slate-200/80 animate-pulse" />
      </div>
    );
  }

  const { staffPerformance, topServices } = stats;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Staff Performance Ranking Table */}
      <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
              <Award className="w-5 h-5 text-indigo-600" />
              Hiệu suất theo Nhân viên
            </h2>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Đo lường số ca hoàn thành, giờ phục vụ và đóng góp doanh thu của
              từng chuyên viên
            </p>
          </div>
          <span className="text-xs font-bold px-2.5 py-1 rounded-xl bg-slate-100 text-slate-600 flex items-center gap-1">
            <Users className="w-3.5 h-3.5" />
            {staffPerformance.length} nhân sự
          </span>
        </div>

        {staffPerformance.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-400">
            Chưa có dữ liệu hiệu suất nhân viên trong kỳ này.
          </div>
        ) : (
          <>
            {/* Mobile Staff Performance Cards (< md) */}
            <div className="md:hidden divide-y divide-slate-100">
              {staffPerformance.map((st, idx) => (
                <div key={st.staffId} className="p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-6 h-6 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-black flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 text-sm truncate">
                          {st.name}
                        </p>
                        <p className="text-[11px] text-slate-500">{st.role}</p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-black text-indigo-700 text-sm">
                        {formatVND(st.revenue)}
                      </p>
                      <p className="text-[10px] text-slate-400 font-semibold">
                        {st.revenueShare}% tổng thu
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-600">
                    <span>
                      Hoàn thành:{" "}
                      <strong className="text-slate-900">
                        {st.completedCount}/{st.totalBookings}
                      </strong>
                    </span>
                    <span>
                      Thời gian:{" "}
                      <strong className="text-slate-900">
                        {st.totalDurationMins > 0
                          ? formatDuration(st.totalDurationMins)
                          : "0 phút"}
                      </strong>
                    </span>
                    <span>
                      Hủy/Vắng:{" "}
                      <strong
                        className={
                          st.cancelledOrNoShowCount > 0
                            ? "text-rose-600"
                            : "text-slate-400"
                        }
                      >
                        {st.cancelledOrNoShowCount}
                      </strong>
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full"
                        style={{ width: `${st.completionRate}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-bold text-slate-700">
                      {st.completionRate}%
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Staff Performance Table (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/90 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-5">Chuyên viên</th>
                    <th className="py-3 px-3 text-center">Hoàn thành</th>
                    <th className="py-3 px-3 text-center">Giờ phục vụ</th>
                    <th className="py-3 px-4">Tỷ lệ hoàn thành</th>
                    <th className="py-3 px-3 text-center">Hủy / Vắng</th>
                    <th className="py-3 px-5 text-right">Doanh thu</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {staffPerformance.map((st, idx) => {
                    const rankBadge =
                      idx === 0 && st.revenue > 0
                        ? "bg-amber-100 text-amber-800 border-amber-200"
                        : idx === 1 && st.revenue > 0
                        ? "bg-slate-200 text-slate-700 border-slate-300"
                        : idx === 2 && st.revenue > 0
                        ? "bg-orange-100 text-orange-800 border-orange-200"
                        : "bg-slate-100 text-slate-500 border-slate-200";

                    return (
                      <tr
                        key={st.staffId}
                        className="hover:bg-slate-50/80 transition-colors"
                      >
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-3">
                            <span
                              className={`w-6 h-6 rounded-lg border text-[11px] font-black flex items-center justify-center shrink-0 ${rankBadge}`}
                            >
                              {idx + 1}
                            </span>
                            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-500 to-violet-600 text-white font-bold flex items-center justify-center shrink-0 overflow-hidden">
                              {st.avatar ? (
                                <img
                                  src={st.avatar}
                                  alt={st.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <span>{st.name.charAt(0)}</span>
                              )}
                            </div>
                            <div>
                              <p className="font-bold text-slate-900 text-sm">
                                {st.name}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {st.role}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-3 text-center whitespace-nowrap">
                          <span className="font-black text-slate-900">
                            {st.completedCount}
                          </span>
                          <span className="text-slate-400 font-medium">
                            {" "}
                            / {st.totalBookings}
                          </span>
                        </td>

                        <td className="py-3.5 px-3 text-center whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 text-slate-700 font-semibold">
                            <Clock className="w-3.5 h-3.5 text-slate-400" />
                            {st.totalDurationMins > 0
                              ? formatDuration(st.totalDurationMins)
                              : "0 phút"}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 min-w-[140px]">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                                style={{ width: `${st.completionRate}%` }}
                              />
                            </div>
                            <span className="font-bold text-slate-700 w-10 text-right">
                              {st.completionRate}%
                            </span>
                          </div>
                        </td>

                        <td className="py-3.5 px-3 text-center">
                          {st.cancelledOrNoShowCount > 0 ? (
                            <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-bold text-[11px]">
                              {st.cancelledOrNoShowCount}
                            </span>
                          ) : (
                            <span className="text-slate-300 font-bold">0</span>
                          )}
                        </td>

                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <p className="font-black text-indigo-700 text-sm">
                            {formatVND(st.revenue)}
                          </p>
                          <p className="text-[10px] text-slate-400 font-semibold">
                            {st.revenueShare}% tổng thu
                          </p>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Top Services Breakdown */}
      <div className="lg:col-span-4 bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100">
          <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
            <Scissors className="w-5 h-5 text-indigo-600" />
            Dịch vụ Phổ biến nhất
          </h2>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Xếp hạng theo số lượt khách đặt trong kỳ
          </p>
        </div>

        <div className="p-5 space-y-3">
          {topServices.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              Chưa có dữ liệu dịch vụ trong kỳ này.
            </div>
          ) : (
            topServices.map((svc, idx) => (
              <div
                key={svc.serviceId}
                className="p-3 rounded-2xl bg-slate-50/80 border border-slate-100 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-6 h-6 rounded-lg bg-indigo-100 text-indigo-700 font-black text-xs flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="font-bold text-xs text-slate-800 truncate">
                      {svc.name}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {svc.bookingCount} lượt đặt ({svc.completedCount} hoàn
                      thành)
                    </p>
                  </div>
                </div>
                <span className="font-black text-xs text-indigo-700 whitespace-nowrap">
                  {formatVND(svc.revenue)}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
