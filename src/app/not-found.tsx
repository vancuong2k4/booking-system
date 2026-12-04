import Link from "next/link";
import { Search, Home, CalendarX } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm max-w-md w-full p-8 text-center">
        <div className="w-16 h-16 rounded-3xl bg-indigo-50 border border-indigo-100 flex items-center justify-center mx-auto mb-5 text-indigo-600">
          <CalendarX className="w-8 h-8" />
        </div>
        <span className="text-xs font-black uppercase tracking-widest text-indigo-600">
          Lỗi 404
        </span>
        <h1 className="text-2xl font-black text-slate-900 mt-1 mb-2">
          Không tìm thấy trang
        </h1>
        <p className="text-sm text-slate-500 leading-relaxed mb-6">
          Đường dẫn bạn truy cập không tồn tại hoặc đã được thay đổi. Vui lòng
          quay lại trang đặt lịch hoặc tra cứu lịch hẹn của bạn.
        </p>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <Link
            href="/"
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-colors"
          >
            <Home className="w-4 h-4" />
            Đặt lịch ngay
          </Link>
          <Link
            href="/booking-success"
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold transition-colors"
          >
            <Search className="w-4 h-4" />
            Tra cứu lịch
          </Link>
        </div>
      </div>
    </div>
  );
}
