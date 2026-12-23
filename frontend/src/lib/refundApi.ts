import apiClient from "@/services/apiClient";

export type RefundStatus = 'REQUESTED' | 'APPROVED' | 'PROCESSING' | 'SUCCESS' | 'FAILED' | 'CANCELLED';
export type RefundType = 'ORDER_CANCEL' | 'BOOKING_CANCEL' | 'ORDER_RETURN';
export type ReturnProgressStep =
  | 'NONE'
  | 'PENDING_REVIEW'
  | 'NEED_MORE_INFO'
  | 'APPROVED_WAITING_RETURN'
  | 'ITEM_RECEIVED'
  | 'INSPECTING'
  | 'READY_FOR_REFUND'
  | 'COMPLETED'
  | 'REJECTED'
  | 'CANCELLED';

export interface RefundEvidence {
  id: number;
  url: string;
  fileName?: string;
  contentType?: string;
  fileSize?: number;
  isDraft?: boolean;
  createdAt: string;
}

export interface RefundHistory {
  id: number;
  action: string;
  fromStatus?: string;
  toStatus?: string;
  returnProgressStep?: string;
  note?: string;
  internalNote?: string;
  actorName?: string;
  actorRole?: string;
  createdAt: string;
}

export interface RefundBankInfo {
  bankName: string;
  bankAccountNumber: string;
  bankAccountHolder: string;
}

export interface Refund {
  id: number;
  refundType: RefundType;
  orderId?: number;
  orderCode?: string;
  orderStatus?: string;
  paymentStatus?: string;
  bookingId?: number;
  bookingCode?: string;
  amount: number;
  refundedAmount?: number;
  maxRefundableAmount?: number;
  reasonCode: string;
  reasonDetail?: string;
  status: RefundStatus;
  returnProgress?: ReturnProgressStep;
  reviewInstruction?: string;
  internalNote?: string;
  policyApplied?: string;
  externalRefundId?: string;
  requestedAt: string;
  processedAt?: string;
  accountId?: number;
  customerName?: string;
  customerEmail?: string;
  brandId?: number;
  brandName?: string;
  itemSummary?: string;
  paymentMethod?: string;
  paymentTransactionId?: string;
  bankName?: string;
  bankAccountNumber?: string;
  bankAccountHolder?: string;
  processedByAdminName?: string;
  evidences?: RefundEvidence[];
  histories?: RefundHistory[];
}

export const RETURN_PROGRESS_CONFIG: Record<
  ReturnProgressStep,
  { label: string; color: string }
