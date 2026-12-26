"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useUserStore } from "@/lib/store";
import {
  getUserOrders,
  deleteOrder,
  cancelOrder,
  confirmOrderReceived,
  getPaymentDeadlineInfo,
  getOrderDeadlineInfo,
  formatOrderDeadlineRemaining,
  PAID_SHIPPING_TIMEOUT_DAYS,
  SHIPPING_AUTO_COMPLETE_DAYS,
  type Order,
} from "@/lib/orderApi";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Package,
  Eye,
  Trash2,
  Clock,
  CheckCircle,
  XCircle,
  CreditCard,
  Loader2,
  ShoppingBag,
  ChevronRight,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import Link from "next/link";
import Image from "next/image";
import { toast } from "sonner";
import PriceFormatter from "@/components/common/PriceFormatter";
import {
  getMyRefunds,
  requestOrderReturn,
  cancelRefundRequest,
  isWithinReturnWindow,
  summarizeEvidences,
  formatEvidenceSummaryText,
  isVideoEvidence,
  RETURN_PROGRESS_CONFIG,
  type Refund,
  type RefundEvidence,
  type RefundStatus,
} from "@/lib/refundApi";
import RefundEvidenceUploader from "@/components/refund/RefundEvidenceUploader";
import RefundDetailModal from "@/components/refund/RefundDetailModal";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { CardContent } from "@/components/ui/card";
import {
  PackageOpen,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  ArrowLeftRight,
  Video,
} from "lucide-react";

const statusConfig: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  pending_payment: { label: "Chờ thanh toán", color: "bg-yellow-100 text-yellow-800 border-yellow-200", icon: <Clock size={14} /> },
  paid: { label: "Đã thanh toán", color: "bg-green-100 text-green-800 border-green-200", icon: <CheckCircle size={14} /> },
  processing: { label: "Đang vận chuyển", color: "bg-blue-100 text-blue-800 border-blue-200", icon: <Package size={14} /> },
  shipping: { label: "Đang giao hàng", color: "bg-blue-100 text-blue-800 border-blue-200", icon: <Package size={14} /> },
  delivered: { label: "Đã giao hàng", color: "bg-emerald-100 text-emerald-800 border-emerald-200", icon: <CheckCircle size={14} /> },
  completed: { label: "Hoàn thành", color: "bg-emerald-100 text-emerald-800 border-emerald-200", icon: <CheckCircle size={14} /> },
  cancelled: { label: "Đã hủy", color: "bg-red-100 text-red-800 border-red-200", icon: <XCircle size={14} /> },
  failed: { label: "Thất bại", color: "bg-red-100 text-red-800 border-red-200", icon: <XCircle size={14} /> },
};

const REFUND_STATUS_CONFIG: Record<RefundStatus, { label: string; color: string; icon: React.ReactNode }> = {
  REQUESTED: { label: "Chờ duyệt", color: "bg-amber-100 text-amber-700 border-amber-200", icon: <Clock size={14} /> },
  APPROVED: { label: "Đã duyệt (chờ hoàn tiền)", color: "bg-blue-100 text-blue-700 border-blue-200", icon: <CheckCircle2 size={14} /> },
  PROCESSING: { label: "Đang xử lý hoàn tiền", color: "bg-purple-100 text-purple-700 border-purple-200", icon: <RefreshCw size={14} /> },
  SUCCESS: { label: "Hoàn tiền thành công", color: "bg-emerald-100 text-emerald-700 border-emerald-200", icon: <CheckCircle2 size={14} /> },
  FAILED: { label: "Từ chối / Thất bại", color: "bg-red-100 text-red-700 border-red-200", icon: <XCircle size={14} /> },
  CANCELLED: { label: "Đã hủy yêu cầu", color: "bg-slate-100 text-slate-600 border-slate-200", icon: <XCircle size={14} /> },
};

const REFUND_TYPE_LABEL: Record<string, string> = {
  ORDER_CANCEL: "Hủy đơn hàng",
  BOOKING_CANCEL: "Hủy lịch đặt",
  ORDER_RETURN: "Trả hàng",
};

const RETURN_REASONS = [
  "Sản phẩm bị hỏng/lỗi khi nhận",
  "Sản phẩm không đúng mô tả",
  "Nhận sai sản phẩm",
  "Không hài lòng với chất lượng",
  "Lý do khác",
];

const CANCEL_REASONS = [
  "Tôi muốn thay đổi phương thức thanh toán",
  "Tôi đặt nhầm sản phẩm / số lượng",
  "Tôi tìm thấy giá rẻ hơn ở nơi khác",
  "Tôi không còn nhu cầu mua nữa",
  "Tôi muốn thay đổi địa chỉ giao hàng",
  "Thời gian xử lý quá lâu",
  "Lý do khác",
];

