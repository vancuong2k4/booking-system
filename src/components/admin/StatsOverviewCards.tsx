"use client";

import React from "react";
import { AdminDashboardStats, StatsPeriod } from "@/lib/stats-service";
import {
  DollarSign,
  CheckCircle2,
  XCircle,
  TrendingUp,
  CalendarClock,
  Receipt,
  Sparkles,
} from "lucide-react";
import { formatVND } from "@/lib/utils";

interface StatsOverviewCardsProps {
  stats: AdminDashboardStats | null;
  period: StatsPeriod;
  isLoading: boolean;
}

const PERIOD_LABELS: Record<StatsPeriod, string> = {
  today: "Hôm nay",
  week: "Tuần này",
  month: "Tháng này",
  all: "Toàn bộ thời gian",
};

export default function StatsOverviewCards({
  stats,
  period,
  isLoading,
}: StatsOverviewCardsProps) {
  if (isLoading || !stats) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[...Array(2)].map((_, i) => (
            <div
              key={i}
              className="h-24 rounded-3xl bg-white border border-slate-200/80 animate-pulse"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div
              key={i}
              className="h-32 rounded-3xl bg-white border border-slate-200/80 animate-pulse"
            />
          ))}
        </div>
      </div>
    );
  }

  const { quickComparison, summary } = stats;
  const activeUpcomingCount =
    summary.pendingCount + summary.confirmedCount + summary.checkedInCount;

  return (
    <div className="space-y-4">
      {/* Top Quick Ribbon: Today vs This Week */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-700 text-white rounded-3xl p-5 shadow-lg shadow-indigo-600/20 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-200 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              Doanh thu trong ngày (Hôm nay)
            </span>
            <p className="text-2xl sm:text-3xl font-black tracking-tight mt-1">
              {formatVND(quickComparison.todayRevenue)}
            </p>
            <p className="text-xs text-indigo-100 mt-1 font-medium">
              {quickComparison.todayCompleted} ca hoàn thành /{" "}
              {quickComparison.todayTotal} tổng lịch hôm nay
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
            <DollarSign className="w-6 h-6 text-white" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-emerald-600 to-teal-700 text-white rounded-3xl p-5 shadow-lg shadow-emerald-600/20 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-100 flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5" />
              Doanh thu trong tuần (T2 - CN)
            </span>
            <p className="text-2xl sm:text-3xl font-black tracking-tight mt-1">
              {formatVND(quickComparison.weekRevenue)}
            </p>
            <p className="text-xs text-emerald-100 mt-1 font-medium">
              {quickComparison.weekCompleted} ca hoàn thành /{" "}
              {quickComparison.weekTotal} tổng lịch tuần này
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
            <Receipt className="w-6 h-6 text-white" />
          </div>
        </div>
      </div>

      {/* Period Detailed Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Actual & Expected Revenue */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-500">
              Doanh thu ({PERIOD_LABELS[period]})
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900 tracking-tight">
            {formatVND(summary.actualRevenue)}
          </p>
          <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
            <span className="text-slate-400 font-medium">
              Dự kiến: {formatVND(summary.expectedRevenue)}
            </span>
            <span className="font-bold text-indigo-600">
              TB: {formatVND(summary.avgOrderValue)}
            </span>
          </div>
        </div>

        {/* Card 2: Completed Appointments */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-500">
              Số ca hoàn thành
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <p className="text-2xl font-black text-slate-900">
              {summary.completedCount}
            </p>
            <span className="text-xs font-bold text-slate-400">
              / {summary.totalBookings} lịch
            </span>
          </div>
          <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
            <span className="text-slate-400 font-medium">Tỷ lệ hoàn thành</span>
            <span className="font-black text-emerald-600">
              {summary.completionRate}%
            </span>
          </div>
        </div>

        {/* Card 3: Cancellation & No-Show Rate */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-500">
              Tỷ lệ Hủy / No-show
            </span>
            <div className="w-8 h-8 rounded-xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600">
              <XCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <p className="text-2xl font-black text-rose-600">
              {summary.cancellationAndNoShowRate}%
            </p>
            <span className="text-xs font-bold text-slate-400">
              ({summary.cancelledCount + summary.noShowCount} ca)
            </span>
          </div>
          <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
            <span className="text-rose-600 font-semibold">
              Hủy: {summary.cancelledCount} ({summary.cancelRate}%)
            </span>
            <span className="text-orange-600 font-semibold">
              Vắng: {summary.noShowCount} ({summary.noShowRate}%)
            </span>
          </div>
        </div>

        {/* Card 4: Active / Pipeline Bookings */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-500">
              Đang chờ & Phục vụ
            </span>
            <div className="w-8 h-8 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-600">
              <CalendarClock className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900">
            {activeUpcomingCount}
          </p>
          <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 font-medium">
            <span>Đã duyệt: {summary.confirmedCount}</span>
            <span className="text-sky-600 font-bold">
              Check-in: {summary.checkedInCount}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