> = {
  NONE: { label: "Chưa áp dụng", color: "bg-slate-100 text-slate-600 border-slate-200" },
  PENDING_REVIEW: { label: "Đang chờ xét duyệt", color: "bg-amber-50 text-amber-700 border-amber-200" },
  NEED_MORE_INFO: { label: "Cần bổ sung minh chứng", color: "bg-orange-50 text-orange-700 border-orange-300" },
  APPROVED_WAITING_RETURN: { label: "Đã duyệt — Chờ gửi trả hàng", color: "bg-sky-50 text-sky-700 border-sky-200" },
  ITEM_RECEIVED: { label: "Shop đã nhận hàng trả", color: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  INSPECTING: { label: "Đang kiểm tra hàng trả", color: "bg-violet-50 text-violet-700 border-violet-200" },
  READY_FOR_REFUND: { label: "Đủ điều kiện — Sẵn sàng hoàn tiền", color: "bg-teal-50 text-teal-700 border-teal-200" },
  COMPLETED: { label: "Hoàn tất đổi trả", color: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  REJECTED: { label: "Từ chối đổi trả", color: "bg-red-50 text-red-700 border-red-200" },
  CANCELLED: { label: "Đã hủy yêu cầu", color: "bg-slate-100 text-slate-600 border-slate-200" },
};

type ApiError = {
  response?: { data?: { message?: string } };
};

const getToken = (): string | undefined => {
  if (typeof document === "undefined") return undefined;
  const cookies = document.cookie.split(";").reduce((acc, cookie) => {
    const [name, value] = cookie.trim().split("=");
    acc[name] = value;
    return acc;
  }, {} as Record<string, string>);
  return cookies.auth_token;
};

const authHeaders = () => {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

/** Get current user's refund list */
export const getMyRefunds = async (): Promise<{ success: boolean; refunds: Refund[]; message?: string }> => {
  try {
    const res = await apiClient.get("/refunds/my", { headers: authHeaders() });
    return { success: true, refunds: res.data as Refund[] };
  } catch (error) {
    const apiError = error as ApiError;
    return { success: false, refunds: [], message: apiError.response?.data?.message || "Lấy danh sách hoàn tiền thất bại" };
  }
};

/** UC07: Get single refund detail with evidences and histories */
export const getRefundDetail = async (refundId: number): Promise<{ success: boolean; refund?: Refund; message?: string }> => {
  try {
    const res = await apiClient.get(`/refunds/${refundId}`, { headers: authHeaders() });
    return { success: true, refund: res.data as Refund };
  } catch (error) {
    const apiError = error as ApiError;
    return { success: false, message: apiError.response?.data?.message || "Không thể tải chi tiết yêu cầu hoàn tiền" };
  }
};

/** Get refunds for a specific order */
export const getRefundsByOrder = async (orderId: number): Promise<{ success: boolean; refunds: Refund[]; message?: string }> => {
  try {
    const res = await apiClient.get(`/refunds/order/${orderId}`, { headers: authHeaders() });
    return { success: true, refunds: res.data as Refund[] };
  } catch (error) {
    const apiError = error as ApiError;
    return { success: false, refunds: [], message: apiError.response?.data?.message || "Lấy thông tin hoàn tiền thất bại" };
  }
};

/** Get refunds for a specific booking */
export const getRefundsByBooking = async (bookingId: number): Promise<{ success: boolean; refunds: Refund[]; message?: string }> => {
  try {
    const res = await apiClient.get(`/refunds/booking/${bookingId}`, { headers: authHeaders() });
    return { success: true, refunds: res.data as Refund[] };
  } catch (error) {
    const apiError = error as ApiError;
    return { success: false, refunds: [], message: apiError.response?.data?.message || "Lấy thông tin hoàn tiền thất bại" };
  }
};

export const RETURN_WINDOW_DAYS = 7;
export const MIN_RETURN_IMAGES = 3;
export const MAX_RETURN_IMAGES = 5;
export const MIN_RETURN_VIDEOS = 1;
export const MAX_RETURN_VIDEOS = 1;
export const MAX_EVIDENCE_FILES = MAX_RETURN_IMAGES + MAX_RETURN_VIDEOS;
export const MAX_EVIDENCE_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB
export const MAX_EVIDENCE_VIDEO_SIZE = 50 * 1024 * 1024; // 50MB

export const isVideoEvidence = (ev: {
  contentType?: string | null;
  fileName?: string | null;
  url?: string | null;
}): boolean => {
  const ct = (ev.contentType || "").trim().toLowerCase();
  if (ct.startsWith("video/")) return true;
  const target = (ev.fileName || ev.url || "").trim().toLowerCase().split("?")[0];
  return (
    target.endsWith(".mp4") ||
    target.endsWith(".mov") ||
    target.endsWith(".webm")
  );
};

export const summarizeEvidences = (
  evidences: Array<{
    contentType?: string | null;
    fileName?: string | null;
    url?: string | null;
  }> = []
) => {
  const videoCount = evidences.filter(isVideoEvidence).length;
  const imageCount = evidences.length - videoCount;
  return {
    imageCount,
    videoCount,
    meetsReturnRequirement:
      imageCount >= MIN_RETURN_IMAGES && videoCount >= MIN_RETURN_VIDEOS,
  };
};

export const formatEvidenceSummaryText = (
  evidences: Array<{
    contentType?: string | null;
    fileName?: string | null;
    url?: string | null;
  }> = []
): string => {
  const { imageCount, videoCount } = summarizeEvidences(evidences);
  const parts: string[] = [];
  if (imageCount > 0) parts.push(`${imageCount} ảnh`);
  if (videoCount > 0) parts.push(`${videoCount} video`);
  return parts.join(" · ");
};

/** UC06: Upload an image or video evidence file (draft or supplement to existing refund) */
export const uploadRefundEvidence = async (
  file: File,
  refundId?: number
): Promise<{ success: boolean; evidence?: RefundEvidence; message?: string }> => {
  try {
    const formData = new FormData();
    formData.append("file", file);
    if (refundId !== undefined) {
      formData.append("refundId", String(refundId));
    }
    const res = await apiClient.post("/refunds/evidence/upload", formData, {
      timeout: 180000, // 3 minutes for video uploads up to 50MB
      headers: {
        ...authHeaders(),
        "Content-Type": "multipart/form-data",
      },
    });
    return { success: true, evidence: res.data as RefundEvidence };
  } catch (error) {
    const apiError = error as ApiError;
    return { success: false, message: apiError.response?.data?.message || "Tải lên tệp minh chứng thất bại" };
  }
};

/** UC06: Delete an uploaded draft or pending evidence */
export const deleteRefundEvidence = async (
  evidenceId: number
): Promise<{ success: boolean; message?: string }> => {
  try {
    await apiClient.delete(`/refunds/evidence/${evidenceId}`, { headers: authHeaders() });
    return { success: true };
  } catch (error) {
    const apiError = error as ApiError;
    return { success: false, message: apiError.response?.data?.message || "Xóa minh chứng thất bại" };
  }
};

/** Request return for a completed order (supports UC06 evidenceIds & manual refund bank info) */
export const requestOrderReturn = async (
  orderId: number,
  reason: string,
  evidenceIds?: number[],
  requestedAmount?: number,
  bankInfo?: RefundBankInfo
): Promise<{ success: boolean; refund?: Refund; message?: string }> => {
  try {
    const res = await apiClient.post(
      `/refunds/order/${orderId}/return`,
      {
        reason,
        evidenceIds: evidenceIds && evidenceIds.length > 0 ? evidenceIds : undefined,
        requestedAmount,
        bankName: bankInfo?.bankName?.trim() || undefined,
        bankAccountNumber: bankInfo?.bankAccountNumber?.trim() || undefined,
        bankAccountHolder: bankInfo?.bankAccountHolder?.trim() || undefined,
      },
      { headers: authHeaders() }
    );
    return { success: true, refund: res.data as Refund };
  } catch (error) {
    const apiError = error as ApiError;
    return { success: false, message: apiError.response?.data?.message || "Gửi yêu cầu trả hàng thất bại" };
  }
};

/** Update bank account info for manual refund payout (e.g. ZaloPay orders) */
export const updateRefundBankInfo = async (
  refundId: number,
  bankInfo: RefundBankInfo
): Promise<{ success: boolean; refund?: Refund; message?: string }> => {
  try {
    const res = await apiClient.put(`/refunds/${refundId}/bank-info`, bankInfo, {
      headers: authHeaders(),
    });
    return { success: true, refund: res.data as Refund };
  } catch (error) {
    const apiError = error as ApiError;
    return {
      success: false,
      message: apiError.response?.data?.message || "Cập nhật tài khoản ngân hàng thất bại",
    };
  }
};

export const isWithinReturnWindow = (
  order: { completedAt?: string; updatedAt?: string; createdAt?: string },
  days: number = RETURN_WINDOW_DAYS
): boolean => {
  const refDate = order.completedAt || order.updatedAt || order.createdAt;
  if (!refDate) return false;
  const timestamp = new Date(refDate).getTime();
  if (Number.isNaN(timestamp)) return false;
  return Date.now() - timestamp <= days * 24 * 60 * 60 * 1000;
};

/** Cancel own return request while still REQUESTED */
export const cancelRefundRequest = async (refundId: number): Promise<{ success: boolean; refund?: Refund; message?: string }> => {
  try {
    const res = await apiClient.put(`/refunds/${refundId}/cancel`, null, { headers: authHeaders() });
    return { success: true, refund: res.data as Refund };
  } catch (error) {
    const apiError = error as ApiError;
    return { success: false, message: apiError.response?.data?.message || "Hủy yêu cầu hoàn tiền thất bại" };
  }
};
