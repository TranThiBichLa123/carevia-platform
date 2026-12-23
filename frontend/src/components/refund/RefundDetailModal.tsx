"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  RefreshCw,
  XCircle,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import PriceFormatter from "@/components/common/PriceFormatter";
import RefundEvidenceUploader from "./RefundEvidenceUploader";
import {
  formatEvidenceSummaryText,
  getRefundDetail,
  isVideoEvidence,
  RETURN_PROGRESS_CONFIG,
  updateRefundBankInfo,
  type Refund,
  type RefundEvidence,
  type RefundStatus,
  type ReturnProgressStep,
} from "@/lib/refundApi";

const REFUND_STATUS_LABEL: Record<RefundStatus, { label: string; color: string }> = {
  REQUESTED: { label: "Chờ xét duyệt", color: "bg-amber-100 text-amber-800 border-amber-200" },
  APPROVED: { label: "Đã duyệt — Chờ hoàn tiền", color: "bg-blue-100 text-blue-800 border-blue-200" },
  PROCESSING: { label: "Đang xử lý hoàn tiền", color: "bg-purple-100 text-purple-800 border-purple-200" },
  SUCCESS: { label: "Hoàn tiền thành công", color: "bg-emerald-100 text-emerald-800 border-emerald-200" },
  FAILED: { label: "Từ chối / Thất bại", color: "bg-red-100 text-red-800 border-red-200" },
  CANCELLED: { label: "Đã hủy yêu cầu", color: "bg-slate-100 text-slate-600 border-slate-200" },
};

const ORDER_STATUS_LABEL: Record<string, string> = {
  PENDING_PAYMENT: "Chờ thanh toán",
  PAID: "Đã thanh toán",
  PROCESSING: "Đang xử lý",
  SHIPPING: "Đang giao hàng",
  COMPLETED: "Đã hoàn thành",
  CANCELLED: "Đã hủy",
  FAILED: "Thất bại",
};

const RETURN_STEPS: { key: ReturnProgressStep; label: string }[] = [
  { key: "PENDING_REVIEW", label: "Chờ duyệt" },
  { key: "APPROVED_WAITING_RETURN", label: "Gửi trả hàng" },
  { key: "ITEM_RECEIVED", label: "Đã nhận hàng" },
  { key: "INSPECTING", label: "Kiểm tra" },
  { key: "READY_FOR_REFUND", label: "Chờ hoàn tiền" },
  { key: "COMPLETED", label: "Hoàn tất" },
];

const getStepIndex = (step?: ReturnProgressStep): number => {
  if (!step) return 0;
  if (step === "NEED_MORE_INFO") return 0;
  const idx = RETURN_STEPS.findIndex((s) => s.key === step);
  return idx >= 0 ? idx : 0;
};

interface RefundDetailModalProps {
  refundId: number | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdated?: () => void;
}

