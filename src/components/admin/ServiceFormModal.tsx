"use client";

import React, { useState, useEffect } from "react";
import { Service } from "@prisma/client";
import {
  X,
  Scissors,
  Clock,
  DollarSign,
  Loader2,
  AlertCircle,
  Save,
  Sparkles,
} from "lucide-react";
import { formatVND, formatDuration } from "@/lib/utils";

interface ServiceFormModalProps {
  isOpen: boolean;
  service: Service | null; // null = Create mode, non-null = Edit mode
  onClose: () => void;
  onSuccess: () => void;
}

export default function ServiceFormModal({
  isOpen,
  service,
  onClose,
  onSuccess,
}: ServiceFormModalProps) {
  const isEditMode = Boolean(service);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState<string>("150000");
  const [durationMins, setDurationMins] = useState<string>("45");
  const [bufferMins, setBufferMins] = useState<string>("15");
  const [isActive, setIsActive] = useState(true);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      if (service) {
        setName(service.name);
        setDescription(service.description || "");
        setPrice(String(service.price));
        setDurationMins(String(service.durationMins));
        setBufferMins(String(service.bufferMins));
        setIsActive(service.isActive);
      } else {
        setName("");
        setDescription("");
        setPrice("150000");
        setDurationMins("45");
        setBufferMins("15");
        setIsActive(true);
      }
      setError(null);
    }
  }, [isOpen, service]);

  if (!isOpen) return null;

  const parsedPrice = Number(price) || 0;
  const parsedDuration = parseInt(durationMins, 10) || 0;
  const parsedBuffer = parseInt(bufferMins, 10) || 0;
  const totalOccupiedMins = parsedDuration + parsedBuffer;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError("Tên dịch vụ phải có ít nhất 2 ký tự.");
      return;
    }
    if (parsedPrice < 0) {
      setError("Giá dịch vụ không được âm.");
      return;
    }
    if (parsedDuration < 5) {
      setError("Thời lượng dịch vụ tối thiểu là 5 phút.");
      return;
    }
    if (parsedBuffer < 0) {
      setError("Thời gian đệm không được âm.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const payload = {
        name: name.trim(),
        description: description.trim() || null,
        price: parsedPrice,
        durationMins: parsedDuration,
        bufferMins: parsedBuffer,
        isActive,
      };

      const url = isEditMode
        ? `/api/admin/services/${service!.id}`
        : "/api/admin/services";
      const method = isEditMode ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Không thể lưu dịch vụ.");
      }

      onSuccess();
      onClose();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Đã có lỗi xảy ra khi lưu dịch vụ."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 border border-slate-200 shadow-2xl animate-in fade-in zoom-in-95 duration-200 my-8">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-md shadow-indigo-600/25">
              <Scissors className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900 tracking-tight">
                {isEditMode ? "Chỉnh sửa Dịch vụ" : "Thêm Dịch vụ Mới"}
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                Thiết lập giá, thời lượng phục vụ và thời gian dọn dẹp (Buffer)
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

        {/* Error */}
        {error && (
          <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 flex items-start gap-2.5 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
            <p className="font-semibold">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Service Name */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Tên dịch vụ <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="VD: Cắt tóc tạo kiểu & Gội đầu thư giãn"
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Mô tả chi tiết
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Mô tả quy trình, sản phẩm sử dụng..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-200 resize-none"
            />
          </div>

          {/* Price, Duration, Buffer */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Giá tiền (VND) <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  required
                  className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
                <DollarSign className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Thời lượng (phút) <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="number"
                  min={5}
                  step={5}
                  value={durationMins}
                  onChange={(e) => setDurationMins(e.target.value)}
                  required
                  className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
                <Clock className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Buffer nghỉ (phút)
              </label>
              <div className="relative">
                <input
                  type="number"
                  min={0}
                  step={5}
                  value={bufferMins}
                  onChange={(e) => setBufferMins(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
                <Sparkles className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Active toggle */}
          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70">
            <div>
              <span className="text-xs font-bold text-slate-800 block">
                Hiển thị cho khách đặt lịch
              </span>
              <span className="text-[11px] text-slate-500">
                Tắt tùy chọn này sẽ ẩn dịch vụ khỏi trang đặt lịch công khai
              </span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-10 h-5 bg-slate-300 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-indigo-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600" />
            </label>
          </div>

          {/* Live Slot Occupancy Preview */}
          <div className="p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-100 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-semibold text-indigo-700 block">
                Tổng chiếm dụng lịch thợ (Slot Occupancy)
              </span>
              <span className="text-xs font-bold text-slate-800">
                {formatDuration(parsedDuration)} làm + {parsedBuffer}p dọn dẹp ={" "}
                <span className="text-indigo-700 font-black">
                  {formatDuration(totalOccupiedMins)}
                </span>
              </span>
            </div>
            <div className="text-right">
              <span className="text-[11px] font-semibold text-indigo-700 block">
                Đơn giá niêm yết
              </span>
              <span className="text-base font-black text-indigo-700">
                {formatVND(parsedPrice)}
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-bold transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-md shadow-indigo-600/25 flex items-center gap-1.5 disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Đang lưu...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  {isEditMode ? "Cập nhật dịch vụ" : "Tạo dịch vụ"}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
