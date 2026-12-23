"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  DollarSign,
  ExternalLink,
  Eye,
  FileImage,
  Loader2,
  MessageSquareWarning,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  backofficeApi,
  type BackofficeRefund,
  type BackofficeRefundStatus,
  type BackofficeRefundType,
} from "@/lib/backofficeApi";
import {
  formatEvidenceSummaryText,
  isVideoEvidence,
  RETURN_PROGRESS_CONFIG,
  type ReturnProgressStep,
} from "@/lib/refundApi";
import {
  formatCurrency,
  formatDateTime,
  getBackofficeErrorMessage,
} from "@/lib/backofficeUtils";
import { useUserStore } from "@/lib/store";

type StatusFilter = "ALL" | BackofficeRefundStatus;
type TypeFilter = "ALL" | BackofficeRefundType;

const STATUS_LABELS: Record<BackofficeRefundStatus, string> = {
  REQUESTED: "Chờ duyệt",
  APPROVED: "Đã duyệt",
  PROCESSING: "Đang xử lý (ZaloPay)",
  SUCCESS: "Đã hoàn tiền",
  FAILED: "Từ chối / Lỗi",
  CANCELLED: "Đã hủy YC",
};

const STATUS_BADGE_CLASS: Record<BackofficeRefundStatus, string> = {
  REQUESTED: "bg-amber-50 text-amber-700 border-amber-200",
  APPROVED: "bg-blue-50 text-blue-700 border-blue-200",
  PROCESSING: "bg-purple-50 text-purple-700 border-purple-200",
  SUCCESS: "bg-emerald-50 text-emerald-700 border-emerald-200",
  FAILED: "bg-red-50 text-red-700 border-red-200",
  CANCELLED: "bg-slate-100 text-slate-600 border-slate-200",
};

const TYPE_LABELS: Record<BackofficeRefundType, string> = {
  ORDER_CANCEL: "Hủy đơn hàng",
  ORDER_RETURN: "Trả hàng",
  BOOKING_CANCEL: "Hủy lịch hẹn",
};