const OrdersTab = () => {
  const { auth_token } = useUserStore();
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Refund / Returns state
  const [refunds, setRefunds] = useState<Refund[]>([]);
  const [completedOrders, setCompletedOrders] = useState<Order[]>([]);
  const [refundsLoading, setRefundsLoading] = useState(false);
  const [refundSubTab, setRefundSubTab] = useState<"list" | "request">("list");
  const [returnDialogOpen, setReturnDialogOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [returnReason, setReturnReason] = useState("");
  const [returnCustomReason, setReturnCustomReason] = useState("");
  const [draftEvidences, setDraftEvidences] = useState<RefundEvidence[]>([]);
  const [returnBankName, setReturnBankName] = useState("");
  const [returnBankAccountNumber, setReturnBankAccountNumber] = useState("");
  const [returnBankAccountHolder, setReturnBankAccountHolder] = useState("");
  const [detailRefundId, setDetailRefundId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [cancellingRefundId, setCancellingRefundId] = useState<number | null>(null);
  const [submitError, setSubmitError] = useState("");

  // Cancel order state
  const [cancelOrderTarget, setCancelOrderTarget] = useState<Order | null>(null);
  const [cancelReason, setCancelReason] = useState(CANCEL_REASONS[0]);
  const [cancelCustomReason, setCancelCustomReason] = useState("");
  const [cancelEvidences, setCancelEvidences] = useState<RefundEvidence[]>([]);
  const [cancelBankName, setCancelBankName] = useState("");
  const [cancelBankAccountNumber, setCancelBankAccountNumber] = useState("");
  const [cancelBankAccountHolder, setCancelBankAccountHolder] = useState("");
  const [cancellingOrder, setCancellingOrder] = useState(false);

  // Confirm received state
  const [confirmReceiveTarget, setConfirmReceiveTarget] = useState<Order | null>(null);
  const [confirmingReceive, setConfirmingReceive] = useState(false);

  const fetchOrders = useCallback(async () => {
    if (!auth_token) return;
    try {
      setLoading(true);
      const data = await getUserOrders(auth_token);
      setOrders(data);
    } catch {
      toast.error("Failed to load orders");
    } finally {
      setLoading(false);
    }
  }, [auth_token]);

  // 1. Tối ưu lại fetchRefunds: KHÔNG gọi lại API getUserOrders nữa, 
  // vì danh sách orders đã được fetchOrders lấy về và lưu ở state `orders` rồi.
  const fetchRefunds = useCallback(async () => {
    if (!auth_token) return;
    try {
      setRefundsLoading(true);
      const refundRes = await getMyRefunds();
      if (refundRes.success) {
        setRefunds(refundRes.refunds);
      }
    } catch (error) {
      console.error("Failed to load refunds", error);
    } finally {
      setRefundsLoading(false);
    }
  }, [auth_token]);

  // 2. Tự động đồng bộ các đơn hàng hoàn thành đủ điều kiện trả hàng (trong vòng 7 ngày)
  useEffect(() => {
    if (Array.isArray(orders)) {
      const completed = orders.filter(
        (o) =>
          (o.status?.toUpperCase() === "COMPLETED" || o.status?.toUpperCase() === "DELIVERED") &&
          isWithinReturnWindow(o)
      );
      setCompletedOrders(completed);
    }
  }, [orders]); // Chỉ chạy lại khi biến orders thay đổi

  // 3. Khởi tạo dữ liệu ban đầu khi có Token
  useEffect(() => {
    if (auth_token) {
      fetchOrders();
      fetchRefunds();
    }
  }, [auth_token, fetchOrders, fetchRefunds]);

  const handleCancelRefund = async (refundId: number) => {
    setCancellingRefundId(refundId);
    const res = await cancelRefundRequest(refundId);
    setCancellingRefundId(null);
    if (res.success) {
      toast.success("Đã hủy yêu cầu hoàn tiền.");
      await fetchRefunds();
    } else {
      toast.error(res.message || "Không thể hủy yêu cầu hoàn tiền.");
    }
  };







  const openReturnDialog = (order: Order) => {
    setSelectedOrder(order);
    setReturnReason("");
    setReturnCustomReason("");
    setDraftEvidences([]);
    setReturnBankName("");
    setReturnBankAccountNumber("");
    setReturnBankAccountHolder("");
    setSubmitError("");
    setReturnDialogOpen(true);
  };

  const isSelectedOrderPayPal = selectedOrder?.paymentMethod?.toUpperCase() === "PAYPAL";
  const isReturnBankComplete =
    isSelectedOrderPayPal ||
    (!!returnBankName.trim() && !!returnBankAccountNumber.trim() && !!returnBankAccountHolder.trim());

  const handleSubmitReturn = async () => {
    if (!selectedOrder) return;
    const finalReason = returnReason === "Lý do khác" ? returnCustomReason.trim() : returnReason;
    if (!finalReason) { setSubmitError("Vui lòng chọn hoặc nhập lý do trả hàng."); return; }
    const evidenceSummary = summarizeEvidences(draftEvidences);
    if (!evidenceSummary.meetsReturnRequirement) {
      setSubmitError("Vui lòng tải lên tối thiểu 3 hình ảnh và 1 video về sản phẩm trước khi gửi yêu cầu.");
      return;
    }
    if (!isReturnBankComplete) {
      setSubmitError("Vui lòng nhập đầy đủ Tên ngân hàng, Số tài khoản và Tên chủ tài khoản để nhận hoàn tiền.");
      return;
    }
    setSubmitting(true);
    setSubmitError("");
    const evidenceIds = draftEvidences.map((ev) => ev.id);
    const res = await requestOrderReturn(
      selectedOrder.id,
      finalReason,
      evidenceIds,
      undefined,
      isSelectedOrderPayPal
        ? undefined
        : {
            bankName: returnBankName.trim(),
            bankAccountNumber: returnBankAccountNumber.trim(),
            bankAccountHolder: returnBankAccountHolder.trim(),
          }
    );
    setSubmitting(false);
    if (res.success) {
      setReturnDialogOpen(false);
      setDraftEvidences([]);
      toast.success("Đã gửi yêu cầu trả hàng!");
      await Promise.all([fetchOrders(), fetchRefunds()]);
      setFilter("return");
      setRefundSubTab("list");
    } else {
      setSubmitError(res.message || "Gửi yêu cầu thất bại. Vui lòng thử lại.");
    }
  };

  const handleDelete = async () => {
    if (!deletingId || !auth_token) return;
    try {
      await deleteOrder(deletingId, auth_token);
      setOrders((prev) => prev.filter((o) => (o._id || o.id) !== deletingId));
      toast.success("Order deleted");
    } catch {
      toast.error("Failed to delete order");
    }
    setDeletingId(null);
  };

  const openCancelDialog = (order: Order) => {
    setCancelOrderTarget(order);
    setCancelReason(CANCEL_REASONS[0]);
    setCancelCustomReason("");
    setCancelEvidences([]);
    setCancelBankName("");
    setCancelBankAccountNumber("");
    setCancelBankAccountHolder("");
  };

  const cancelNeedsBankInfo =
    cancelOrderTarget?.status === "PAID" &&
    cancelOrderTarget?.paymentMethod?.toUpperCase() !== "PAYPAL";
  const isCancelBankComplete =
    !cancelNeedsBankInfo ||
    (!!cancelBankName.trim() && !!cancelBankAccountNumber.trim() && !!cancelBankAccountHolder.trim());

  const handleConfirmCancelOrder = async () => {
    if (!cancelOrderTarget || !auth_token) return;
    if (!isCancelBankComplete) {
      toast.error("Vui lòng nhập đầy đủ thông tin tài khoản ngân hàng để nhận hoàn tiền.");
      return;
    }
    const finalReason =
      cancelReason === "Lý do khác" ? cancelCustomReason.trim() || "Lý do khác" : cancelReason;
    setCancellingOrder(true);
    try {
      const evidenceIds =
        cancelOrderTarget.status === "PAID" && cancelEvidences.length > 0
          ? cancelEvidences.map((ev) => ev.id)
          : undefined;
      const res = await cancelOrder(
        String(cancelOrderTarget.id),
        finalReason,
        auth_token,
        cancelNeedsBankInfo
          ? {
              bankName: cancelBankName.trim(),
              bankAccountNumber: cancelBankAccountNumber.trim(),
              bankAccountHolder: cancelBankAccountHolder.trim(),
            }
          : undefined,
        evidenceIds
      );
      if (res.success) {
        const wasPaid = cancelOrderTarget.status === "PAID";
        toast.success(
          wasPaid
            ? "Đã hủy đơn hàng và tạo yêu cầu hoàn tiền tự động!"
            : "Đã hủy đơn hàng thành công."
        );
        setCancelOrderTarget(null);
        setCancelEvidences([]);
        await Promise.all([fetchOrders(), fetchRefunds()]);
      } else {
        toast.error(res.message || "Không thể hủy đơn hàng.");
      }
    } finally {
      setCancellingOrder(false);
    }
  };

  const handleConfirmReceived = async () => {
    if (!confirmReceiveTarget || !auth_token) return;
    setConfirmingReceive(true);
    try {
      const res = await confirmOrderReceived(String(confirmReceiveTarget.id), auth_token);
      if (res.success) {
        toast.success("Cảm ơn bạn đã xác nhận! Đơn hàng đã hoàn thành.");
        setConfirmReceiveTarget(null);
        await fetchOrders();
      } else {
        toast.error(res.message || "Không thể xác nhận đã nhận hàng.");
      }
    } finally {
      setConfirmingReceive(false);
    }
  };

  const filteredOrders = orders.filter((o) => filter === "all" || o.status?.toLowerCase() === filter);

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="animate-spin text-primary" size={24} />
        <span className="ml-2 text-gray-500">Loading orders...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 font-vietnam">
      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: "all", label: "Tất cả" },
          { key: "pending_payment", label: "Chờ thanh toán" },
          { key: "paid", label: "Đã thanh toán" },
          { key: "processing", label: "Đang vận chuyển" },
          { key: "completed", label: "Hoàn thành" },
          { key: "cancelled", label: "Đã hủy" },
          { key: "return", label: "Trả hàng / Hoàn tiền" },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => {
              setFilter(tab.key);
              if (tab.key === "return") {
                void fetchRefunds();
              }
            }}
            className={`px-4 py-2 rounded-full text-xs font-medium transition-all ${
              filter === tab.key
                ? "bg-primary text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            {tab.label}
            {tab.key === "return" && refunds.length > 0 && (
              <span className="ml-1">({refunds.length})</span>
            )}
            {tab.key !== "all" && tab.key !== "return" && (
              <span className="ml-1">
                ({orders.filter((o) => o.status?.toLowerCase() === tab.key).length})
              </span>
            )}
          </button>
        ))}
      </div>

      {filter === "return" ? (
        <div className="space-y-4">
          {/* Sub-tabs */}
          <div className="flex gap-2 border-b border-slate-200">
            <button
              onClick={() => setRefundSubTab("list")}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${refundSubTab === "list" ? "border-primary text-primary" : "border-transparent text-slate-500 hover:text-slate-700"}`}
            >
              Lịch sử hoàn tiền {refunds.length > 0 && `(${refunds.length})`}
            </button>
            <button
              onClick={() => setRefundSubTab("request")}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${refundSubTab === "request" ? "border-primary text-primary" : "border-transparent text-slate-500 hover:text-slate-700"}`}
            >
              Yêu cầu trả hàng
            </button>
          </div>

          {refundsLoading ? (
            <div className="flex justify-center py-12"><Loader2 className="w-7 h-7 animate-spin text-primary" /></div>
          ) : refundSubTab === "list" ? (
            /* Refund list */
            <div className="space-y-3">
              {refunds.length === 0 ? (
                <div className="text-center py-16 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
                  <ArrowLeftRight className="mx-auto w-12 h-12 text-gray-300 mb-4" />
                  <p className="text-gray-500 font-medium">Chưa có yêu cầu hoàn tiền nào</p>
                  <p className="text-gray-400 text-sm mt-1">Khi bạn hủy đơn đã thanh toán hoặc trả hàng, chúng sẽ xuất hiện ở đây.</p>
                </div>
              ) : (
                refunds.map((refund) => {
                  const cfg = REFUND_STATUS_CONFIG[refund.status] || REFUND_STATUS_CONFIG.REQUESTED;
                  const canSupplement =
                    refund.status === "REQUESTED" || refund.returnProgress === "NEED_MORE_INFO";
                  const missingBankInfo =
                    refund.paymentMethod?.toUpperCase() !== "PAYPAL" &&
                    !refund.bankAccountNumber &&
                    (refund.status === "REQUESTED" ||
                      refund.status === "APPROVED" ||
                      refund.status === "FAILED");
                  const evidenceList = refund.evidences || [];
                  const imageEvs = evidenceList.filter((ev) => !isVideoEvidence(ev));
                  const videoEvs = evidenceList.filter((ev) => isVideoEvidence(ev));
                  return (
                    <Card key={refund.id} className="overflow-hidden border border-gray-200 hover:shadow-md transition-all rounded-xl">
                      <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center gap-4">
                        <div className="shrink-0 p-2 bg-slate-100 rounded-lg self-start sm:self-center">
                          <ArrowLeftRight className="w-5 h-5 text-slate-500" />
                        </div>
                        <div className="flex-1 min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-medium text-slate-500">{REFUND_TYPE_LABEL[refund.refundType] || refund.refundType}</span>
                            <Badge className={`text-xs border ${cfg.color} flex items-center gap-1`}>{cfg.icon} {cfg.label}</Badge>
                            {refund.returnProgress && RETURN_PROGRESS_CONFIG[refund.returnProgress] && (
                              <Badge className={`text-xs border ${RETURN_PROGRESS_CONFIG[refund.returnProgress].color}`}>
                                {RETURN_PROGRESS_CONFIG[refund.returnProgress].label}
                              </Badge>
                            )}
                            {missingBankInfo && (
                              <Badge className="text-[11px] bg-amber-50 text-amber-700 border border-amber-200">
                                Chưa cung cấp TK ngân hàng
                              </Badge>
                            )}
                          </div>
                          <p className="font-semibold text-gray-800 text-sm">
                            {refund.orderCode || refund.bookingCode}
                            {refund.itemSummary && <span className="font-normal text-slate-500"> · {refund.itemSummary}</span>}
                          </p>
                          <p className="text-xs text-slate-600">
                            Số tiền hoàn: <span className="font-semibold text-primary"><PriceFormatter amount={refund.amount || 0} /></span>
                          </p>
                          {refund.reasonDetail && (
                            <p className={`text-xs ${refund.status === "FAILED" ? "text-red-600 font-medium" : "text-slate-500"}`}>
                              {refund.status === "FAILED" ? "Lý do từ chối: " : "Lý do: "}
                              {refund.reasonDetail}
                            </p>
                          )}
                          {refund.reviewInstruction && (
                            <div
                              className={`p-2.5 rounded-lg border text-xs flex gap-2 ${
                                refund.returnProgress === "NEED_MORE_INFO"
                                  ? "bg-orange-50 border-orange-200 text-orange-900"
                                  : "bg-sky-50 border-sky-200 text-sky-900"
                              }`}
                            >
                              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                              <div>
                                <p className="font-semibold text-[10px] uppercase tracking-wide">
                                  {refund.returnProgress === "NEED_MORE_INFO"
                                    ? "Yêu cầu bổ sung minh chứng từ người xét duyệt"
                                    : "Hướng dẫn xử lý"}
                                </p>
                                <p className="mt-0.5">{refund.reviewInstruction}</p>
                              </div>
                            </div>
                          )}
                          {evidenceList.length > 0 ? (
                            <button
                              type="button"
                              onClick={() => setDetailRefundId(refund.id)}
                              className="flex flex-wrap items-center gap-2 pt-0.5 text-left group"
                            >
                              <div className="flex items-center gap-1.5">
                                {imageEvs.slice(0, 4).map((ev) => (
                                  <span
                                    key={ev.id}
                                    className="w-9 h-9 rounded-md overflow-hidden border border-slate-200 bg-slate-50 block shrink-0 group-hover:border-primary/50 transition-colors"
                                  >
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                      src={ev.url}
                                      alt={ev.fileName || "Ảnh minh chứng"}
                                      className="w-full h-full object-cover"
                                    />
                                  </span>
                                ))}
                                {imageEvs.length > 4 && (
                                  <span className="w-9 h-9 rounded-md border border-slate-200 bg-slate-100 text-[10px] font-semibold text-slate-600 flex items-center justify-center shrink-0">
                                    +{imageEvs.length - 4}
                                  </span>
                                )}
                                {videoEvs.length > 0 && (
                                  <span className="inline-flex items-center gap-1 h-9 px-2 rounded-md border border-slate-200 bg-slate-900 text-white text-[10px] font-medium shrink-0">
                                    <Video className="w-3 h-3" />
                                    {videoEvs.length} video
                                  </span>
                                )}
                              </div>
                              <span className="text-[11px] text-slate-500 group-hover:text-primary transition-colors">
                                Minh chứng: {formatEvidenceSummaryText(evidenceList)}
                              </span>
                            </button>
                          ) : canSupplement ? (
                            <p className="text-[11px] text-amber-700">
                              Chưa có tệp minh chứng đính kèm — bấm &ldquo;{refund.returnProgress === "NEED_MORE_INFO" ? "Bổ sung minh chứng" : "Chi tiết & Bổ sung minh chứng"}&rdquo; để tải ảnh/video.
                            </p>
                          ) : null}
                          <p className="text-xs text-slate-400">
                            Gửi lúc: {new Date(refund.requestedAt).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" })}
                            {refund.processedAt && (
                              <> · Xử lý: {new Date(refund.processedAt).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" })}</>
                            )}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setDetailRefundId(refund.id)}
                            className={`rounded-lg text-xs ${
                              refund.returnProgress === "NEED_MORE_INFO"
                                ? "text-orange-700 border-orange-300 bg-orange-50 hover:bg-orange-100"
                                : "text-primary border-primary/30 hover:bg-primary/5"
                            }`}
                          >
                            <Eye size={13} className="mr-1" />
                            {refund.returnProgress === "NEED_MORE_INFO"
                              ? "Bổ sung minh chứng"
                              : refund.status === "REQUESTED"
                              ? "Chi tiết & Bổ sung minh chứng"
                              : "Theo dõi tiến trình"}
                          </Button>
                          {refund.status === "REQUESTED" && refund.refundType === "ORDER_RETURN" && (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={cancellingRefundId === refund.id}
                              onClick={() => void handleCancelRefund(refund.id)}
                              className="text-red-600 border-red-200 hover:bg-red-50 rounded-lg text-xs"
                            >
                              {cancellingRefundId === refund.id ? "Đang hủy..." : "Hủy yêu cầu"}
                            </Button>
                          )}
                          {refund.orderId && (
                            <Link href={`/client/user/orders/${refund.orderId}`}>
                              <Button size="sm" variant="ghost" className="text-primary rounded-lg text-xs">
                                <Eye size={13} className="mr-1" /> Xem đơn <ChevronRight size={13} />
                              </Button>
                            </Link>
                          )}
                          {refund.bookingId && (
                            <Link href={`/client/my-bookings/${refund.bookingId}`}>
                              <Button size="sm" variant="ghost" className="text-primary rounded-lg text-xs">
                                <Eye size={13} className="mr-1" /> Xem lịch <ChevronRight size={13} />
                              </Button>
                            </Link>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })
              )}
            </div>
          ) : (
            /* Return request */
            <div className="space-y-4">
              <Card className="border-blue-100 bg-blue-50">
                <CardContent className="p-4 flex gap-3">
                  <AlertCircle className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
                  <div className="text-sm text-blue-700">
                    <p className="font-medium mb-1">Điều kiện trả hàng</p>
                    <ul className="list-disc list-inside space-y-0.5 text-blue-600 text-xs">
                      <li>Chỉ áp dụng cho đơn hàng đã hoàn thành trong vòng 7 ngày kể từ ngày nhận hàng</li>
                      <li>Sản phẩm còn nguyên vẹn, đầy đủ phụ kiện</li>
                      <li>Bắt buộc cung cấp tối thiểu <strong>3 hình ảnh</strong> và <strong>1 video</strong> về sản phẩm (tối đa 5 ảnh & 1 video ≤ 50MB)</li>
                      <li>Sau khi Brand Staff duyệt & kiểm tra hàng trả đạt yêu cầu, đơn PayPal được hoàn tự động về ví PayPal gốc, đơn ZaloPay được Admin chuyển khoản hoàn tiền về tài khoản ngân hàng bạn cung cấp</li>
                    </ul>
                  </div>
                </CardContent>
              </Card>
              {completedOrders.length === 0 ? (
                <div className="text-center py-16 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
                  <PackageOpen className="mx-auto w-12 h-12 text-gray-300 mb-4" />
                  <p className="text-gray-500 font-medium">Không có đơn hàng đủ điều kiện trả hàng</p>
                  <p className="text-gray-400 text-sm mt-1">Chỉ đơn hàng đã hoàn thành trong vòng 7 ngày mới có thể yêu cầu trả hàng.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {completedOrders.map((order) => {
                    const activeOrderReturn = refunds.find(
                      (r) => r.orderId === order.id && r.refundType === "ORDER_RETURN" && r.status !== "FAILED" && r.status !== "CANCELLED"
                    );
                    return (
                      <Card key={order.id} className="border-gray-200 rounded-xl">
                        <CardContent className="p-4 flex flex-wrap items-center justify-between gap-4">
                          <div>
                            <p className="font-semibold text-gray-800">{order.orderCode}</p>
                            <p className="text-sm text-gray-500">
                              {order.items?.length || 0} sản phẩm · <PriceFormatter amount={order.totalAmount || 0} />
                            </p>
                          </div>
                          {activeOrderReturn ? (
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge className="bg-amber-100 text-amber-700 border-amber-200 border">Đã gửi yêu cầu</Badge>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setDetailRefundId(activeOrderReturn.id)}
                                className="shrink-0 text-xs text-primary border-primary/30 hover:bg-primary/5"
                              >
                                <Eye size={13} className="mr-1" />
                                {activeOrderReturn.returnProgress === "NEED_MORE_INFO"
                                  ? "Bổ sung minh chứng"
                                  : "Chi tiết / Minh chứng"}
                              </Button>
                            </div>
                          ) : (
                            <Button size="sm" variant="outline" onClick={() => openReturnDialog(order)} className="shrink-0">
                              Yêu cầu trả hàng
                            </Button>
                          )}
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <>

          {/* Orders List */}
          {filteredOrders.length === 0 ? (
            <div className="text-center py-16 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
              <ShoppingBag className="mx-auto w-12 h-12 text-gray-300 mb-4" />
              <p className="text-gray-500 font-medium">
                {filter === "all" ? "Bạn chưa có đơn hàng nào." : "Không có đơn hàng nào trong trạng thái này."}
              </p>
              <Link href="/client/devices">
                <Button className="mt-4 bg-primary hover:bg-primary-dark text-white">
                  Mua sắm ngay
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredOrders.map((order) => {
                const orderId = order._id || order.id;
                const normalizedStatus = order.status?.toLowerCase().replace("_payment", "_payment") || "pending_payment";
                const status = statusConfig[normalizedStatus] || statusConfig.pending_payment;
                const deadline = order.status === "PENDING_PAYMENT" ? getPaymentDeadlineInfo(order.createdAt) : null;
                const shippingDeadline = order.status === "PAID"
                  ? getOrderDeadlineInfo(order.shippingDeadlineAt, order.paidAt || order.updatedAt || order.createdAt, PAID_SHIPPING_TIMEOUT_DAYS)
                  : null;
                const autoCompleteDeadline = order.status === "PROCESSING"
                  ? getOrderDeadlineInfo(order.autoCompleteAt, order.shippedAt || order.updatedAt || order.createdAt, SHIPPING_AUTO_COMPLETE_DAYS)
                  : null;
                const activeReturn = refunds.find(
                  (r) =>
                    r.orderId === order.id &&
                    r.refundType === "ORDER_RETURN" &&
                    r.status !== "FAILED" &&
                    r.status !== "CANCELLED"
                );
                const cancelRefund =
                  order.status?.toUpperCase() === "CANCELLED"
                    ? refunds.find((r) => r.orderId === order.id && r.refundType === "ORDER_CANCEL")
                    : undefined;
                const canRequestReturn =
                  (order.status?.toUpperCase() === "COMPLETED" ||
                    order.status?.toUpperCase() === "DELIVERED") &&
                  isWithinReturnWindow(order);
                const refundCfg = order.refundStatus ? REFUND_STATUS_CONFIG[order.refundStatus] : null;
                return (
                  <Card key={orderId} className="overflow-hidden border border-gray-200 hover:border-gray-300 hover:shadow-md transition-all duration-200 rounded-xl">
                    {/* Order Header */}
                    <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 bg-gray-50 border-b border-gray-100">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="text-xs font-mono font-semibold text-gray-600">{order.orderCode}</span>
                        <span className="w-1 h-1 rounded-full bg-gray-300" />
                        <span className="text-[11px] text-gray-400">{formatDate(order.createdAt)}</span>
                        {order.status === "COMPLETED" && order.completedAt && (
                          <>
                            <span className="w-1 h-1 rounded-full bg-gray-300" />
                            <span className="text-[11px] text-emerald-600">
                              Hoàn thành: {formatDate(order.completedAt)}
                            </span>
                          </>
                        )}
                        {deadline && (
                          <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${deadline.expired ? "bg-red-50 text-red-600" : "bg-amber-50 text-amber-700"}`}>
                            {deadline.expired
                              ? "Đã quá hạn thanh toán 24h"
                              : `⏳ Còn ${deadline.hoursLeft}h ${deadline.minutesLeft}p để thanh toán`}
                          </span>
                        )}
                        {shippingDeadline && (
                          <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${shippingDeadline.expired ? "bg-red-50 text-red-600 border border-red-200" : shippingDeadline.daysLeft <= 1 ? "bg-amber-50 text-amber-700 border border-amber-200" : "bg-blue-50 text-blue-700 border border-blue-200"}`}>
                            {shippingDeadline.expired
                              ? "Đã quá hạn giao 7 ngày — đang chờ tự hủy & hoàn tiền"
                              : `⏳ Shop cần giao trong ${formatOrderDeadlineRemaining(shippingDeadline)} (quá 7 ngày tự hủy & hoàn tiền)`}
                          </span>
                        )}
                        {autoCompleteDeadline && (
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                            {autoCompleteDeadline.expired
                              ? "🚚 Đang cập nhật tự động hoàn thành"
                              : `🚚 Tự động hoàn thành sau ${formatOrderDeadlineRemaining(autoCompleteDeadline)}`}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {order.status === "CANCELLED" && refundCfg && (
                          <Badge className={`${refundCfg.color} border flex items-center gap-1 text-[11px] font-semibold rounded-full px-2.5`}>
                            {refundCfg.icon} {refundCfg.label}
                          </Badge>
                        )}
                        <Badge className={`${status.color} border border-current/20 flex items-center gap-1 text-[11px] font-semibold rounded-full px-3`}>
                          {status.icon} {status.label}
                        </Badge>
                      </div>
                    </div>

                    {/* Order Items */}
                    <div className="px-5 py-4">
                      <div className="space-y-3">
                        {order.items?.slice(0, 3).map((item, idx) => (
                          <div key={idx} className="flex items-center gap-3">
                            <div className="w-14 h-14 bg-gray-50 rounded-lg overflow-hidden shrink-0 border border-gray-100">
                              {item.deviceImage ? (
                                <Image
                                  src={item.deviceImage}
                                  alt={item.deviceName}
                                  width={56}
                                  height={56}
                                  unoptimized
                                  loading="lazy"
                                  className="object-cover w-full h-full"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-gray-300">
                                  <Package size={18} />
                                </div>
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-semibold text-gray-800 truncate">{item.deviceName}</p>
                              <p className="text-xs text-gray-400 mt-0.5">Số lượng: {item.quantity}</p>
                            </div>
                            <p className="text-sm font-bold text-gray-700 shrink-0">
                              <PriceFormatter amount={item.subtotal} />
                            </p>
                          </div>
                        ))}
                        {(order.items?.length || 0) > 3 && (
                          <p className="text-xs text-gray-400 pl-1">
                            +{(order.items?.length || 0) - 3} sản phẩm khác
                          </p>
                        )}
                        {order.status === "CANCELLED" && order.cancelReason && (
                          <p className="text-xs text-red-600 bg-red-50/70 border border-red-100 rounded-lg px-3 py-1.5 mt-1">
                            Lý do hủy: {order.cancelReason}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Order Footer */}
                    <div className="flex items-center justify-between px-5 py-3 bg-gray-50 border-t border-gray-100">
                      <div className="flex items-baseline gap-2">
                        <span className="text-xs text-gray-400">Tổng cộng</span>
                        <span className="font-bold text-base text-gray-900">
                          <PriceFormatter amount={order.totalAmount || order.total || 0} />
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {order.status === "PENDING_PAYMENT" && !deadline?.expired && (
                          <Button
                            size="sm"
                            variant={"none"}
                            className="bg-primary text-white rounded-lg text-xs"
                            onClick={() => router.push(`/client/user/checkout?orderId=${orderId}`)}
                          >
                            <CreditCard size={13} className="mr-1" /> Thanh toán
                          </Button>
                        )}
                        {order.status === "PROCESSING" && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white rounded-lg text-xs"
                            onClick={() => setConfirmReceiveTarget(order)}
                          >
                            <CheckCircle2 size={13} className="mr-1" /> Đã nhận được hàng
                          </Button>
                        )}
                        {(order.status === "PENDING_PAYMENT" || order.status === "PAID") && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-red-200 text-red-600 hover:bg-red-50 rounded-lg text-xs"
                            onClick={() => openCancelDialog(order)}
                          >
                            <XCircle size={13} className="mr-1" />
                            {order.status === "PAID" ? "Hủy đơn & Hoàn tiền" : "Hủy đơn"}
                          </Button>
                        )}
                        {activeReturn ? (
                          <Button
                            size="sm"
                            variant="outline"
                            className={`rounded-lg text-xs ${
                              activeReturn.returnProgress === "NEED_MORE_INFO"
                                ? "border-orange-300 bg-orange-50 text-orange-700 hover:bg-orange-100"
                                : "border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100"
                            }`}
                            onClick={() => setDetailRefundId(activeReturn.id)}
                          >
                            <ArrowLeftRight size={13} className="mr-1" />
                            {activeReturn.returnProgress === "NEED_MORE_INFO"
                              ? "Bổ sung minh chứng"
                              : "Xem tiến trình đổi trả"}
                          </Button>
                        ) : canRequestReturn ? (
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 rounded-lg text-xs"
                            onClick={() => openReturnDialog(order)}
                          >
                            <ArrowLeftRight size={13} className="mr-1" />
                            Yêu cầu trả hàng / hoàn tiền
                          </Button>
                        ) : null}
                        {cancelRefund && (
                          <Button
                            size="sm"
                            variant="outline"
                            className={`rounded-lg text-xs ${
                              cancelRefund.returnProgress === "NEED_MORE_INFO"
                                ? "border-orange-300 bg-orange-50 text-orange-700 hover:bg-orange-100"
                                : "border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100"
                            }`}
                            onClick={() => setDetailRefundId(cancelRefund.id)}
                          >
                            <ArrowLeftRight size={13} className="mr-1" />
                            {cancelRefund.returnProgress === "NEED_MORE_INFO"
                              ? "Bổ sung minh chứng"
                              : cancelRefund.status === "REQUESTED"
                              ? "Chi tiết hoàn tiền & Minh chứng"
                              : "Xem tiến trình hoàn tiền"}
                          </Button>
                        )}
                        <Link href={`/client/user/orders/${orderId}`} prefetch={false}>
                          <Button size="sm" variant="none" className="text-primary rounded-lg text-xs">
                            <Eye size={13} className="mr-1" /> Chi tiết
                            <ChevronRight size={13} />
                          </Button>
                        </Link>

                        {(order.status === "CANCELLED" || order.status === "FAILED") && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                            onClick={() => setDeletingId(String(orderId))}
                          >
                            <Trash2 size={13} />
                          </Button>
                        )}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}

          {/* Cancel Order Dialog */}
          <Dialog
            open={!!cancelOrderTarget}
            onOpenChange={(open) => {
              if (!open && !cancellingOrder) {
                setCancelOrderTarget(null);
                setCancelEvidences([]);
              }
            }}
          >
            <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto font-vietnam">
              <DialogHeader>
                <DialogTitle>
                  {cancelOrderTarget?.status === "PAID"
                    ? "Hủy đơn hàng & Yêu cầu hoàn tiền"
                    : "Xác nhận hủy đơn hàng"}
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-2">
                {cancelOrderTarget && (
                  <div className="p-3 bg-slate-50 rounded-lg text-sm">
                    <p className="font-semibold text-slate-800">{cancelOrderTarget.orderCode}</p>
                    <p className="text-slate-500 text-xs mt-0.5">
                      Giá trị đơn: <PriceFormatter amount={cancelOrderTarget.totalAmount || cancelOrderTarget.total || 0} />
                    </p>
                  </div>
                )}
                {cancelOrderTarget?.status === "PAID" && (
                  <div className={`p-3 rounded-lg text-xs border ${cancelNeedsBankInfo ? "bg-amber-50 border-amber-200 text-amber-800" : "bg-emerald-50 border-emerald-200 text-emerald-800"}`}>
                    {cancelNeedsBankInfo
                      ? "Đơn hàng thanh toán bằng ZaloPay sẽ được hoàn tiền chuyển khoản thủ công sau khi duyệt. Vui lòng nhập tài khoản ngân hàng nhận tiền bên dưới."
                      : "Đơn hàng thanh toán bằng PayPal sẽ được hoàn tiền tự động về ví PayPal gốc sau khi duyệt."}
                  </div>
                )}
                {cancelNeedsBankInfo && (
                  <div className="space-y-2 p-3 rounded-lg border border-slate-200 bg-slate-50">
                    <p className="text-xs font-semibold text-slate-700">
                      Tài khoản ngân hàng nhận hoàn tiền (bắt buộc)
                    </p>
                    <Input
                      placeholder="Tên ngân hàng (VD: Vietcombank, MB Bank...)"
                      value={cancelBankName}
                      onChange={(e) => setCancelBankName(e.target.value)}
                      className="h-9 text-xs bg-white"
                    />
                    <Input
                      placeholder="Số tài khoản"
                      value={cancelBankAccountNumber}
                      onChange={(e) => setCancelBankAccountNumber(e.target.value)}
                      className="h-9 text-xs bg-white"
                    />
                    <Input
                      placeholder="Tên chủ tài khoản (IN HOA KHÔNG DẤU)"
                      value={cancelBankAccountHolder}
                      onChange={(e) => setCancelBankAccountHolder(e.target.value)}
                      className="h-9 text-xs bg-white"
                    />
                  </div>
                )}
                <div className="space-y-2">
                  <p className="text-sm font-medium text-slate-700">Lý do hủy đơn</p>
                  {CANCEL_REASONS.map((reason) => (
                    <label key={reason} className="flex items-center gap-2 cursor-pointer text-sm">
                      <input
                        type="radio"
                        name="orderTabCancelReason"
                        value={reason}
                        checked={cancelReason === reason}
                        onChange={() => setCancelReason(reason)}
                        className="accent-primary"
                      />
                      {reason}
                    </label>
                  ))}
                </div>
                {cancelReason === "Lý do khác" && (
                  <Textarea
                    placeholder="Nhập lý do hủy đơn..."
                    value={cancelCustomReason}
                    onChange={(e) => setCancelCustomReason(e.target.value)}
                    rows={3}
                    maxLength={500}
                  />
                )}
                {cancelOrderTarget?.status === "PAID" && (
                  <div className="pt-2 border-t border-slate-100 space-y-2">
                    <RefundEvidenceUploader
                      evidences={cancelEvidences}
                      onChange={setCancelEvidences}
                      disabled={cancellingOrder}
                    />
                    <p className="text-[11px] text-slate-500">
                      Không bắt buộc khi hủy đơn đã thanh toán — bạn có thể đính kèm ảnh/video ngay tại đây hoặc bổ sung sau trong Chi tiết hoàn tiền.
                    </p>
                  </div>
                )}
              </div>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => {
                    setCancelOrderTarget(null);
                    setCancelEvidences([]);
                  }}
                  disabled={cancellingOrder}
                >
                  Đóng
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => void handleConfirmCancelOrder()}
                  disabled={cancellingOrder || !isCancelBankComplete}
                >
                  {cancellingOrder ? "Đang hủy..." : "Xác nhận hủy đơn"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Confirm Received Dialog */}
          <AlertDialog
            open={!!confirmReceiveTarget}
            onOpenChange={(open) => {
              if (!open && !confirmingReceive) setConfirmReceiveTarget(null);
            }}
          >
            <AlertDialogContent className="font-vietnam">
              <AlertDialogHeader>
                <AlertDialogTitle>Xác nhận đã nhận được hàng</AlertDialogTitle>
                <AlertDialogDescription>
                  Bạn xác nhận đã nhận đầy đủ sản phẩm của đơn hàng{" "}
                  <span className="font-semibold text-gray-900">{confirmReceiveTarget?.orderCode}</span>?
                  Sau khi xác nhận, đơn hàng sẽ chuyển sang trạng thái Hoàn thành và bạn vẫn có 7 ngày để yêu cầu trả hàng nếu sản phẩm có vấn đề.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={confirmingReceive}>Chưa nhận</AlertDialogCancel>
                <AlertDialogAction
                  disabled={confirmingReceive}
                  onClick={(e) => {
                    e.preventDefault();
                    void handleConfirmReceived();
                  }}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  {confirmingReceive ? "Đang xác nhận..." : "Xác nhận đã nhận"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          {/* Delete Dialog */}
          <AlertDialog open={!!deletingId} onOpenChange={() => setDeletingId(null)}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Xóa đơn hàng</AlertDialogTitle>
                <AlertDialogDescription>
                  Bạn có chắc muốn xóa đơn hàng này? Hành động này không thể hoàn tác.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Hủy</AlertDialogCancel>
                <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700">
                  Xóa
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      )}

      {/* Return Dialog (shared across all tabs) */}
      <Dialog
        open={returnDialogOpen}
        onOpenChange={(open) => {
          if (!open && submitting) return;
          setReturnDialogOpen(open);
          if (!open) setDraftEvidences([]);
        }}
      >
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto font-vietnam">
          <DialogHeader><DialogTitle>Yêu cầu trả hàng & hoàn tiền</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            {selectedOrder && (
              <div className="p-3 bg-slate-50 rounded-lg text-sm flex items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-slate-800">{selectedOrder.orderCode}</p>
                  <p className="text-xs text-slate-500">Số tiền hoàn dự kiến</p>
                </div>
                <span className="font-bold text-primary">
                  <PriceFormatter amount={selectedOrder.totalAmount || selectedOrder.total || 0} />
                </span>
              </div>
            )}

            <div className="p-3 rounded-lg bg-blue-50 border border-blue-100 text-xs text-blue-800 space-y-1">
              <p className="font-semibold">Quy trình đổi trả & hoàn tiền (4 bước)</p>
              <ol className="list-decimal list-inside space-y-0.5 text-blue-700">
                <li>Gửi yêu cầu kèm tối thiểu <strong>3 ảnh & 1 video</strong> về sản phẩm (≤ 50MB)</li>
                <li>Brand Staff duyệt minh chứng & gửi hướng dẫn trả hàng</li>
                <li>Bạn gửi hàng về theo hướng dẫn → Staff nhận & kiểm tra</li>
                <li>Platform Admin hoàn tiền tự động về ví PayPal gốc (đơn PayPal) hoặc chuyển khoản về tài khoản ngân hàng bạn cung cấp (đơn ZaloPay)</li>
              </ol>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-slate-700">Lý do trả hàng</p>
              {RETURN_REASONS.map((reason) => (
                <label key={reason} className="flex items-center gap-2 cursor-pointer text-sm">
                  <input type="radio" name="returnReason" value={reason} checked={returnReason === reason} onChange={() => setReturnReason(reason)} className="accent-primary" />
                  {reason}
                </label>
              ))}
            </div>
            {returnReason === "Lý do khác" && (
              <Textarea placeholder="Mô tả lý do..." value={returnCustomReason} onChange={(e) => setReturnCustomReason(e.target.value)} rows={3} maxLength={500} />
            )}
            <div className="pt-2 border-t border-slate-100">
              <RefundEvidenceUploader
                evidences={draftEvidences}
                onChange={setDraftEvidences}
                requireReturnMinimum
                disabled={submitting}
              />
            </div>

            {isSelectedOrderPayPal ? (
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                Đơn hàng thanh toán bằng <strong>PayPal</strong> sẽ được hoàn tiền tự động về ví PayPal gốc — không cần nhập số tài khoản ngân hàng.
              </div>
            ) : (
              <div className="space-y-2 p-3 rounded-lg border border-slate-200 bg-slate-50">
                <p className="text-xs font-semibold text-slate-700">
                  Tài khoản ngân hàng nhận hoàn tiền <span className="text-red-500">(bắt buộc cho đơn ZaloPay)</span>
                </p>
                <p className="text-[11px] text-slate-500">
                  ZaloPay không cung cấp số tài khoản khách hàng trong thông báo thanh toán, vui lòng nhập thông tin để Admin hoàn tiền chuyển khoản.
                </p>
                <Input
                  placeholder="Tên ngân hàng (VD: Vietcombank, MB Bank...)"
                  value={returnBankName}
                  onChange={(e) => setReturnBankName(e.target.value)}
                  disabled={submitting}
                  className="h-9 text-xs bg-white"
                />
                <Input
                  placeholder="Số tài khoản"
                  value={returnBankAccountNumber}
                  onChange={(e) => setReturnBankAccountNumber(e.target.value)}
                  disabled={submitting}
                  className="h-9 text-xs bg-white"
                />
                <Input
                  placeholder="Tên chủ tài khoản (IN HOA KHÔNG DẤU)"
                  value={returnBankAccountHolder}
                  onChange={(e) => setReturnBankAccountHolder(e.target.value)}
                  disabled={submitting}
                  className="h-9 text-xs bg-white"
                />
              </div>
            )}

            {submitError && <p className="text-sm text-red-600 flex items-center gap-1"><AlertCircle size={14} /> {submitError}</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReturnDialogOpen(false)} disabled={submitting}>Hủy</Button>
            <Button
              onClick={handleSubmitReturn}
              disabled={submitting || !returnReason || !summarizeEvidences(draftEvidences).meetsReturnRequirement || !isReturnBankComplete}
            >
              {submitting ? <><Loader2 size={14} className="mr-2 animate-spin" />Đang gửi...</> : "Gửi yêu cầu"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* UC07 Refund Detail & Evidence Supplement Modal (shared across all tabs) */}
      <RefundDetailModal
        refundId={detailRefundId}
        open={detailRefundId !== null}
        onOpenChange={(open) => {
          if (!open) setDetailRefundId(null);
        }}
        onUpdated={() => void fetchRefunds()}
      />
    </div>
  );
};

export default OrdersTab;