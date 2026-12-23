// Kiểu dữ liệu khớp với DTO của backend (com.carevia.shared.dto.*)

export type Role = "CLIENT" | "STAFF" | "ADMIN"
export type Gender = "MALE" | "FEMALE" | "OTHER"

export type PageResponse<T> = {
  items: T[]
  page: number
  size: number
  totalItems: number
  totalPages: number
  hasNext: boolean
  hasPrevious: boolean
}

export type PageParams = {
  page?: number
  size?: number
  sort?: string
}

// ---------- Auth ----------
export type LoginUser = {
  id: number
  username: string
  email: string
  role: Role
  fullName?: string
  avatarUrl?: string
  status?: string
  brandId?: number
  brandName?: string
}

export type LoginResponse = {
  accessToken: string
  refreshToken: string
  accessTokenExpiresAt?: string
  refreshTokenExpiresAt?: string
  user: LoginUser
}

export type RegisterPayload = {
  username: string
  email: string
  password: string
  fullName?: string
}

export type MeAddress = {
  id: number
  street?: string
  ward?: string
  district?: string
  city?: string
  isDefault?: boolean
}

export type Me = {
  accountId: number
  username: string
  email: string
  fullName?: string
  status?: string
  avatarUrl?: string
  role: Role
  birthday?: string
  bio?: string
  gender?: Gender
  phone?: string
  address?: string
  clientCode?: string
  loyaltyPoints?: number
  membershipLevel?: string
  skinType?: string
  skinConcerns?: string
  addresses?: MeAddress[]
  lastLoginAt?: string
}

export type UpdateProfilePayload = {
  fullName?: string
  birthDate?: string
  phone?: string
  bio?: string
  gender?: Gender
  skinType?: string
  skinConcerns?: string
}

export type Address = {
  id: number
  street?: string
  ward?: string
  district?: string
  city?: string
  isDefault?: boolean
}

export type AddressPayload = {
  street: string
  ward?: string
  district?: string
  city: string
  isDefault?: boolean
}

export type AddressMutationResponse = {
  success: boolean
  addresses: Address[]
  message?: string
}

// ---------- Devices ----------
export type DeviceStatus = "AVAILABLE" | "OUT_OF_STOCK" | "MAINTENANCE" | "INACTIVE"

export type Device = {
  id: number
  name: string
  slug?: string
  description?: string
  content?: string
  price: number
  originalPrice?: number
  discountPercentage?: number
  stock?: number
  averageRating?: number
  image?: string
  images?: string[]
  category?: { id: number; name: string; slug?: string; image?: string }
  brand?: { id: number; name: string; slug?: string; image?: string }
  sku?: string
  warranty?: { period?: number; policy?: string }
  origin?: string
  skinType?: string
  skinConcerns?: string
  status?: DeviceStatus
  sold?: number
  reviewCount?: number
  isBookingAvailable?: boolean
  bookingPrice?: number
  tags?: string[]
  specifications?: { label: string; value: string }[]
  wishlistCount?: number
}

export type DeviceFilters = PageParams & {
  search?: string
  categoryId?: number
  brandId?: number
  skinType?: string
  minPrice?: number
  maxPrice?: number
  bookingAvailable?: boolean
  onlyDiscounted?: boolean
}

export type Category = {
  id: number
  name: string
  slug?: string
  image?: string
  description?: string
}

export type Brand = {
  id: number
  name: string
  slug?: string
  image?: string
  description?: string
  isFeatured?: boolean
  maxDiscountPercentage?: number
}

export type ExperienceStep = {
  id: number
  stepNumber: number
  stepTitle: string
  stepContent?: string
  durationMinutes?: number
}

export type Review = {
  id: number
  accountId?: number
  accountName?: string
  accountAvatar?: string
  rating: number
  mediaUrls?: string[]
  comment?: string
  isVerifiedPurchase?: boolean
  adminReply?: string
  createdAt?: string
}

export type ReviewEligibility = {
  canReview: boolean
  alreadyReviewed?: boolean
  hasCompletedOrder?: boolean
  completedOrderCode?: string
  message?: string
}

export type CreateReviewPayload = {
  rating: number
  effectivenessRating?: number
  safetyRating?: number
  ergonomicsRating?: number
  durabilityRating?: number
  comment?: string
  mediaUrls?: string[]
}

// ---------- Cart ----------
export type CartItem = {
  id: number
  deviceId: number
  deviceName: string
  deviceImage?: string
  devicePrice: number
  originalPrice?: number
  discountPercentage?: number
  stock?: number
  quantity: number
  subtotal: number
}

export type Cart = {
  id?: number
  items: CartItem[]
  totalAmount: number
  totalItems: number
}

// ---------- Orders ----------
export type OrderStatus =
  | "PENDING_PAYMENT"
  | "PAID"
  | "PROCESSING"
  | "SHIPPING"
  | "COMPLETED"
  | "FAILED"
  | "CANCELLED"

export type RefundStatus =
  | "REQUESTED"
  | "APPROVED"
  | "PROCESSING"
  | "SUCCESS"
  | "FAILED"
  | "CANCELLED"

export type OrderItem = {
  id: number
  deviceId: number
  deviceName: string
  deviceImage?: string
  quantity: number
  unitPrice: number
  subtotal: number
}