export default function AdminRefundsPage() {
  const { authUser, isAuthenticated } = useUserStore();
  const [refunds, setRefunds] = useState<BackofficeRefund[]>([]);
  const [loading, setLoading] = useState(true);
  const [actingId, setActingId] = useState<number | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  // Detail & UC10 Review Dialog
  const [detailTarget, setDetailTarget] = useState<BackofficeRefund | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [reviewInstruction, setReviewInstruction] = useState("");
  const [reviewInternalNote, setReviewInternalNote] = useState("");
  const [reviewRejectReason, setReviewRejectReason] = useState("");

  // UC12 Execute Refund Dialog
  const [executeTarget, setExecuteTarget] = useState<BackofficeRefund | null>(null);
  const [executeAmount, setExecuteAmount] = useState("");
  const [executeNote, setExecuteNote] = useState("");
  const [executing, setExecuting] = useState(false);

  const loadRefunds = useCallback(async () => {
    try {
      setLoading(true);
      const data = await backofficeApi.getAllRefunds();
      setRefunds(Array.isArray(data) ? data : []);
    } catch (error) {
      toast.error(
        getBackofficeErrorMessage(error, "Không thể tải danh sách hoàn tiền.")
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    void loadRefunds();
  }, [isAuthenticated, loadRefunds]);

  const filteredRefunds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return refunds.filter((r) => {
      if (statusFilter !== "ALL" && r.status !== statusFilter) return false;
      if (typeFilter !== "ALL" && r.refundType !== typeFilter) return false;
      if (!q) return true;
      return (
        String(r.id).includes(q) ||
        (r.orderCode || "").toLowerCase().includes(q) ||
        (r.bookingCode || "").toLowerCase().includes(q) ||
        (r.customerName || "").toLowerCase().includes(q) ||
        (r.customerEmail || "").toLowerCase().includes(q) ||
        (r.brandName || "").toLowerCase().includes(q) ||
        (r.externalRefundId || "").toLowerCase().includes(q) ||
        (r.itemSummary || "").toLowerCase().includes(q)
      );
    });
  }, [refunds, statusFilter, typeFilter, searchQuery]);

  const stats = useMemo(() => {
    const requested = refunds.filter((r) => r.status === "REQUESTED").length;
    const waitingPayout = refunds.filter(
      (r) => r.status === "APPROVED" || r.status === "PROCESSING"
    ).length;
    const succeeded = refunds.filter((r) => r.status === "SUCCESS");
    const totalRefundedAmount = succeeded.reduce(
      (sum, r) => sum + Number(r.refundedAmount ?? r.amount ?? 0),
      0
    );
    const failed = refunds.filter((r) => r.status === "FAILED").length;
    return {
      requested,
      waitingPayout,
      succeededCount: succeeded.length,
      totalRefundedAmount,
      failed,
    };
  }, [refunds]);

  const openDetail = async (refund: BackofficeRefund) => {
    setDetailTarget(refund);
    setReviewInstruction(refund.reviewInstruction || "");
    setReviewInternalNote(refund.internalNote || "");
    setReviewRejectReason("");
    try {
      setDetailLoading(true);
      const fresh = await backofficeApi.getRefundDetail(refund.id);
      setDetailTarget(fresh);
      setReviewInstruction(fresh.reviewInstruction || "");
      setReviewInternalNote(fresh.internalNote || "");
    } catch (error) {
      toast.error(getBackofficeErrorMessage(error, "Không thể tải chi tiết hoàn tiền."));
    } finally {
      setDetailLoading(false);
    }
  };

  const openExecuteModal = async (refund: BackofficeRefund) => {
    setExecuteTarget(refund);
    setExecuteAmount(String(refund.amount ?? 0));
    setExecuteNote("");
    try {
      const fresh = await backofficeApi.getRefundDetail(refund.id);
      setExecuteTarget(fresh);
      const cap = fresh.maxRefundableAmount ?? fresh.amount ?? 0;
      const defaultAmt = Math.min(Number(fresh.amount ?? cap), Number(cap));
      setExecuteAmount(String(defaultAmt));
    } catch {
      // keep existing refund snapshot
    }
  };

  // UC10 Review from detail dialog
  const handleAdminReview = async (
    decision: "APPROVE" | "REQUEST_MORE_INFO" | "REJECT"
  ) => {
    if (!detailTarget) return;
    if (decision === "REQUEST_MORE_INFO" && !reviewInstruction.trim()) {
      toast.error("Vui lòng nhập nội dung yêu cầu bổ sung minh chứng.");
      return;
    }
    if (decision === "REJECT" && !reviewRejectReason.trim()) {
      toast.error("Vui lòng nhập lý do từ chối.");
      return;
    }
    try {
      setActingId(detailTarget.id);
      const updated = await backofficeApi.reviewRefund(detailTarget.id, {
        decision,
        instruction: reviewInstruction.trim() || undefined,
        reason: reviewRejectReason.trim() || undefined,
        internalNote: reviewInternalNote.trim() || undefined,
      });
      setDetailTarget(updated);
      setReviewRejectReason("");
      toast.success("Đã cập nhật kết quả xét duyệt yêu cầu.");
      await loadRefunds();
    } catch (error) {
      toast.error(getBackofficeErrorMessage(error, "Không thể xét duyệt yêu cầu."));
    } finally {
      setActingId(null);
    }
  };

  // UC12 Execute refund (ZaloPay API or Manual)
  const handleExecuteRefund = async (manualMode: boolean) => {
    if (!executeTarget) return;
    const parsedAmount = Number(executeAmount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      toast.error("Số tiền hoàn phải lớn hơn 0.");
      return;
    }
    const cap = Number(executeTarget.maxRefundableAmount ?? executeTarget.amount ?? 0);
    if (cap > 0 && parsedAmount > cap) {
      toast.error(`Số tiền hoàn không được vượt quá hạn mức ${formatCurrency(cap)}.`);
      return;
    }
    try {
      setExecuting(true);
      const updated = await backofficeApi.executeRefund(executeTarget.id, {
        amount: parsedAmount,
        note: executeNote.trim() || undefined,
        manualMode,
      });
      setExecuteTarget(null);
      if (updated.status === "SUCCESS") {
        toast.success(`Hoàn tiền thành công ${formatCurrency(updated.refundedAmount ?? parsedAmount)}!`);
      } else if (updated.status === "PROCESSING") {
        const provider = updated.paymentMethod?.toUpperCase() === "PAYPAL" ? "PayPal" : "ZaloPay";
        toast.info(
          `Đã gửi lệnh hoàn tiền qua ${provider} (mã ${updated.externalRefundId}). Đang chờ cổng xử lý — bạn có thể bấm "Đối soát ${provider}".`
        );
      } else {
        toast.error(`Giao dịch hoàn tiền ở trạng thái: ${updated.status}`);
      }
      await loadRefunds();
    } catch (error) {
      toast.error(getBackofficeErrorMessage(error, "Thực hiện hoàn tiền thất bại."));
    } finally {
      setExecuting(false);
    }
  };

  const handleCopyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`Đã sao chép ${label}`);
    } catch {
      toast.error("Không thể sao chép tự động");
    }
  };

  // UC13 Reconcile / Query gateway refund status (PayPal or ZaloPay)
  const handleQueryZaloPayStatus = async (refund: BackofficeRefund) => {
    const provider = refund.paymentMethod?.toUpperCase() === "PAYPAL" ? "PayPal" : "ZaloPay";
    try {
      setActingId(refund.id);
      const updated = await backofficeApi.queryRefundStatus(refund.id);
      if (updated.status === "SUCCESS") {
        toast.success(`Đối soát thành công: ${provider} đã hoàn tiền cho #RF-${refund.id}!`);
      } else if (updated.status === "PROCESSING") {
        toast.info(`${provider} vẫn đang xử lý giao dịch #RF-${refund.id}. Vui lòng đối soát lại sau.`);
      } else {
        toast.warning(`Trạng thái sau đối soát #RF-${refund.id}: ${STATUS_LABELS[updated.status]}`);
      }
      if (detailTarget?.id === refund.id) {
        setDetailTarget(updated);
      }
      await loadRefunds();
    } catch (error) {
      toast.error(getBackofficeErrorMessage(error, `Không thể đối soát ${provider}.`));
    } finally {
      setActingId(null);
    }
  };

  if (!isAuthenticated || authUser?.role !== "ADMIN") {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-sm text-muted-foreground">
        Chỉ Platform Admin mới có quyền quản lý hoàn tiền.
      </div>
    );
  }

  const isExecutePayPal = executeTarget?.paymentMethod?.toUpperCase() === "PAYPAL";
  const canUseZaloPayApi =
    !isExecutePayPal &&
    !!executeTarget?.paymentTransactionId &&
    /^\d+$/.test(executeTarget.paymentTransactionId);
  const canUsePayPalApi =
    isExecutePayPal && !!executeTarget?.paymentTransactionId;
  const isReturnReady =
    executeTarget?.refundType !== "ORDER_RETURN" ||
    !executeTarget.returnProgress ||
    executeTarget.returnProgress === "READY_FOR_REFUND";

  return (
    <div className="space-y-6 px-4 py-6 md:px-8 font-vietnam">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Quản lý Hoàn tiền & Trả hàng
          </h1>
          <p className="text-sm text-muted-foreground">
            Xét duyệt toàn sàn (UC10), thực thi hoàn tiền ZaloPay/thủ công hỗ trợ hoàn một phần (UC12) và đối soát trạng thái giao dịch (UC13).
          </p>
        </div>

        <Button
          onClick={() => void loadRefunds()}
          disabled={loading}
          variant="outline"
          className="self-start md:self-auto"
        >
          <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Làm mới
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Chờ duyệt</CardDescription>
            <CardTitle className="flex items-center gap-3 text-3xl">
              <Clock className="size-6 text-amber-500" />
              {stats.requested}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Chờ giải ngân / Đang xử lý</CardDescription>
            <CardTitle className="flex items-center gap-3 text-3xl">
              <RotateCcw className="size-6 text-blue-600" />
              {stats.waitingPayout}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Đã hoàn tiền ({stats.succeededCount} yêu cầu)</CardDescription>
            <CardTitle className="flex items-center gap-2 text-2xl text-emerald-700">
              <DollarSign className="size-6 text-emerald-600 shrink-0" />
              {formatCurrency(stats.totalRefundedAmount)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Từ chối / Thất bại</CardDescription>
            <CardTitle className="flex items-center gap-3 text-3xl">
              <XCircle className="size-6 text-rose-500" />
              {stats.failed}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6 space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full lg:max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm mã đơn, mã booking, mã hoàn tiền, khách hàng, brand..."
                className="pl-9"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {(["ALL", "ORDER_RETURN", "ORDER_CANCEL", "BOOKING_CANCEL"] as TypeFilter[]).map(
                (t) => (
                  <Button
                    key={t}
                    size="sm"
                    variant={typeFilter === t ? "default" : "outline"}
                    onClick={() => setTypeFilter(t)}
                    className="text-xs"
                  >
                    {t === "ALL" ? "Tất cả loại" : TYPE_LABELS[t]}
                  </Button>
                )
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              ["ALL", "REQUESTED", "APPROVED", "PROCESSING", "SUCCESS", "FAILED", "CANCELLED"] as StatusFilter[]
            ).map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors ${
                  statusFilter === s
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {s === "ALL" ? "Tất cả trạng thái" : STATUS_LABELS[s]}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardHeader>
          <CardTitle>Danh sách yêu cầu hoàn tiền</CardTitle>
          <CardDescription>
            Hiển thị {filteredRefunds.length} / {refunds.length} yêu cầu hoàn tiền.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="py-16 text-center text-sm text-muted-foreground">
              Đang tải dữ liệu...
            </div>
          ) : filteredRefunds.length === 0 ? (
            <div className="rounded-2xl border border-dashed px-6 py-16 text-center text-sm text-muted-foreground">
              Không có yêu cầu hoàn tiền phù hợp.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <Table>
                <TableHeader className="bg-slate-900 text-white">
                  <TableRow className="hover:bg-slate-900">
                    <TableHead className="text-white">Mã YC</TableHead>
                    <TableHead className="text-white">Loại</TableHead>
                    <TableHead className="text-white">Đơn / Booking</TableHead>
                    <TableHead className="text-white">Khách hàng & Brand</TableHead>
                    <TableHead className="text-white">Số tiền & Kênh TT</TableHead>
                    <TableHead className="text-white">Tiến trình & Trạng thái</TableHead>
                    <TableHead className="text-white">Thời gian</TableHead>
                    <TableHead className="text-right text-white">Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRefunds.map((refund) => {
                    const isActing = actingId === refund.id;
                    const progressCfg = refund.returnProgress
                      ? RETURN_PROGRESS_CONFIG[refund.returnProgress as ReturnProgressStep]
                      : null;
                    const isRetryableGatewayFailure =
                      refund.status === "FAILED" &&
                      refund.returnProgress !== "REJECTED";
                    const canOpenExecute =
                      refund.status === "APPROVED" || isRetryableGatewayFailure;
                    const eligibleForExecute =
                      canOpenExecute &&
                      (refund.refundType !== "ORDER_RETURN" ||
                        !refund.returnProgress ||
                        refund.returnProgress === "READY_FOR_REFUND");
                    const canQueryZaloPay =
                      refund.status === "PROCESSING" &&
                      !!refund.externalRefundId &&
                      !refund.externalRefundId.startsWith("RF-");
                    const isRowPayPal = refund.paymentMethod?.toUpperCase() === "PAYPAL";
                    return (
                      <TableRow key={refund.id}>
                        <TableCell className="font-mono text-xs font-semibold text-slate-700">
                          #RF-{refund.id}
                          {refund.externalRefundId && (
                            <div className="text-[10px] text-slate-400 mt-0.5 truncate max-w-28" title={refund.externalRefundId}>
                              {refund.externalRefundId}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="space-y-1">
                          <Badge variant="outline" className="text-xs">
                            {TYPE_LABELS[refund.refundType] || refund.refundType}
                          </Badge>
                          {(refund.evidences?.length || 0) > 0 && (
                            <div className="flex items-center gap-1 text-[11px] text-sky-700">
                              <FileImage className="size-3" />
                              {formatEvidenceSummaryText(refund.evidences || [])}
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="font-semibold text-sm text-slate-900">
                            {refund.orderCode || refund.bookingCode || "-"}
                          </div>
                          {refund.itemSummary && (
                            <div className="text-xs text-slate-500 max-w-44 truncate">
                              {refund.itemSummary}
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="text-sm font-medium text-slate-800">
                            {refund.customerName || `Account #${refund.accountId ?? "-"}`}
                          </div>
                          {refund.customerEmail && (
                            <div className="text-xs text-slate-500">{refund.customerEmail}</div>
                          )}
                          {refund.brandName && (
                            <div className="text-[11px] text-sky-700 font-medium mt-0.5">
                              Brand: {refund.brandName}
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="font-bold text-sm text-rose-700">
                            {formatCurrency(refund.refundedAmount ?? refund.amount ?? 0)}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {refund.paymentMethod || "ZALOPAY"}
                            {refund.paymentTransactionId ? ` · ${refund.paymentTransactionId}` : ""}
                          </div>
                        </TableCell>
                        <TableCell className="space-y-1">
                          <Badge
                            variant="outline"
                            className={`text-xs border ${STATUS_BADGE_CLASS[refund.status]}`}
                          >
                            {STATUS_LABELS[refund.status] || refund.status}
                          </Badge>
                          {progressCfg && (
                            <div>
                              <Badge variant="outline" className={`text-[11px] border ${progressCfg.color}`}>
                                {progressCfg.label}
                              </Badge>
                            </div>
                          )}
                          {refund.processedByAdminName && (
                            <div className="text-[10px] text-slate-400">
                              Bởi: {refund.processedByAdminName}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-slate-500">
                          <div>YC: {formatDateTime(refund.requestedAt)}</div>
                          {refund.processedAt && (
                            <div className="text-emerald-700">
                              XL: {formatDateTime(refund.processedAt)}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex flex-wrap justify-end gap-1.5">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => void openDetail(refund)}
                              className="h-7 px-2.5 text-xs"
                            >
                              <Eye className="size-3.5 mr-1" />
                              Chi tiết
                            </Button>

                            {canOpenExecute && (
                              <Button
                                size="sm"
                                disabled={isActing || !eligibleForExecute}
                                onClick={() => void openExecuteModal(refund)}
                                title={
                                  eligibleForExecute
                                    ? isRetryableGatewayFailure
                                      ? "Thử lại hoàn tiền qua ZaloPay hoặc hoàn thủ công"
                                      : "Thực hiện hoàn tiền (UC12)"
                                    : "Chờ Brand Staff hoàn tất kiểm tra hàng trả (READY_FOR_REFUND)"
                                }
                                className={
                                  isRetryableGatewayFailure
                                    ? "h-7 px-2.5 text-xs bg-amber-600 hover:bg-amber-700 text-white"
                                    : "h-7 px-2.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                                }
                              >
                                <CreditCard className="size-3.5 mr-1" />
                                {isRetryableGatewayFailure ? "Thử lại hoàn tiền" : "Hoàn tiền"}
                              </Button>
                            )}

                            {canQueryZaloPay && (
                              <Button
                                size="sm"
                                disabled={isActing}
                                onClick={() => void handleQueryZaloPayStatus(refund)}
                                className="h-7 px-2.5 text-xs bg-purple-600 hover:bg-purple-700 text-white"
                              >
                                <RefreshCw className={`size-3.5 mr-1 ${isActing ? "animate-spin" : ""}`} />
                                {isRowPayPal ? "Đối soát PayPal" : "Đối soát ZaloPay"}
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Detail & UC10 Review Dialog */}
      <Dialog
        open={!!detailTarget}
        onOpenChange={(open) => {
          if (!open) setDetailTarget(null);
        }}
      >
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto font-vietnam">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              Chi tiết hoàn tiền #RF-{detailTarget?.id}
              {detailTarget?.orderCode && (
                <Badge variant="outline" className="font-mono text-xs">
                  {detailTarget.orderCode}
                </Badge>
              )}
            </DialogTitle>
            <DialogDescription>
              Thông tin thanh toán gốc, ảnh minh chứng, ghi chú nội bộ và lịch sử đối soát giao dịch.
            </DialogDescription>
          </DialogHeader>

          {detailLoading && !detailTarget ? (
            <div className="flex justify-center py-12">
              <Loader2 className="size-6 animate-spin" />
            </div>
          ) : detailTarget ? (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                <div>
                  <p className="text-slate-400 uppercase font-semibold text-[10px]">Khách hàng & Brand</p>
                  <p className="font-semibold text-slate-900 text-sm mt-1">
                    {detailTarget.customerName || `Account #${detailTarget.accountId}`}
                  </p>
                  <p className="text-slate-500">{detailTarget.brandName || "-"}</p>
                  <p className="text-slate-500 truncate">{detailTarget.itemSummary || "-"}</p>
                </div>
                <div>
                  <p className="text-slate-400 uppercase font-semibold text-[10px]">Số tiền & Hạn mức</p>
                  <p className="font-bold text-rose-700 text-sm mt-1">
                    Yêu cầu: {formatCurrency(detailTarget.amount || 0)}
                  </p>
                  {detailTarget.refundedAmount != null && (
                    <p className="text-emerald-700 font-semibold">
                      Đã hoàn: {formatCurrency(detailTarget.refundedAmount)}
                    </p>
                  )}
                  {detailTarget.maxRefundableAmount != null && (
                    <p className="text-slate-500">
                      Hạn mức còn: {formatCurrency(detailTarget.maxRefundableAmount)}
                    </p>
                  )}
                </div>
                <div>
                  <p className="text-slate-400 uppercase font-semibold text-[10px]">Mã giao dịch</p>
                  <p className="text-slate-700 mt-1">
                    Kênh: <span className="font-semibold">{detailTarget.paymentMethod || "ZALOPAY"}</span>
                  </p>
                  <p className="font-mono text-slate-600 truncate">
                    GD gốc: {detailTarget.paymentTransactionId || "-"}
                  </p>
                  {detailTarget.externalRefundId && (
                    <p className="font-mono text-purple-700 truncate">
                      GD hoàn: {detailTarget.externalRefundId}
                    </p>
                  )}
                </div>
              </div>

              {/* Bank account info for manual payout (non-PayPal) */}
              {detailTarget.paymentMethod?.toUpperCase() !== "PAYPAL" && (
                <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-1.5">
                  <p className="text-xs font-semibold text-slate-500 uppercase">
                    Tài khoản ngân hàng nhận hoàn tiền (chuyển khoản thủ công)
                  </p>
                  {detailTarget.bankAccountNumber ? (
                    <div className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="space-y-0.5">
                        <p><span className="text-slate-400">Ngân hàng:</span> <strong>{detailTarget.bankName}</strong></p>
                        <p><span className="text-slate-400">Số tài khoản:</span> <strong className="font-mono">{detailTarget.bankAccountNumber}</strong></p>
                        <p><span className="text-slate-400">Chủ tài khoản:</span> <strong>{detailTarget.bankAccountHolder}</strong></p>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs"
                        onClick={() => void handleCopyText(detailTarget.bankAccountNumber || "", "số tài khoản")}
                      >
                        <Copy className="size-3.5 mr-1" /> Sao chép STK
                      </Button>
                    </div>
                  ) : (
                    <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-2.5">
                      Khách hàng chưa cung cấp thông tin tài khoản ngân hàng.
                    </p>
                  )}
                </div>
              )}

              {/* Evidences */}
              <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-2">
                <p className="text-xs font-semibold text-slate-500 uppercase">
                  Minh chứng đính kèm (
                  {detailTarget.evidences && detailTarget.evidences.length > 0
                    ? formatEvidenceSummaryText(detailTarget.evidences)
                    : "0"}
                  )
                </p>
                {detailTarget.evidences && detailTarget.evidences.length > 0 ? (() => {
                  const imageEvs = detailTarget.evidences.filter((ev) => !isVideoEvidence(ev));
                  const videoEvs = detailTarget.evidences.filter((ev) => isVideoEvidence(ev));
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
                              className="group relative aspect-square rounded-lg overflow-hidden border border-slate-200 block"
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={ev.url}
                                alt={ev.fileName || "Ảnh minh chứng"}
                                className="w-full h-full object-cover"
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
                                className="w-full max-h-72 object-contain bg-black"
                              />
                              <div className="flex items-center justify-between gap-2 px-3 py-1.5 bg-slate-50 border-t border-slate-200 text-xs text-slate-600">
                                <span className="truncate font-medium">
                                  {ev.fileName || "Video minh chứng"}
                                </span>
                                <a
                                  href={ev.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-slate-800 hover:underline shrink-0"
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
                  <p className="text-xs text-slate-400">Không có minh chứng đính kèm.</p>
                )}
              </div>

              {/* Admin UC10 Review panel if REQUESTED */}
              {detailTarget.status === "REQUESTED" && (
                <div className="p-4 rounded-xl border-2 border-slate-200 bg-slate-50 space-y-3">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="size-4 text-slate-900" />
                    <h3 className="text-sm font-bold text-slate-900">Xét duyệt yêu cầu (UC10)</h3>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <Textarea
                      value={reviewInstruction}
                      onChange={(e) => setReviewInstruction(e.target.value)}
                      placeholder="Hướng dẫn cho khách (bắt buộc khi yêu cầu bổ sung minh chứng)..."
                      rows={2}
                    />
                    <Textarea
                      value={reviewInternalNote}
                      onChange={(e) => setReviewInternalNote(e.target.value)}
                      placeholder="Ghi chú nội bộ (ẩn khỏi khách hàng)..."
                      rows={2}
                    />
                  </div>
                  <Input
                    value={reviewRejectReason}
                    onChange={(e) => setReviewRejectReason(e.target.value)}
                    placeholder="Lý do từ chối (nếu từ chối)..."
                  />
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      disabled={actingId === detailTarget.id}
                      onClick={() => void handleAdminReview("APPROVE")}
                      className="bg-blue-600 hover:bg-blue-700 text-white text-xs"
                    >
                      <CheckCircle2 className="size-3.5 mr-1" />
                      Chấp thuận
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={actingId === detailTarget.id}
                      onClick={() => void handleAdminReview("REQUEST_MORE_INFO")}
                      className="border-orange-300 text-orange-700 hover:bg-orange-50 text-xs"
                    >
                      <MessageSquareWarning className="size-3.5 mr-1" />
                      Yêu cầu bổ sung minh chứng
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      disabled={actingId === detailTarget.id}
                      onClick={() => void handleAdminReview("REJECT")}
                      className="text-xs"
                    >
                      <XCircle className="size-3.5 mr-1" />
                      Từ chối
                    </Button>
                  </div>
                </div>
              )}

              {/* Chronological Histories */}
              <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
                <p className="text-xs font-semibold text-slate-500 uppercase">Lịch sử xử lý & đối soát</p>
                {detailTarget.histories && detailTarget.histories.length > 0 ? (
                  <div className="space-y-3 border-l-2 border-slate-200 pl-4 ml-1">
                    {detailTarget.histories.map((h) => (
                      <div key={h.id} className="relative">
                        <span className="absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full bg-slate-900 border-2 border-white" />
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-semibold text-slate-900">{h.action}</span>
                          {h.actorName && (
                            <span className="text-slate-500">
                              bởi {h.actorName} ({h.actorRole})
                            </span>
                          )}
                          <span className="text-slate-400 ml-auto">
                            {formatDateTime(h.createdAt)}
                          </span>
                        </div>
                        {h.note && <p className="text-xs text-slate-700 mt-1">{h.note}</p>}
                        {h.internalNote && (
                          <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded px-2 py-1 mt-1">
                            <span className="font-semibold">Nội bộ:</span> {h.internalNote}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">Chưa có bản ghi lịch sử.</p>
                )}
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* UC12 Execute Refund Dialog */}
      <Dialog
        open={!!executeTarget}
        onOpenChange={(open) => {
          if (!open && !executing) setExecuteTarget(null);
        }}
      >
        <DialogContent className="max-w-lg font-vietnam">
          <DialogHeader>
            <DialogTitle>Thực thi hoàn tiền #RF-{executeTarget?.id} (UC12)</DialogTitle>
            <DialogDescription>
              Kiểm tra hạn mức, hỗ trợ hoàn toàn phần hoặc một phần qua ZaloPay API (/v2/refund) hoặc xác nhận thủ công.
            </DialogDescription>
          </DialogHeader>

          {executeTarget && (
            <div className="space-y-4 py-2">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                <p>
                  Đơn / Booking:{" "}
                  <span className="font-semibold text-slate-900">
                    {executeTarget.orderCode || executeTarget.bookingCode}
                  </span>
                </p>
                <p>
                  Kênh thanh toán gốc:{" "}
                  <span className="font-semibold text-slate-900">
                    {executeTarget.paymentMethod || "ZALOPAY"}
                  </span>
                </p>
                <p>
                  Hạn mức tối đa được hoàn:{" "}
                  <span className="font-bold text-rose-700">
                    {formatCurrency(executeTarget.maxRefundableAmount ?? executeTarget.amount ?? 0)}
                  </span>
                </p>
                <p>
                  {isExecutePayPal ? "Mã capture PayPal:" : "Mã giao dịch gốc (zp_trans_id):"}{" "}
                  <span className="font-mono font-semibold text-slate-800">
                    {executeTarget.paymentTransactionId || "Không có"}
                  </span>
                </p>
              </div>

              {!isExecutePayPal && (
                executeTarget.bankAccountNumber ? (
                  <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs flex flex-wrap items-center justify-between gap-2">
                    <div className="space-y-0.5 text-emerald-950">
                      <p className="font-semibold uppercase text-[10px] text-emerald-700">
                        Tài khoản ngân hàng nhận hoàn tiền
                      </p>
                      <p>Ngân hàng: <strong>{executeTarget.bankName}</strong></p>
                      <p>Số TK: <strong className="font-mono">{executeTarget.bankAccountNumber}</strong></p>
                      <p>Chủ TK: <strong>{executeTarget.bankAccountHolder}</strong></p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs bg-white border-emerald-300 text-emerald-800"
                      onClick={() => void handleCopyText(executeTarget.bankAccountNumber || "", "số tài khoản")}
                    >
                      <Copy className="size-3.5 mr-1" /> Copy STK
                    </Button>
                  </div>
                ) : (
                  <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex gap-2">
                    <AlertCircle className="size-4 shrink-0 mt-0.5 text-amber-600" />
                    <span>
                      Khách chưa cung cấp thông tin tài khoản ngân hàng cho đơn ZaloPay này. Hãy nhắc khách bổ sung trong mục <strong>Theo dõi tiến trình</strong> trước khi chuyển khoản.
                    </span>
                  </div>
                )
              )}

              {executeTarget.status === "FAILED" && (
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex gap-2">
                  <AlertCircle className="size-4 shrink-0 mt-0.5 text-amber-600" />
                  <span>
                    Lần gọi cổng thanh toán trước đó thất bại. Bạn có thể thử lại qua API hoặc chọn <strong>Hoàn tiền thủ công</strong>.
                  </span>
                </div>
              )}

              {!isReturnReady && (
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800 flex gap-2">
                  <AlertCircle className="size-4 shrink-0 mt-0.5" />
                  <span>
                    Yêu cầu trả hàng chưa đạt trạng thái Sẵn sàng hoàn tiền (READY_FOR_REFUND). Brand Staff cần xác nhận đã nhận và kiểm tra hàng trước.
                  </span>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  Số tiền hoàn (VND) — hỗ trợ hoàn một phần
                </label>
                <Input
                  type="number"
                  min={1}
                  max={Number(executeTarget.maxRefundableAmount ?? executeTarget.amount ?? 0) || undefined}
                  value={executeAmount}
                  onChange={(e) => setExecuteAmount(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  Ghi chú giải ngân (tùy chọn)
                </label>
                <Textarea
                  value={executeNote}
                  onChange={(e) => setExecuteNote(e.target.value)}
                  placeholder={
                    isExecutePayPal
                      ? "Ví dụ: Hoàn tiền tự động qua PayPal Sandbox API..."
                      : "Ví dụ: Đã chuyển khoản ngân hàng hoàn tiền cho khách (mã UNC...)"
                  }
                  rows={2}
                />
              </div>

              {!isExecutePayPal && (
                <p className="text-xs text-slate-500">
                  * ZaloPay Sandbox công khai (<code>app_id=2554</code>) chặn API <code>/v2/refund</code> (403) nếu chưa ký hợp đồng doanh nghiệp. Vui lòng chuyển khoản theo STK phía trên rồi bấm <strong>Hoàn tiền thủ công</strong>.
                </p>
              )}
            </div>
          )}

          <DialogFooter className="flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => setExecuteTarget(null)}
              disabled={executing}
            >
              Đóng
            </Button>
            {isExecutePayPal ? (
              <>
                <Button
                  variant="outline"
                  disabled={executing || !isReturnReady}
                  onClick={() => void handleExecuteRefund(true)}
                  className="border-emerald-300 text-emerald-700 hover:bg-emerald-50"
                >
                  {executing ? <Loader2 className="size-4 mr-1.5 animate-spin" /> : <CheckCircle2 className="size-4 mr-1.5" />}
                  Hoàn tiền thủ công
                </Button>
                <Button
                  disabled={executing || !isReturnReady || !canUsePayPalApi}
                  onClick={() => void handleExecuteRefund(false)}
                  className="bg-[#0070ba] hover:bg-[#005ea6] text-white"
                >
                  {executing ? <Loader2 className="size-4 mr-1.5 animate-spin" /> : <CreditCard className="size-4 mr-1.5" />}
                  Hoàn tiền qua PayPal API
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="outline"
                  disabled={executing || !isReturnReady || !canUseZaloPayApi}
                  onClick={() => void handleExecuteRefund(false)}
                  className="border-slate-300 text-slate-700 hover:bg-slate-50"
                >
                  {executing ? <Loader2 className="size-4 mr-1.5 animate-spin" /> : <CreditCard className="size-4 mr-1.5" />}
                  Thử ZaloPay API
                </Button>
                <Button
                  disabled={executing || !isReturnReady}
                  onClick={() => void handleExecuteRefund(true)}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  {executing ? <Loader2 className="size-4 mr-1.5 animate-spin" /> : <CheckCircle2 className="size-4 mr-1.5" />}
                  Hoàn tiền thủ công (đã chuyển khoản)
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