export default function RefundDetailModal({
  refundId,
  open,
  onOpenChange,
  onUpdated,
}: RefundDetailModalProps) {
  const [detail, setDetail] = useState<Refund | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [bankName, setBankName] = useState("");
  const [bankAccountNumber, setBankAccountNumber] = useState("");
  const [bankAccountHolder, setBankAccountHolder] = useState("");
  const [savingBank, setSavingBank] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!refundId) return;
    setLoading(true);
    setError("");
    const res = await getRefundDetail(refundId);
    if (res.success && res.refund) {
      setDetail(res.refund);
      setBankName(res.refund.bankName || "");
      setBankAccountNumber(res.refund.bankAccountNumber || "");
      setBankAccountHolder(res.refund.bankAccountHolder || "");
    } else {
      setError(res.message || "Không thể tải thông tin yêu cầu đổi trả / hoàn tiền.");
    }
    setLoading(false);
  }, [refundId]);

  const handleSaveBankInfo = async () => {
    if (!detail) return;
    if (!bankName.trim() || !bankAccountNumber.trim() || !bankAccountHolder.trim()) {
      toast.error("Vui lòng nhập đầy đủ Tên ngân hàng, Số tài khoản và Tên chủ tài khoản.");
      return;
    }
    setSavingBank(true);
    const res = await updateRefundBankInfo(detail.id, {
      bankName: bankName.trim(),
      bankAccountNumber: bankAccountNumber.trim(),
      bankAccountHolder: bankAccountHolder.trim(),
    });
    setSavingBank(false);
    if (res.success && res.refund) {
      setDetail(res.refund);
      toast.success("Đã cập nhật tài khoản ngân hàng nhận hoàn tiền.");
      onUpdated?.();
    } else {
      toast.error(res.message || "Không thể cập nhật thông tin ngân hàng.");
    }
  };

  useEffect(() => {
    if (open && refundId) {
      void loadDetail();
    }
  }, [open, refundId, loadDetail]);

  const handleEvidencesChange = (next: RefundEvidence[]) => {
    setDetail((prev) => (prev ? { ...prev, evidences: next } : prev));
  };

  const progressCfg = detail?.returnProgress
    ? RETURN_PROGRESS_CONFIG[detail.returnProgress]
    : null;
  const refundStatusCfg = detail
    ? REFUND_STATUS_LABEL[detail.status] || REFUND_STATUS_LABEL.REQUESTED
    : null;
  const canSupplementEvidence =
    detail?.status === "REQUESTED" || detail?.returnProgress === "NEED_MORE_INFO";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[88vh] overflow-y-auto font-vietnam">
        <DialogHeader>
          <div className="flex items-center justify-between pr-6 gap-2">
            <DialogTitle className="text-lg">
              Chi tiết đổi trả / hoàn tiền {detail ? `#RF-${detail.id}` : ""}
            </DialogTitle>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void loadDetail()}
              disabled={loading}
              className="h-8 text-xs"
            >
              <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loading ? "animate-spin" : ""}`} />
              Làm mới
            </Button>
          </div>
        </DialogHeader>

        {loading && !detail ? (
          <div className="flex items-center justify-center py-14 text-slate-500 gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-primary" />
            <span className="text-sm">Đang tải tiến trình đổi trả...</span>
          </div>
        ) : error ? (
          <div className="py-10 text-center space-y-3">
            <AlertCircle className="w-8 h-8 text-red-500 mx-auto" />
            <p className="text-sm text-red-600">{error}</p>
            <Button size="sm" variant="outline" onClick={() => void loadDetail()}>
              Thử lại
            </Button>
          </div>
        ) : detail ? (
          <div className="space-y-5">
            {/* Separated 3-layer status badges (UC07 special requirement) */}
           <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
  {/* Card 1: Đơn hàng */}
  <div className="min-w-0 p-3 rounded-xl border border-slate-200 bg-slate-50 flex flex-col">
    <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold line-clamp-1">
      Đơn hàng
    </p>
    <p
      className="text-[13px] font-bold text-slate-800 mt-2 truncate"
      title={detail.orderCode || detail.bookingCode || "-"}
    >
      {detail.orderCode || detail.bookingCode || "-"}
    </p>
    <p className="text-[11px] text-slate-500 mt-1.5">
      {detail.orderStatus
        ? ORDER_STATUS_LABEL[detail.orderStatus] || detail.orderStatus
        : "Lịch hẹn"}
    </p>
  </div>

  {/* Card 2: Tiến trình đổi trả */}
  <div className="min-w-0 p-3 rounded-xl border border-slate-200 bg-slate-50 flex flex-col">
    <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold line-clamp-1">
      Tiến trình đổi trả
    </p>
    <div className="mt-2">
      {progressCfg ? (
        <Badge
          className={`w-full justify-center whitespace-normal text-center h-auto py-1 px-2 leading-snug border text-[11px] ${progressCfg.color}`}
        >
          {progressCfg.label}
        </Badge>
      ) : (
        <p className="text-xs text-slate-500">—</p>
      )}
    </div>
  </div>

  {/* Card 3: Hoàn tiền */}
  <div className="min-w-0 p-3 rounded-xl border border-slate-200 bg-slate-50 flex flex-col">
    <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold line-clamp-1">
      Hoàn tiền
    </p>
    {refundStatusCfg && (
      <div className="mt-2">
        <Badge
          className={`w-full justify-center whitespace-normal text-center h-auto py-1 px-2 leading-snug border text-[11px] ${refundStatusCfg.color}`}
        >
          {refundStatusCfg.label}
        </Badge>
      </div>
    )}
    <p className="text-[11px] text-slate-600 mt-2 font-medium">
      {detail.status === "SUCCESS" ? (
        <>
          Đã hoàn:{" "}
          <span className="text-emerald-700 font-bold">
            <PriceFormatter amount={detail.refundedAmount ?? detail.amount} />
          </span>
        </>
      ) : (
        <>
          Dự kiến:{" "}
          <span className="text-primary font-bold">
            <PriceFormatter amount={detail.amount} />
          </span>
        </>
      )}
    </p>
  </div>
</div>


            {/* Visual Stepper for ORDER_RETURN */}
            {detail.refundType === "ORDER_RETURN" &&
              detail.returnProgress !== "REJECTED" &&
              detail.returnProgress !== "CANCELLED" && (
                <div className="p-4 rounded-xl border border-slate-200 bg-white">
                  <p className="text-xs font-semibold text-slate-500 uppercase mb-3">
                    Lộ trình xử lý trả hàng
                  </p>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {RETURN_STEPS.map((step, idx) => {
                      const activeIdx = getStepIndex(detail.returnProgress);
                      const completed = idx <= activeIdx;
                      return (
                        <div key={step.key} className="flex flex-col items-center text-center gap-1">
                          <div
                            className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border ${
                              completed
                                ? "bg-primary text-white border-primary"
                                : "bg-slate-100 text-slate-400 border-slate-200"
                            }`}
                          >
                            {completed ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                          </div>
                          <span
                            className={`text-[11px] leading-tight ${
                              completed ? "text-slate-800 font-medium" : "text-slate-400"
                            }`}
                          >
                            {step.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

            {/* Reviewer instruction / Need more info banner */}
            {detail.reviewInstruction && (
              <div
                className={`p-3.5 rounded-xl border text-sm flex gap-2.5 ${
                  detail.returnProgress === "NEED_MORE_INFO"
                    ? "bg-orange-50 border-orange-200 text-orange-900"
                    : "bg-sky-50 border-sky-200 text-sky-900"
                }`}
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-xs uppercase tracking-wide">
                    {detail.returnProgress === "NEED_MORE_INFO"
                      ? "Yêu cầu bổ sung minh chứng từ người xét duyệt"
                      : "Hướng dẫn xử lý"}
                  </p>
                  <p className="mt-0.5 text-sm">{detail.reviewInstruction}</p>
                </div>
              </div>
            )}

            {/* Rejection reason */}
            {detail.status === "FAILED" && detail.reasonDetail && (
              <div className="p-3.5 rounded-xl border bg-red-50 border-red-200 text-red-800 text-sm flex gap-2.5">
                <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-xs uppercase">Lý do từ chối / thất bại</p>
                  <p className="mt-0.5">{detail.reasonDetail}</p>
                </div>
              </div>
            )}

            {/* Transaction metadata */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
              {detail.itemSummary && (
                <p>
                  <span className="text-slate-400">Sản phẩm:</span>{" "}
                  <span className="font-medium text-slate-800">{detail.itemSummary}</span>
                </p>
              )}
              {detail.reasonDetail && detail.status !== "FAILED" && (
                <p>
                  <span className="text-slate-400">Lý do yêu cầu:</span> {detail.reasonDetail}
                </p>
              )}
              {detail.paymentMethod && (
                <p>
                  <span className="text-slate-400">Kênh thanh toán gốc:</span> {detail.paymentMethod}
                  {detail.paymentTransactionId ? ` · Mã GD: ${detail.paymentTransactionId}` : ""}
                </p>
              )}
              {detail.externalRefundId && (
                <p>
                  <span className="text-slate-400">Mã giao dịch hoàn tiền:</span>{" "}
                  <span className="font-mono font-semibold text-slate-800">
                    {detail.externalRefundId}
                  </span>
                </p>
              )}
              <p className="text-slate-500 pt-1 border-t border-slate-200/70">
                {detail.paymentMethod?.toUpperCase() === "PAYPAL"
                  ? "Đơn hàng thanh toán qua PayPal sẽ được hoàn tiền tự động về ví PayPal gốc sau khi Brand Staff duyệt/kiểm tra hàng trả đạt yêu cầu và Admin giải ngân."
                  : "Đơn hàng thanh toán qua ZaloPay sẽ được Admin hoàn tiền chuyển khoản thủ công về tài khoản ngân hàng bạn cung cấp bên dưới sau khi đủ điều kiện hoàn tiền."}
              </p>
            </div>

            {/* Bank Account Info for Manual Refund (ZaloPay / non-PayPal orders) */}
            {detail.paymentMethod?.toUpperCase() !== "PAYPAL" && (
              <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-700">
                    Tài khoản ngân hàng nhận hoàn tiền
                  </p>
                  {!detail.bankAccountNumber && (
                    <Badge className="bg-amber-50 text-amber-700 border border-amber-200 text-[11px]">
                      Chưa cung cấp
                    </Badge>
                  )}
                </div>
                {detail.status === "REQUESTED" ||
                detail.status === "APPROVED" ||
                detail.status === "FAILED" ? (
                  <div className="space-y-2">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <Input
                        placeholder="Tên ngân hàng"
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                        className="h-9 text-xs"
                      />
                      <Input
                        placeholder="Số tài khoản"
                        value={bankAccountNumber}
                        onChange={(e) => setBankAccountNumber(e.target.value)}
                        className="h-9 text-xs"
                      />
                      <Input
                        placeholder="Tên chủ tài khoản"
                        value={bankAccountHolder}
                        onChange={(e) => setBankAccountHolder(e.target.value)}
                        className="h-9 text-xs"
                      />
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={savingBank}
                      onClick={() => void handleSaveBankInfo()}
                      className="text-xs h-8"
                    >
                      {savingBank ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                          Đang lưu...
                        </>
                      ) : (
                        "Lưu thông tin ngân hàng"
                      )}
                    </Button>
                  </div>
                ) : detail.bankAccountNumber ? (
                  <div className="text-xs text-slate-700 space-y-0.5 bg-slate-50 rounded-lg p-3 border border-slate-200">
                    <p><span className="text-slate-400">Ngân hàng:</span> <strong>{detail.bankName}</strong></p>
                    <p><span className="text-slate-400">Số tài khoản:</span> <strong className="font-mono">{detail.bankAccountNumber}</strong></p>
                    <p><span className="text-slate-400">Chủ tài khoản:</span> <strong>{detail.bankAccountHolder}</strong></p>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">Khách hàng chưa cung cấp thông tin ngân hàng.</p>
                )}
              </div>
            )}

            {/* Evidences section (UC06 + UC07) */}
            <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
              {canSupplementEvidence ? (
                <RefundEvidenceUploader
                  evidences={detail.evidences || []}
                  onChange={handleEvidencesChange}
                  refundId={detail.id}
                  onSupplemented={() => {
                    void loadDetail();
                    onUpdated?.();
                  }}
                />
              ) : (
                <>
                  <p className="text-sm font-semibold text-slate-700">
                    Minh chứng đã đính kèm (
                    {detail.evidences && detail.evidences.length > 0
                      ? formatEvidenceSummaryText(detail.evidences)
                      : "0"}
                    )
                  </p>
                  {detail.evidences && detail.evidences.length > 0 ? (() => {
                    const imageEvs = detail.evidences.filter((ev) => !isVideoEvidence(ev));
                    const videoEvs = detail.evidences.filter((ev) => isVideoEvidence(ev));
                    return (
                      <div className="space-y-3">
                        {imageEvs.length > 0 && (
                          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                            {imageEvs.map((ev) => (
                              <a
                                key={ev.id}
                                href={ev.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="group relative aspect-square rounded-lg overflow-hidden border border-slate-200 bg-slate-50 block"
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={ev.url}
                                  alt={ev.fileName || "Ảnh minh chứng"}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                />
                                <span className="absolute bottom-1 right-1 bg-black/60 text-white p-1 rounded">
                                  <ExternalLink className="w-3 h-3" />
                                </span>
                              </a>
                            ))}
                          </div>
                        )}
                        {videoEvs.length > 0 && (
                          <div className="space-y-2">
                            {videoEvs.map((ev) => (
                              <div
                                key={ev.id}
                                className="rounded-lg overflow-hidden border border-slate-200 bg-black"
                              >
                                <video
                                  src={ev.url}
                                  controls
                                  playsInline
                                  preload="metadata"
                                  className="w-full max-h-64 object-contain bg-black"
                                />
                                <div className="flex items-center justify-between gap-2 px-3 py-1.5 bg-slate-50 border-t border-slate-200 text-xs text-slate-600">
                                  <span className="truncate font-medium">
                                    {ev.fileName || "Video minh chứng"}
                                  </span>
                                  <a
                                    href={ev.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-primary hover:underline shrink-0"
                                  >
                                    Mở tab mới <ExternalLink className="w-3 h-3" />
                                  </a>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })() : (
                    <p className="text-xs text-slate-400">Không có tệp minh chứng đính kèm.</p>
                  )}
                </>
              )}
            </div>

            {/* Chronological History Timeline (UC07) */}
            <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
              <p className="text-sm font-semibold text-slate-700">Lịch sử xử lý</p>
              {detail.histories && detail.histories.length > 0 ? (
                <div className="space-y-3 border-l-2 border-slate-200 pl-4 ml-1">
                  {detail.histories.map((h) => (
                    <div key={h.id} className="relative">
                      <span className="absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full bg-primary border-2 border-white" />
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-semibold text-slate-800">{h.action}</span>
                        {h.returnProgressStep && (
                          <Badge variant="outline" className="text-[10px] py-0">
                            {RETURN_PROGRESS_CONFIG[h.returnProgressStep as ReturnProgressStep]?.label ||
                              h.returnProgressStep}
                          </Badge>
                        )}
                        <span className="text-slate-400 flex items-center gap-1 ml-auto">
                          <Clock className="w-3 h-3" />
                          {new Date(h.createdAt).toLocaleString("vi-VN")}
                        </span>
                      </div>
                      {h.note && <p className="text-xs text-slate-600 mt-1">{h.note}</p>}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400">Chưa có bản ghi lịch sử xử lý.</p>
              )}
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