export type Order = {
  id: number
  orderCode: string
  customerName?: string
  customerPhone?: string
  items: OrderItem[]
  subtotal: number
  discountAmount?: number
  shippingFee?: number
  taxAmount?: number
  totalAmount: number
  status: OrderStatus
  paymentStatus?: string
  paymentMethod?: string
  voucherCode?: string
  shippingAddress?: string
  shippingCity?: string
  customerNote?: string
  cancelReason?: string
  refundStatus?: RefundStatus
  createdAt: string
}

export type CreateOrderPayload = {
  items: { deviceId: number; quantity: number }[]
  voucherCode?: string
  shippingAddress?: string
  shippingCity?: string
  shippingCountry?: string
  shippingPostalCode?: string
  paymentMethod?: string
  customerNote?: string
}

export type Refund = {
  id: number
  refundType?: string
  orderId?: number
  orderCode?: string
  bookingId?: number
  bookingCode?: string
  amount: number
  reasonCode?: string
  reasonDetail?: string
  status: RefundStatus
  requestedAt?: string
  processedAt?: string
}

export type ZaloPayCreateResult = {
  orderUrl: string
  appTransId: string
  returnCode: number
}

export type PaymentVerifyResult = {
  status: "PAID" | "PENDING" | "FAILED" | "NO_TRANSACTION" | "ERROR"
  message?: string
}

// ---------- Vouchers ----------
export type Voucher = {
  id: number
  code: string
  description?: string
  voucherType: "PERCENTAGE" | "FIXED_AMOUNT"
  discountValue: number
  minOrderValue?: number
  maxDiscount?: number
  remainingQuantity?: number
  startDate?: string
  endDate?: string
  status?: string
  applicableDeviceId?: number
  applicableDeviceName?: string
}

// ---------- Bookings ----------
export type BookingStatus =
  | "PENDING_CONFIRM"
  | "CONFIRMED"
  | "CHECKED_IN"
  | "COMPLETED"
  | "CANCELLED"
  | "NO_SHOW"
  | "EXPIRED"

export type Session = {
  id: number
  deviceId?: number
  deviceName?: string
  branchName?: string
  locationDetail?: string
  sessionDate: string
  startTime: string
  endTime: string
  maxSlots?: number
  availableSlots?: number
  status?: string
  pricePerSlot?: number
  staffName?: string
}

export type Booking = {
  id: number
  bookingCode: string
  session?: {
    id: number
    branchName?: string
    locationDetail?: string
    sessionDate?: string
    startTime?: string
    endTime?: string
    availableSlots?: number
  }
  device?: { id: number; name: string; image?: string; bookingPrice?: number }
  appointmentDate?: string
  startTime?: string
  endTime?: string
  status: BookingStatus
  totalPrice?: number
  discountAmount?: number
  voucherCode?: string
  customerNote?: string
  staffNote?: string
  cancelReason?: string
  cancelledBy?: string
  createdAt?: string
}

export type CreateBookingPayload = {
  sessionId: number
  deviceId: number
  customerNote?: string
  voucherCode?: string
}

// ---------- Notifications ----------
export type AppNotification = {
  id: number
  title: string
  message: string
  notificationType: string
  status: "UNREAD" | "READ" | "DISABLED"
  referenceId?: number
  referenceType?: string
  actionUrl?: string
  createdAt: string
}

// ---------- Chat ----------
export type ConversationStatus = "OPEN" | "PENDING" | "RESOLVED"
export type MessageType = "CHAT" | "JOIN" | "LEAVE" | "PRODUCT" | "ORDER" | "VOUCHER"

export type Conversation = {
  id: number
  clientId?: number
  clientName?: string
  brandId: number
  brandName?: string
  brandAvatar?: string
  lastMessage?: string
  lastMessageAt?: string
  unreadCount: number
  status: ConversationStatus
}

export type ProductCard = {
  deviceId: number
  name: string
  slug?: string
  image?: string
  price: number
  originalPrice?: number
  discountPercentage?: number
  stock?: number
  available?: boolean
}

export type OrderCard = {
  orderId: number
  orderCode: string
  status: OrderStatus
  paymentStatus?: string
  totalAmount: number
  totalItems?: number
  firstItemName?: string
  createdAt?: string
}

export type VoucherCard = {
  voucherId: number
  code: string
  description?: string
  voucherType: "PERCENTAGE" | "FIXED_AMOUNT"
  discountValue: number
  minOrderValue?: number
  maxDiscount?: number
  endDate?: string
  applicableDeviceName?: string
  valid?: boolean
}

export type ChatMessage = {
  id: number
  conversationId: number
  sender: "CLIENT" | "BRAND"
  senderId?: number
  content?: string
  type: MessageType
  status?: string
  attachments?: { id: number; type: string; url: string; fileName?: string }[]
  products?: ProductCard[]
  order?: OrderCard
  voucher?: VoucherCard
  createdAt: string
  clientTempId?: string
}

// ---------- AI ----------
export type AiDevice = {
  id: number
  name: string
  slug?: string
  brand?: string
  price?: number
  imageUrl?: string
}

export type AiChatResponse = {
  conversationId: number
  type?: string
  reply: string
  devices?: AiDevice[]
}

// ---------- System ----------
export type BusinessSettings = {
  businessName?: string
  hotline?: string
  supportEmail?: string
  storeAddress?: string
  storeHours?: string
  supportNote?: string
}
