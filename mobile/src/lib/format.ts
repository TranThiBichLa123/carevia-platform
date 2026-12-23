import type {
  BookingStatus,
  OrderStatus,
  RefundStatus,
  Voucher,
} from "@/services/api/types"

type Tone = "info" | "success" | "warning" | "danger" | "neutral"

export function formatCurrency(value?: number | null) {
  const amount = Math.round(Number(value) || 0)
  const sign = amount < 0 ? "-" : ""
  return `${sign}${Math.abs(amount)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".")}₫`
}

/** Rút gọn tiền: 1.250.000 → 1,3tr */
export function formatCompactCurrency(value?: number | null) {
  const amount = Number(value) || 0
  if (amount >= 1_000_000_000) return `${(amount / 1_000_000_000).toFixed(1).replace(".", ",")}tỷ`
  if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(1).replace(".", ",")}tr`
  if (amount >= 1_000) return `${Math.round(amount / 1_000)}k`
  return formatCurrency(amount)
}

const pad = (value: number) => value.toString().padStart(2, "0")

/** Instant ISO → dd/MM/yyyy · HH:mm (giờ máy) */
export function formatDateTime(iso?: string | null) {
  if (!iso) return ""
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} · ${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`
}

/** LocalDate yyyy-MM-dd → dd/MM/yyyy */
export function formatDate(value?: string | null) {
  if (!value) return ""
  const [year, month, day] = value.slice(0, 10).split("-")
  if (!day) return value
  return `${day}/${month}/${year}`
}

const WEEKDAYS = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"]

export function formatWeekday(value: string) {
  const [year, month, day] = value.split("-").map(Number)
  const date = new Date(year, month - 1, day)
  return WEEKDAYS[date.getDay()] ?? ""
}

/** LocalTime HH:mm:ss → HH:mm */
export function formatTime(value?: string | null) {
  return value ? value.slice(0, 5) : ""
}

export function timeAgo(iso?: string | null) {
  if (!iso) return ""
  const diff = Date.now() - new Date(iso).getTime()
  if (Number.isNaN(diff)) return ""
  const minutes = Math.floor(diff / 60000)
  if (minutes < 1) return "Vừa xong"
  if (minutes < 60) return `${minutes} phút trước`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} giờ trước`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days} ngày trước`
  return formatDateTime(iso).split(" · ")[0]
}

export function todayIso() {
  const now = new Date()
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export const orderStatusMeta: Record<OrderStatus, { label: string; tone: Tone }> = {
  PENDING_PAYMENT: { label: "Chờ thanh toán", tone: "warning" },
  PAID: { label: "Đã thanh toán", tone: "success" },
  PROCESSING: { label: "Đang xử lý", tone: "info" },
  SHIPPING: { label: "Đang giao", tone: "info" },
  COMPLETED: { label: "Hoàn thành", tone: "success" },
  FAILED: { label: "Thất bại", tone: "danger" },
  CANCELLED: { label: "Đã hủy", tone: "danger" },
}

export const bookingStatusMeta: Record<BookingStatus, { label: string; tone: Tone }> = {
  PENDING_CONFIRM: { label: "Chờ xác nhận", tone: "warning" },
  CONFIRMED: { label: "Đã xác nhận", tone: "info" },
  CHECKED_IN: { label: "Đã check-in", tone: "info" },
  COMPLETED: { label: "Hoàn thành", tone: "success" },
  CANCELLED: { label: "Đã hủy", tone: "danger" },
  NO_SHOW: { label: "Vắng mặt", tone: "neutral" },
  EXPIRED: { label: "Hết hạn", tone: "neutral" },
}

export const refundStatusMeta: Record<RefundStatus, { label: string; tone: Tone }> = {
  REQUESTED: { label: "Đã gửi yêu cầu", tone: "warning" },
  APPROVED: { label: "Đã duyệt", tone: "info" },
  PROCESSING: { label: "Đang hoàn tiền", tone: "info" },
  SUCCESS: { label: "Hoàn tiền thành công", tone: "success" },
  FAILED: { label: "Hoàn tiền thất bại", tone: "danger" },
  CANCELLED: { label: "Đã hủy", tone: "neutral" },
}

export function genderLabel(value?: string) {
  if (value === "MALE") return "Nam"
  if (value === "FEMALE") return "Nữ"
  if (value === "OTHER") return "Khác"
  return "Chưa cập nhật"
}

/** Ước tính giảm giá giống Voucher.calculateDiscount() ở backend */
export function estimateVoucherDiscount(voucher: Voucher | null, amount: number) {
  if (!voucher) return 0
  if (voucher.minOrderValue && amount < voucher.minOrderValue) return 0
  let discount =
    voucher.voucherType === "PERCENTAGE"
      ? (amount * voucher.discountValue) / 100
      : voucher.discountValue
  if (voucher.voucherType === "PERCENTAGE" && voucher.maxDiscount) {
    discount = Math.min(discount, voucher.maxDiscount)
  }
  return Math.min(discount, amount)
}

export function voucherLabel(voucher: {
  voucherType: "PERCENTAGE" | "FIXED_AMOUNT"
  discountValue: number
  maxDiscount?: number
}) {
  if (voucher.voucherType === "PERCENTAGE") {
    return `Giảm ${voucher.discountValue}%${
      voucher.maxDiscount ? ` (tối đa ${formatCurrency(voucher.maxDiscount)})` : ""
    }`
  }
  return `Giảm ${formatCurrency(voucher.discountValue)}`
}

export function addressLine(address?: {
  street?: string
  ward?: string
  district?: string
  city?: string
}) {
  if (!address) return ""
  return [address.street, address.ward, address.district, address.city]
    .filter(Boolean)
    .join(", ")
}
