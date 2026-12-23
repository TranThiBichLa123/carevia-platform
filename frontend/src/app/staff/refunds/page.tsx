"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  FileImage,
  Loader2,
  MessageSquareWarning,
  PackageCheck,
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
  type BackofficeReturnProgressStep,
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
  PROCESSING: "Đang hoàn tiền",
  SUCCESS: "Đã hoàn tiền",
  FAILED: "Từ chối / Lỗi",
  CANCELLED: "Khách đã hủy YC",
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

const NEXT_PROGRESS_ACTIONS: Partial<
  Record<
    BackofficeReturnProgressStep,
    { nextStep: BackofficeReturnProgressStep; label: string }
  >
> = {
  APPROVED_WAITING_RETURN: {
    nextStep: "ITEM_RECEIVED",
    label: "Xác nhận đã nhận hàng trả",
  },
  ITEM_RECEIVED: {
    nextStep: "INSPECTING",
    label: "Chuyển sang kiểm tra hàng",
  },
  INSPECTING: {
    nextStep: "READY_FOR_REFUND",
    label: "Đạt yêu cầu — Sẵn sàng hoàn tiền",
  },
};

function StaffRefundsPageContent() {
  const { authUser, isAuthenticated } = useUserStore();
  const router = useRouter();
  const searchParams = useSearchParams();
  const refundIdParam = searchParams.get("refundId");
  const handledRefundIdRef = useRef<number | null>(null);
  const [refunds, setRefunds] = useState<BackofficeRefund[]>([]);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  // Detail / Review (UC10) / Progress (UC11) Dialog State
  const [activeDetail, setActiveDetail] = useState<BackofficeRefund | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [instructionInput, setInstructionInput] = useState("");
  const [reasonInput, setReasonInput] = useState("");
  const [internalNoteInput, setInternalNoteInput] = useState("");
  const [progressNoteInput, setProgressNoteInput] = useState("");

  const loadRefunds = useCallback(async () => {
    try {
      setLoading(true);
      const data = await backofficeApi.getStaffRefunds();
      setRefunds(Array.isArray(data) ? data : []);
    } catch (error) {
      toast.error(
        getBackofficeErrorMessage(error, "Không thể tải danh sách trả hàng & hoàn tiền.")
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

  const openDetailById = useCallback(
    async (refundId: number) => {
      setInstructionInput("");
      setReasonInput("");
      setInternalNoteInput("");
      setProgressNoteInput("");
      try {
        setDetailLoading(true);
        const fresh = await backofficeApi.getRefundDetail(refundId);
        setActiveDetail(fresh);
        setInstructionInput(fresh.reviewInstruction || "");
        setInternalNoteInput(fresh.internalNote || "");
      } catch (error) {
        setActiveDetail(null);
        toast.error(getBackofficeErrorMessage(error, "Không thể tải chi tiết yêu cầu."));
        router.replace("/staff/refunds", { scroll: false });
      } finally {
        setDetailLoading(false);
      }
    },
    [router]
  );

  useEffect(() => {
    if (!isAuthenticated || authUser?.role !== "STAFF") return;
    if (!refundIdParam) {
      handledRefundIdRef.current = null;
      return;
    }
    const parsedId = Number(refundIdParam);
    if (!Number.isInteger(parsedId) || parsedId <= 0) {
      return;
    }
    if (handledRefundIdRef.current === parsedId) {
      return;
    }
    handledRefundIdRef.current = parsedId;
    void openDetailById(parsedId);
  }, [isAuthenticated, authUser?.role, refundIdParam, openDetailById]);

  const openDetailModal = async (refund: BackofficeRefund) => {
    setActiveDetail(refund);
    setInstructionInput(refund.reviewInstruction || "");
    setReasonInput("");
    setInternalNoteInput(refund.internalNote || "");
    setProgressNoteInput("");
    try {
      setDetailLoading(true);
      const fresh = await backofficeApi.getRefundDetail(refund.id);
      setActiveDetail(fresh);
      setInstructionInput(fresh.reviewInstruction || "");
      setInternalNoteInput(fresh.internalNote || "");
    } catch (error) {
      toast.error(getBackofficeErrorMessage(error, "Không thể tải chi tiết yêu cầu."));
    } finally {
      setDetailLoading(false);
    }
  };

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
        (r.itemSummary || "").toLowerCase().includes(q)
      );
    });
  }, [refunds, statusFilter, typeFilter, searchQuery]);

  const stats = useMemo(() => {
    return {
      requested: refunds.filter((r) => r.status === "REQUESTED").length,
      inProgress: refunds.filter(
        (r) =>
          r.status === "APPROVED" &&
          r.refundType === "ORDER_RETURN" &&
          r.returnProgress !== "READY_FOR_REFUND"
      ).length,
      readyOrProcessing: refunds.filter(
        (r) =>
          r.status === "PROCESSING" ||
          (r.status === "APPROVED" &&
            (r.refundType !== "ORDER_RETURN" || r.returnProgress === "READY_FOR_REFUND"))
      ).length,
      success: refunds.filter((r) => r.status === "SUCCESS").length,
    };
  }, [refunds]);

  // UC10: Review actions (APPROVE | REQUEST_MORE_INFO | REJECT)
  const handleReviewDecision = async (
    decision: "APPROVE" | "REQUEST_MORE_INFO" | "REJECT"
  ) => {
    if (!activeDetail) return;
    if (decision === "REQUEST_MORE_INFO" && !instructionInput.trim()) {
      toast.error("Vui lòng nhập nội dung yêu cầu bổ sung minh chứng cho khách hàng.");
      return;
    }
    if (decision === "REJECT" && !reasonInput.trim()) {
      toast.error("Vui lòng nhập lý do từ chối yêu cầu.");
      return;
    }

    try {
      setActing(true);
      const updated = await backofficeApi.reviewRefund(activeDetail.id, {
        decision,
        instruction: instructionInput.trim() || undefined,
        reason: reasonInput.trim() || undefined,
        internalNote: internalNoteInput.trim() || undefined,
      });
      setActiveDetail(updated);
      setReasonInput("");
      const msg =
        decision === "APPROVE"
          ? "Đã phê duyệt yêu cầu đổi trả / hoàn tiền."
          : decision === "REQUEST_MORE_INFO"
          ? "Đã gửi yêu cầu bổ sung minh chứng tới khách hàng."
          : "Đã từ chối yêu cầu.";
      toast.success(msg);
      await loadRefunds();
    } catch (error) {
      toast.error(getBackofficeErrorMessage(error, "Không thể xét duyệt yêu cầu."));
    } finally {
      setActing(false);
    }
  };

  // UC11: Forward-only return progress update
  const handleUpdateProgress = async (nextStep?: BackofficeReturnProgressStep) => {
    if (!activeDetail) return;
    if (nextStep === "REJECTED" && !progressNoteInput.trim()) {
      toast.error("Vui lòng nhập lý do hàng hoàn trả không đạt điều kiện.");
      return;
    }
    if (!nextStep && !progressNoteInput.trim() && !internalNoteInput.trim()) {
      toast.error("Vui lòng nhập ghi chú tiến trình hoặc ghi chú nội bộ.");
      return;
    }

    try {
      setActing(true);
      const updated = await backofficeApi.updateReturnProgress(activeDetail.id, {
        step: nextStep,
        note: progressNoteInput.trim() || undefined,
        internalNote: internalNoteInput.trim() || undefined,
      });
      setActiveDetail(updated);
      setProgressNoteInput("");
      toast.success(
        nextStep
          ? `Đã cập nhật tiến trình sang: ${
              RETURN_PROGRESS_CONFIG[nextStep as ReturnProgressStep]?.label || nextStep
            }`
          : "Đã lưu ghi chú tiến trình xử lý."
      );
      await loadRefunds();
    } catch (error) {
      toast.error(
        getBackofficeErrorMessage(error, "Không thể cập nhật tiến trình đổi trả.")
      );
    } finally {
      setActing(false);
    }
  };

  if (!isAuthenticated || authUser?.role !== "STAFF") {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-sm text-muted-foreground">
        Chỉ Brand Staff mới có quyền truy cập trang này.
      </div>
    );
  }

  const nextAction =
    activeDetail?.returnProgress && NEXT_PROGRESS_ACTIONS[activeDetail.returnProgress];

  return (
    <div className="space-y-6 font-vietnam">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Trả hàng & Hoàn tiền</h1>
          <p className="text-sm text-muted-foreground">
            Xét duyệt yêu cầu (UC10), kiểm tra minh chứng (UC06) và cập nhật tiến trình nhận/kiểm tra hàng trả (UC11) thuộc thương hiệu.
          </p>
        </div>

        <button
          onClick={() => void loadRefunds()}
          disabled={loading}
          className="group relative h-9.5 shrink-0 overflow-hidden rounded-md border border-gray-100 bg-white px-4 text-[13px] font-medium whitespace-nowrap text-gray-700 shadow-sm transition-all duration-500 hover:border-staff-primary active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 self-start md:self-auto"
        >
          <span className="absolute inset-y-0 left-0 w-0 bg-staff-primary transition-all duration-500 ease-out group-hover:w-full" />
          <div className="relative z-10 flex items-center justify-center text-gray-700 transition-colors duration-500 group-hover:text-white">
            <RefreshCw
              className={`mr-2 h-3.5 w-3.5 text-gray-400 group-hover:text-white ${loading ? "animate-spin" : ""}`}
            />
            <span>Làm mới</span>
          </div>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader>
            <CardDescription>Chờ xét duyệt (UC10)</CardDescription>
            <CardTitle className="flex items-center gap-3 text-3xl">
              <Clock className="size-6 text-amber-500" />
              {stats.requested}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Đang nhận / kiểm tra hàng (UC11)</CardDescription>
            <CardTitle className="flex items-center gap-3 text-3xl">
              <PackageCheck className="size-6 text-indigo-600" />
              {stats.inProgress}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Chờ Admin hoàn tiền</CardDescription>
            <CardTitle className="flex items-center gap-3 text-3xl">
              <RotateCcw className="size-6 text-sky-600" />
              {stats.readyOrProcessing}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Đã hoàn tiền thành công</CardDescription>
            <CardTitle className="flex items-center gap-3 text-3xl">
              <CheckCircle2 className="size-6 text-emerald-500" />
              {stats.success}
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
                placeholder="Tìm mã đơn, mã booking, sản phẩm, khách hàng..."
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
            {(["ALL", "REQUESTED", "APPROVED", "PROCESSING", "SUCCESS", "FAILED", "CANCELLED"] as StatusFilter[]).map(
              (s) => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors ${
                    statusFilter === s
                      ? "bg-[#052962] text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {s === "ALL" ? "Tất cả trạng thái" : STATUS_LABELS[s]}
                </button>
              )
            )}
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardHeader>
          <CardTitle>Danh sách yêu cầu hoàn/trả thuộc brand</CardTitle>
          <CardDescription>{filteredRefunds.length} yêu cầu phù hợp.</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="py-16 text-center text-sm text-muted-foreground">
              Đang tải dữ liệu...
            </div>
          ) : filteredRefunds.length === 0 ? (
            <div className="rounded-2xl border border-dashed px-6 py-16 text-center text-sm text-muted-foreground">
              Không có yêu cầu hoàn tiền / trả hàng nào.
            </div>
          ) : (
            <div className="w-full overflow-hidden rounded-lg border border-[#DCDCDC] bg-white">
              <div className="overflow-x-auto">
                <Table className="w-full border-collapse bg-white text-[#111111]">
                  <TableHeader className="bg-[#052962] text-white">
                    <TableRow className="border-none hover:bg-[#052962]">
                      <TableHead className="h-10 text-xs font-bold uppercase tracking-wider text-[#FFE500] pl-4">
                        Mã YC
                      </TableHead>
                      <TableHead className="h-10 text-xs font-bold uppercase tracking-wider text-white/90">
                        Loại & Minh chứng
                      </TableHead>
                      <TableHead className="h-10 text-xs font-bold uppercase tracking-wider text-white/90">
                        Đơn / Booking
                      </TableHead>
                      <TableHead className="h-10 text-xs font-bold uppercase tracking-wider text-white/90">
                        Khách hàng
                      </TableHead>
                      <TableHead className="h-10 text-xs font-bold uppercase tracking-wider text-white/90">
                        Số tiền
                      </TableHead>
                      <TableHead className="h-10 text-xs font-bold uppercase tracking-wider text-white/90">
                        Tiến trình & Trạng thái
                      </TableHead>
                      <TableHead className="h-10 text-xs font-bold uppercase tracking-wider text-[#FFE500] pr-4 text-right">
                        Thao tác
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredRefunds.map((refund) => {
                      const progressCfg = refund.returnProgress
                        ? RETURN_PROGRESS_CONFIG[refund.returnProgress as ReturnProgressStep]
                        : null;
                      const evidenceSummaryText = formatEvidenceSummaryText(refund.evidences || []);
                      return (
                        <TableRow
                          key={refund.id}
                          className="border-b border-[#DCDCDC] hover:bg-[#F6F6F6]"
                        >
                          <TableCell className="py-4 pl-4 font-mono text-xs font-bold text-[#052962]">
                            #RF-{refund.id}
                            <div className="text-[11px] font-sans font-normal text-slate-500 mt-0.5">
                              {formatDateTime(refund.requestedAt)}
                            </div>
                          </TableCell>
                          <TableCell className="py-4 space-y-1">
                            <Badge variant="outline" className="text-xs">
                              {TYPE_LABELS[refund.refundType] || refund.refundType}
                            </Badge>
                            {evidenceSummaryText && (
                              <div className="flex items-center gap-1 text-[11px] text-sky-700 font-medium">
                                <FileImage className="size-3.5" />
                                {evidenceSummaryText}
                              </div>
                            )}
                          </TableCell>
                          <TableCell className="py-4">
                            <div className="font-bold text-sm text-[#052962]">
                              {refund.orderCode || refund.bookingCode || "-"}
                            </div>
                            {refund.itemSummary && (
                              <div className="max-w-52 truncate text-xs text-slate-500 mt-0.5">
                                {refund.itemSummary}
                              </div>
                            )}
                          </TableCell>
                          <TableCell className="py-4 text-sm">
                            <div className="font-medium text-slate-800">
                              {refund.customerName || `Account #${refund.accountId ?? "-"}`}
                            </div>
                            {refund.customerEmail && (
                              <div className="text-xs text-slate-500">{refund.customerEmail}</div>
                            )}
                          </TableCell>
                          <TableCell className="py-4 font-bold text-sm text-[#C70000]">
                            {formatCurrency(refund.amount || 0)}
                          </TableCell>
                          <TableCell className="py-4 space-y-1">
                            <Badge
                              variant="outline"
                              className={`text-xs border ${STATUS_BADGE_CLASS[refund.status]}`}
                            >
                              {STATUS_LABELS[refund.status] || refund.status}
                            </Badge>
                            {progressCfg && (
                              <div>
                                <Badge
                                  variant="outline"
                                  className={`text-[11px] border ${progressCfg.color}`}
                                >
                                  {progressCfg.label}
                                </Badge>
                              </div>
                            )}
                          </TableCell>
                          <TableCell className="py-4 pr-4 text-right">
                            <div className="flex flex-wrap justify-end gap-1.5">
                              {refund.orderId && (
                                <Button
                                  asChild
                                  variant="outline"
                                  size="sm"
                                  className="rounded-lg border-slate-300 text-slate-700 text-xs h-7 px-2.5"
                                >
                                  <Link href={`/staff/orders/${refund.orderId}`}>Xem đơn</Link>
                                </Button>
                              )}
                              <Button
                                size="sm"
                                onClick={() => void openDetailModal(refund)}
                                className="rounded-lg bg-[#052962] hover:bg-[#031F4B] text-white text-xs font-bold h-7 px-2.5"
                              >
                                <Eye className="size-3.5 mr-1" />
                                Chi tiết & Xử lý
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* UC10 + UC11 Detail, Review & Return Progress Dialog */}
      <Dialog
        open={!!activeDetail || detailLoading}
        onOpenChange={(open) => {
          if (!open && !acting) {
            setActiveDetail(null);
            setDetailLoading(false);
            if (refundIdParam) {
              handledRefundIdRef.current = null;
              router.replace("/staff/refunds", { scroll: false });
            }
          }
        }}
      >
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto font-vietnam">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg">
              Xử lý yêu cầu #RF-{activeDetail?.id}
              {activeDetail?.orderCode && (
                <Badge variant="outline" className="font-mono text-xs">
                  {activeDetail.orderCode}
                </Badge>
              )}
            </DialogTitle>
            <DialogDescription>
              Xét duyệt điều kiện đổi trả (UC10) và cập nhật tiến trình nhận/kiểm tra hàng trả (UC11). Việc giải ngân hoàn tiền do Platform Admin thực hiện.
            </DialogDescription>
          </DialogHeader>

          {detailLoading && !activeDetail ? (
            <div className="flex justify-center py-12">
              <Loader2 className="size-6 animate-spin text-[#052962]" />
            </div>
          ) : activeDetail ? (
            <div className="space-y-5">
              {/* Order & Payment Verification Block */}
           <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
  {/* Cột 1: Khách hàng & Sản phẩm */}
  <div className="min-w-0">
    <p className="text-slate-400 uppercase font-semibold text-[10px] line-clamp-1">
      Khách hàng & Sản phẩm
    </p>
    <p
      className="font-semibold text-slate-900 text-sm mt-1 truncate"
      title={activeDetail.customerName || `Account #${activeDetail.accountId}`}
    >
      {activeDetail.customerName || `Account #${activeDetail.accountId}`}
    </p>
    <p className="text-slate-500 mt-0.5 break-words line-clamp-2">
      {activeDetail.itemSummary || "-"}
    </p>
  </div>

  {/* Cột 2: Xác minh thanh toán */}
  <div className="min-w-0">
    <p className="text-slate-400 uppercase font-semibold text-[10px] line-clamp-1">
      Xác minh thanh toán
    </p>
    <p className="font-bold text-[#C70000] text-sm mt-1">
      {formatCurrency(activeDetail.amount || 0)}
    </p>
    <p className="text-slate-600 mt-0.5 break-words leading-relaxed">
      TT đơn: <span className="font-medium">{activeDetail.orderStatus || "-"}</span> · Thanh toán:{" "}
      <span className="font-medium">{activeDetail.paymentStatus || "-"}</span>
    </p>
    {activeDetail.paymentTransactionId && (
      <p
        className="text-slate-500 font-mono mt-0.5 truncate"
        title={activeDetail.paymentTransactionId}
      >
        GD: {activeDetail.paymentTransactionId}
      </p>
    )}
  </div>

  {/* Cột 3: Trạng thái hiện tại */}
  <div className="min-w-0">
    <p className="text-slate-400 uppercase font-semibold text-[10px] line-clamp-1">
      Trạng thái hiện tại
    </p>
    <div className="flex flex-col items-start gap-1.5 mt-1.5">
      <Badge
        variant="outline"
        className={`max-w-full whitespace-normal text-left h-auto py-0.5 px-2 leading-snug text-[11px] border ${STATUS_BADGE_CLASS[activeDetail.status]}`}
      >
        {STATUS_LABELS[activeDetail.status]}
      </Badge>
      {activeDetail.returnProgress && (
        <Badge
          variant="outline"
          className={`max-w-full whitespace-normal text-left h-auto py-0.5 px-2 leading-snug text-[11px] border ${
            RETURN_PROGRESS_CONFIG[activeDetail.returnProgress as ReturnProgressStep]?.color || ""
          }`}
        >
          {RETURN_PROGRESS_CONFIG[activeDetail.returnProgress as ReturnProgressStep]?.label ||
            activeDetail.returnProgress}
        </Badge>
      )}
    </div>
  </div>
</div>


              {/* Reason & Evidences */}
              <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase">Lý do khách hàng gửi</p>
                  <p className="text-sm text-slate-800 mt-1">
                    {activeDetail.reasonDetail || activeDetail.reasonCode || "-"}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase mb-2">
                    Minh chứng đính kèm (
                    {activeDetail.evidences && activeDetail.evidences.length > 0
                      ? formatEvidenceSummaryText(activeDetail.evidences)
                      : "0"}
                    )
                  </p>
                  {activeDetail.evidences && activeDetail.evidences.length > 0 ? (() => {
                    const imageEvs = activeDetail.evidences.filter((ev) => !isVideoEvidence(ev));
                    const videoEvs = activeDetail.evidences.filter((ev) => isVideoEvidence(ev));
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
                                    className="inline-flex items-center gap-1 text-[#052962] hover:underline shrink-0"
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
                    <p className="text-xs text-slate-400">Khách hàng chưa đính kèm minh chứng.</p>
                  )}
                </div>
              </div>

              {/* UC10: Review Panel (when REQUESTED) */}
              {activeDetail.status === "REQUESTED" && (
                <div className="p-4 rounded-xl border-2 border-[#052962]/20 bg-blue-50/30 space-y-3">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="size-4 text-[#052962]" />
                    <h3 className="text-sm font-bold text-[#052962]">
                      Xét duyệt yêu cầu đổi trả / hoàn tiền (UC10)
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-700">
                        Hướng dẫn gửi cho khách (bắt buộc khi yêu cầu bổ sung)
                      </label>
                      <Textarea
                        value={instructionInput}
                        onChange={(e) => setInstructionInput(e.target.value)}
                        placeholder="Ví dụ: Vui lòng gửi trả thiết bị về địa chỉ chi nhánh... hoặc bổ sung ảnh tem niêm phong..."
                        rows={3}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-700">
                        Ghi chú nội bộ (ẩn khỏi khách hàng)
                      </label>
                      <Textarea
                        value={internalNoteInput}
                        onChange={(e) => setInternalNoteInput(e.target.value)}
                        placeholder="Ghi chú kiểm tra nội bộ cho đội ngũ Staff/Admin..."
                        rows={3}
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-700">
                      Lý do từ chối (chỉ cần nhập khi chọn Từ chối)
                    </label>
                    <Input
                      value={reasonInput}
                      onChange={(e) => setReasonInput(e.target.value)}
                      placeholder="Ví dụ: Sản phẩm thiếu phụ kiện, không thuộc điều kiện đổi trả 7 ngày..."
                    />
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button
                      size="sm"
                      disabled={acting}
                      onClick={() => void handleReviewDecision("APPROVE")}
                      className="bg-[#052962] hover:bg-[#031F4B] text-white text-xs"
                    >
                      <CheckCircle2 className="size-3.5 mr-1.5" />
                      Chấp thuận yêu cầu
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={acting}
                      onClick={() => void handleReviewDecision("REQUEST_MORE_INFO")}
                      className="border-orange-300 text-orange-700 hover:bg-orange-50 text-xs"
                    >
                      <MessageSquareWarning className="size-3.5 mr-1.5" />
                      Yêu cầu bổ sung minh chứng
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      disabled={acting}
                      onClick={() => void handleReviewDecision("REJECT")}
                      className="text-xs"
                    >
                      <XCircle className="size-3.5 mr-1.5" />
                      Từ chối yêu cầu
                    </Button>
                  </div>
                </div>
              )}

              {/* UC11: Return Progress Panel (when ORDER_RETURN & APPROVED) */}
              {activeDetail.status === "APPROVED" && activeDetail.refundType === "ORDER_RETURN" && (
                <div className="p-4 rounded-xl border-2 border-indigo-200 bg-indigo-50/40 space-y-3">
                  <div className="flex items-center gap-2">
                    <PackageCheck className="size-4 text-indigo-700" />
                    <h3 className="text-sm font-bold text-indigo-900">
                      Cập nhật tiến trình nhận & kiểm tra hàng trả (UC11)
                    </h3>
                  </div>

                  {activeDetail.returnProgress === "READY_FOR_REFUND" ? (
                    <div className="p-3 rounded-lg bg-teal-50 border border-teal-200 text-xs text-teal-800 flex items-center gap-2">
                      <CheckCircle2 className="size-4 shrink-0 text-teal-600" />
                      <span>
                        Hàng trả đã qua kiểm tra và đạt điều kiện hoàn tiền (READY_FOR_REFUND). Yêu cầu đang chờ Platform Admin thực hiện hoàn tiền (UC12).
                      </span>
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-xs font-medium text-slate-700">
                            Ghi chú tiến trình (hiển thị cho khách / bắt buộc nếu từ chối)
                          </label>
                          <Textarea
                            value={progressNoteInput}
                            onChange={(e) => setProgressNoteInput(e.target.value)}
                            placeholder="Ví dụ: Đã nhận kiện hàng nguyên vẹn, đang kiểm tra nguồn và phụ kiện..."
                            rows={2}
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-medium text-slate-700">
                            Ghi chú nội bộ (ẩn khỏi khách)
                          </label>
                          <Textarea
                            value={internalNoteInput}
                            onChange={(e) => setInternalNoteInput(e.target.value)}
                            placeholder="Ghi chú kỹ thuật nội bộ..."
                            rows={2}
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {nextAction && (
                          <Button
                            size="sm"
                            disabled={acting}
                            onClick={() => void handleUpdateProgress(nextAction.nextStep)}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs"
                          >
                            <CheckCircle2 className="size-3.5 mr-1.5" />
                            {nextAction.label}
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={acting}
                          onClick={() => void handleUpdateProgress(undefined)}
                          className="text-xs"
                        >
                          Lưu ghi chú (không đổi bước)
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          disabled={acting}
                          onClick={() => void handleUpdateProgress("REJECTED")}
                          className="text-xs"
                        >
                          <AlertCircle className="size-3.5 mr-1.5" />
                          Không đạt — Từ chối trả hàng
                        </Button>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Chronological History Timeline (including internalNote for Staff) */}
              <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
                <p className="text-xs font-semibold text-slate-500 uppercase">Lịch sử xử lý</p>
                {activeDetail.histories && activeDetail.histories.length > 0 ? (
                  <div className="space-y-3 border-l-2 border-slate-200 pl-4 ml-1">
                    {activeDetail.histories.map((h) => (
                      <div key={h.id} className="relative">
                        <span className="absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full bg-[#052962] border-2 border-white" />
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
                            <span className="font-semibold">Ghi chú nội bộ:</span> {h.internalNote}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">Chưa có lịch sử xử lý.</p>
                )}
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function StaffRefundsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Loader2 className="size-6 animate-spin text-[#052962]" />
        </div>
      }
    >
      <StaffRefundsPageContent />
    </Suspense>
  );
}
