"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Check,
  Loader2,
  Package,
  Pencil,
  Plus,
  Search,
  Send,
  Sparkles,
  Ticket,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  CannedReply,
  ChatConversation,
  ChatMessage,
  OrderCard,
  ProductCard,
  VoucherCard,
  chatApi,
  getChatErrorMessage,
} from "@/services/chat/chatApi";
import { ORDER_STATUS_COLORS, ORDER_STATUS_LABELS, formatVnd } from "./ChatMessageView";

type Viewer = "client" | "staff";

function ModalShell({
  title,
  subtitle,
  onClose,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-gray-100 px-5 py-3">
          <div>
            <h3 className="text-sm font-bold text-gray-900">{title}</h3>
            {subtitle && <p className="mt-0.5 text-[11px] text-gray-500">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-gray-400 hover:bg-gray-100"
            aria-label="Đóng"
          >
            <X size={18} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
        {footer && <div className="border-t border-gray-100 px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

function NoteField({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <input
      value={value}
      onChange={(event) => onChange(event.target.value)}
      maxLength={500}
      placeholder={placeholder}
      className="h-9 w-full rounded-xl border border-gray-200 px-3 text-xs outline-none focus:border-primary/40 focus:ring-2 focus:ring-primary/20"
    />
  );
}

function LoadingBlock() {
  return (
    <div className="flex h-40 items-center justify-center text-gray-400">
      <Loader2 className="animate-spin" size={20} />
    </div>
  );
}

const PRICE_PRESETS: Array<{ label: string; min?: number; max?: number }> = [
  { label: "Dưới 1 triệu", max: 1_000_000 },
  { label: "Dưới 2 triệu", max: 2_000_000 },
  { label: "2 - 5 triệu", min: 2_000_000, max: 5_000_000 },
  { label: "Trên 5 triệu", min: 5_000_000 },
];

/** Chọn 1-5 sản phẩm của shop để gửi vào chat (nhân viên tư vấn / khách hỏi về sản phẩm) */
export function ProductPickerModal({
  conversation,
  viewer = "staff",
  onClose,
  onSent,
}: {
  conversation: ChatConversation;
  viewer?: Viewer;
  onClose: () => void;
  onSent: (message: ChatMessage) => void;
}) {
  const [keyword, setKeyword] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [inStockOnly, setInStockOnly] = useState(viewer === "staff");
  const [results, setResults] = useState<ProductCard[]>([]);
  const [selected, setSelected] = useState<Map<number, ProductCard>>(new Map());
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const requestIdRef = useRef(0);

  useEffect(() => {
    const requestId = ++requestIdRef.current;
    setLoading(true);
    const timer = window.setTimeout(() => {
      chatApi
        .searchProducts(conversation.brandId, {
          keyword: keyword.trim() || undefined,
          minPrice: minPrice ? Number(minPrice) : undefined,
          maxPrice: maxPrice ? Number(maxPrice) : undefined,
          inStockOnly,
        })
        .then((data) => {
          if (requestId === requestIdRef.current) setResults(data);
        })
        .catch((error) => {
          console.error("Unable to search products", error);
          if (requestId === requestIdRef.current) {
            toast.error(getChatErrorMessage(error, "Không thể tìm sản phẩm"));
          }
        })
        .finally(() => {
          if (requestId === requestIdRef.current) setLoading(false);
        });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [conversation.brandId, keyword, minPrice, maxPrice, inStockOnly]);

  const applyPreset = (preset: (typeof PRICE_PRESETS)[number]) => {
    const nextMin = preset.min ? String(preset.min) : "";
    const nextMax = preset.max ? String(preset.max) : "";
    const isActive = minPrice === nextMin && maxPrice === nextMax;
    setMinPrice(isActive ? "" : nextMin);
    setMaxPrice(isActive ? "" : nextMax);
  };

  const toggle = (product: ProductCard) => {
    if (!selected.has(product.deviceId) && selected.size >= 5) {
      toast.error("Mỗi tin nhắn tối đa 5 sản phẩm");
      return;
    }
    setSelected((current) => {
      const next = new Map(current);
      if (next.has(product.deviceId)) {
        next.delete(product.deviceId);
      } else {
        next.set(product.deviceId, product);
      }
      return next;
    });
  };

  const handleSend = async () => {
    if (selected.size === 0 || sending) return;
    setSending(true);
    try {
      const message = await chatApi.sendProductMessage(
        conversation.id,
        Array.from(selected.keys()),
        note.trim() || undefined
      );
      onSent(message);
      onClose();
    } catch (error) {
      console.error("Unable to send product message", error);
      toast.error(getChatErrorMessage(error, "Gửi sản phẩm thất bại"));
    } finally {
      setSending(false);
    }
  };

  return (
    <ModalShell
      title={
        viewer === "staff"
          ? `Gửi sản phẩm của ${conversation.brandName}`
          : `Hỏi về sản phẩm của ${conversation.brandName}`
      }
      subtitle="Chọn tối đa 5 sản phẩm. Giá và tồn kho luôn được cập nhật theo thời gian thực."
      onClose={onClose}
      footer={
        <div className="space-y-2">
          {selected.size > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {Array.from(selected.values()).map((product) => (
                <span
                  key={product.deviceId}
                  className="flex max-w-[12rem] items-center gap-1 rounded-full bg-primary/10 py-0.5 pl-2 pr-1 text-[10px] font-semibold text-primary"
                >
                  <span className="truncate">{product.name}</span>
                  <button
                    type="button"
                    onClick={() => toggle(product)}
                    aria-label={`Bỏ chọn ${product.name}`}
                    className="rounded-full p-0.5 hover:bg-primary/20"
                  >
                    <X size={10} />
                  </button>
                </span>
              ))}
            </div>
          )}
          <div className="flex items-center gap-2">
            <div className="flex-1">
              <NoteField
                value={note}
                onChange={setNote}
                placeholder={
                  viewer === "staff"
                    ? "Lời nhắn kèm theo (không bắt buộc), vd: Mẫu này hợp với bạn nè"
                    : "Câu hỏi của bạn về sản phẩm (không bắt buộc)"
                }
              />
            </div>
            <button
              type="button"
              onClick={handleSend}
              disabled={selected.size === 0 || sending}
              className="flex h-9 shrink-0 items-center gap-2 rounded-xl bg-primary px-4 text-xs font-semibold text-white disabled:opacity-40"
            >
              {sending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
              Gửi {selected.size > 0 ? `${selected.size}/5` : ""}
            </button>
          </div>
        </div>
      }
    >
      <div className="mb-2 grid grid-cols-2 gap-2 md:grid-cols-4">
        <div className="relative col-span-2">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            placeholder="Tìm theo tên, mã SKU..."
            autoFocus
            className="h-9 w-full rounded-xl bg-gray-100/80 pl-8 pr-3 text-xs outline-none focus:bg-white focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <input
          value={minPrice}
          onChange={(event) => setMinPrice(event.target.value.replace(/\D/g, ""))}
          placeholder="Giá từ (₫)"
          inputMode="numeric"
          className="h-9 rounded-xl bg-gray-100/80 px-3 text-xs outline-none focus:bg-white focus:ring-2 focus:ring-primary/20"
        />
        <input
          value={maxPrice}
          onChange={(event) => setMaxPrice(event.target.value.replace(/\D/g, ""))}
          placeholder="Giá đến (₫)"
          inputMode="numeric"
          className="h-9 rounded-xl bg-gray-100/80 px-3 text-xs outline-none focus:bg-white focus:ring-2 focus:ring-primary/20"
        />
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        {PRICE_PRESETS.map((preset) => {
          const active =
            minPrice === (preset.min ? String(preset.min) : "") &&
            maxPrice === (preset.max ? String(preset.max) : "");
          return (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyPreset(preset)}
              className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                active
                  ? "bg-primary text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {preset.label}
            </button>
          );
        })}
        <label className="ml-auto flex items-center gap-1.5 text-[11px] text-gray-600">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(event) => setInStockOnly(event.target.checked)}
            className="accent-primary"
          />
          Chỉ còn hàng
        </label>
      </div>

      {loading ? (
        <LoadingBlock />
      ) : results.length === 0 ? (
        <p className="py-10 text-center text-xs text-gray-400">
          Không tìm thấy sản phẩm phù hợp.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {results.map((product) => {
            const isSelected = selected.has(product.deviceId);
            return (
              <button
                key={product.deviceId}
                type="button"
                onClick={() => toggle(product)}
                aria-pressed={isSelected}
                className={`flex items-center gap-3 rounded-xl border p-2 text-left ${
                  isSelected
                    ? "border-primary bg-primary/5"
                    : "border-gray-200 hover:border-primary/40"
                }`}
              >
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                  {product.image ? (
                    <Image
                      src={product.image}
                      alt={product.name}
                      fill
                      sizes="56px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-gray-300">
                      <Package size={20} />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-xs font-semibold text-gray-900">
                    {product.name}
                  </p>
                  <p className="text-xs font-bold text-primary">{formatVnd(product.price)}</p>
                  <p
                    className={`text-[10px] ${
                      product.available ? "text-emerald-600" : "text-red-500"
                    }`}
                  >
                    {product.available ? `Còn ${product.stock}` : "Hết hàng"}
                  </p>
                </div>
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                    isSelected ? "border-primary bg-primary text-white" : "border-gray-300"
                  }`}
                >
                  {isSelected && <Check size={12} />}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </ModalShell>
  );
}

/** Chọn đơn hàng của khách (có sản phẩm của brand) để gửi vào chat */
export function OrderPickerModal({
  conversationId,
  viewer = "staff",
  onClose,
  onSent,
}: {
  conversationId: number;
  viewer?: Viewer;
  onClose: () => void;
  onSent: (message: ChatMessage) => void;
}) {
  const [orders, setOrders] = useState<OrderCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [note, setNote] = useState("");
  const [sendingId, setSendingId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    chatApi
      .listConversationOrders(conversationId)
      .then((data) => {
        if (active) setOrders(data);
      })
      .catch((error) => {
        console.error("Unable to load orders", error);
        toast.error(getChatErrorMessage(error, "Không thể tải đơn hàng"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [conversationId]);

  const filteredOrders = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    if (!keyword) return orders;
    return orders.filter(
      (order) =>
        order.orderCode.toLowerCase().includes(keyword) ||
        (order.firstItemName ?? "").toLowerCase().includes(keyword)
    );
  }, [orders, query]);

  const handleSend = async (orderId: number) => {
    if (sendingId !== null) return;
    setSendingId(orderId);
    try {
      const message = await chatApi.sendOrderMessage(
        conversationId,
        orderId,
        note.trim() || undefined
      );
      onSent(message);
      onClose();
    } catch (error) {
      console.error("Unable to send order message", error);
      toast.error(getChatErrorMessage(error, "Gửi đơn hàng thất bại"));
    } finally {
      setSendingId(null);
    }
  };

  return (
    <ModalShell
      title={viewer === "staff" ? "Gửi đơn hàng của khách" : "Hỏi về đơn hàng"}
      subtitle="Chỉ hiển thị đơn hàng có sản phẩm của thương hiệu này."
      onClose={onClose}
      footer={
        <NoteField
          value={note}
          onChange={setNote}
          placeholder={
            viewer === "staff"
              ? "Lời nhắn kèm theo (không bắt buộc), vd: Đơn của bạn đang được giao nhé"
              : "Bạn cần hỗ trợ gì về đơn này? (không bắt buộc)"
          }
        />
      }
    >
      {!loading && orders.length > 0 && (
        <div className="relative mb-3">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Tìm theo mã đơn hoặc tên sản phẩm..."
            className="h-9 w-full rounded-xl bg-gray-100/80 pl-8 pr-3 text-xs outline-none focus:bg-white focus:ring-2 focus:ring-primary/20"
          />
        </div>
      )}
      {loading ? (
        <LoadingBlock />
      ) : filteredOrders.length === 0 ? (
        <p className="py-10 text-center text-xs text-gray-400">
          {orders.length === 0
            ? viewer === "staff"
              ? "Khách chưa có đơn hàng nào với shop."
              : "Bạn chưa có đơn hàng nào với shop này."
            : "Không có đơn hàng phù hợp."}
        </p>
      ) : (
        <div className="space-y-2">
          {filteredOrders.map((order) => (
            <div
              key={order.orderId}
              className="flex items-center justify-between gap-3 rounded-xl border border-gray-200 p-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-xs font-bold text-gray-900">{order.orderCode}</p>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      ORDER_STATUS_COLORS[order.status] ?? "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {ORDER_STATUS_LABELS[order.status] ?? order.status}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-[11px] text-gray-500">
                  {order.firstItemName ?? "Đơn hàng"} · {order.totalItems} sản phẩm ·{" "}
                  {formatVnd(order.totalAmount)}
                </p>
                <p className="text-[10px] text-gray-400">
                  Đặt ngày {new Date(order.createdAt).toLocaleDateString("vi-VN")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleSend(order.orderId)}
                disabled={sendingId !== null}
                className="flex shrink-0 items-center gap-1.5 rounded-xl bg-primary px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
              >
                {sendingId === order.orderId ? (
                  <Loader2 size={12} className="animate-spin" />
                ) : (
                  <Send size={12} />
                )}
                Gửi
              </button>
            </div>
          ))}
        </div>
      )}
    </ModalShell>
  );
}

/** Chọn voucher còn hiệu lực để gửi cho khách (chỉ nhân viên) */
export function VoucherPickerModal({
  conversationId,
  onClose,
  onSent,
}: {
  conversationId: number;
  onClose: () => void;
  onSent: (message: ChatMessage) => void;
}) {
  const [vouchers, setVouchers] = useState<VoucherCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [note, setNote] = useState("");
  const [sendingId, setSendingId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    chatApi
      .listSendableVouchers(conversationId)
      .then((data) => {
        if (active) setVouchers(data);
      })
      .catch((error) => {
        console.error("Unable to load vouchers", error);
        toast.error(getChatErrorMessage(error, "Không thể tải voucher"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [conversationId]);

  const handleSend = async (voucherId: number) => {
    if (sendingId !== null) return;
    setSendingId(voucherId);
    try {
      const message = await chatApi.sendVoucherMessage(
        conversationId,
        voucherId,
        note.trim() || undefined
      );
      onSent(message);
      onClose();
    } catch (error) {
      console.error("Unable to send voucher message", error);
      toast.error(getChatErrorMessage(error, "Gửi voucher thất bại"));
    } finally {
      setSendingId(null);
    }
  };

  return (
    <ModalShell
      title="Gửi voucher cho khách"
      subtitle="Voucher của sản phẩm thuộc thương hiệu hoặc voucher toàn sàn, còn hạn và còn lượt."
      onClose={onClose}
      footer={
        <NoteField
          value={note}
          onChange={setNote}
          placeholder="Lời nhắn kèm theo (không bắt buộc), vd: Shop tặng bạn mã giảm giá nè"
        />
      }
    >
      {loading ? (
        <LoadingBlock />
      ) : vouchers.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-10 text-center">
          <Ticket size={28} className="text-gray-300" />
          <p className="text-xs text-gray-500">
            Thương hiệu chưa có voucher nào còn hiệu lực để gửi.
          </p>
          <Link
            href="/staff/vouchers"
            target="_blank"
            className="flex items-center gap-1.5 rounded-xl border border-primary/40 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/5"
          >
            <Plus size={13} />
            Tạo voucher mới
          </Link>
        </div>
      ) : (
        <div className="space-y-2">
          {vouchers.map((voucher) => (
            <div
              key={voucher.voucherId}
              className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-primary/40 bg-primary/5 p-3"
            >
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-xs font-bold text-primary">
                  <Ticket size={13} />
                  {voucher.code}
                </p>
                <p className="text-[11px] text-gray-700">
                  {voucher.voucherType === "PERCENTAGE"
                    ? `Giảm ${voucher.discountValue}%${
                        voucher.maxDiscount ? ` (tối đa ${formatVnd(voucher.maxDiscount)})` : ""
                      }`
                    : `Giảm ${formatVnd(voucher.discountValue)}`}
                  {voucher.minOrderValue
                    ? ` · Đơn tối thiểu ${formatVnd(voucher.minOrderValue)}`
                    : ""}
                </p>
                <p className="truncate text-[10px] text-gray-500">
                  Áp dụng: {voucher.applicableDeviceName ?? "Toàn sàn"} · HSD:{" "}
                  {new Date(voucher.endDate).toLocaleDateString("vi-VN")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleSend(voucher.voucherId)}
                disabled={sendingId !== null}
                className="flex shrink-0 items-center gap-1.5 rounded-xl bg-primary px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
              >
                {sendingId === voucher.voucherId ? (
                  <Loader2 size={12} className="animate-spin" />
                ) : (
                  <Send size={12} />
                )}
                Gửi
              </button>
            </div>
          ))}
        </div>
      )}
    </ModalShell>
  );
}

/** Thay biến {ten_khach}, {thuong_hieu} trong câu trả lời mẫu */
export const fillCannedReply = (
  content: string,
  variables: { clientName: string; brandName: string }
) =>
  content
    .replace(/\{ten_khach\}/gi, variables.clientName)
    .replace(/\{thuong_hieu\}/gi, variables.brandName);

const SUGGESTED_REPLIES: Array<{ title: string; content: string }> = [
  {
    title: "Chào hỏi",
    content:
      "Xin chào {ten_khach}! {thuong_hieu} rất vui được hỗ trợ bạn. Bạn đang quan tâm sản phẩm nào ạ?",
  },
  {
    title: "Đang kiểm tra",
    content: "Dạ bạn chờ mình một chút để kiểm tra thông tin rồi phản hồi ngay nhé!",
  },
  {
    title: "Tư vấn theo ngân sách",
    content:
      "Dạ với nhu cầu và ngân sách của bạn, mình gửi một vài sản phẩm phù hợp bên dưới, bạn tham khảo nhé!",
  },
  {
    title: "Hỏi mã đơn hàng",
    content:
      "Dạ bạn vui lòng gửi giúp mình mã đơn hàng (hoặc chọn đơn trong mục Đơn hàng) để mình kiểm tra nhé.",
  },
  {
    title: "Cảm ơn",
    content:
      "Cảm ơn {ten_khach} đã tin tưởng {thuong_hieu}! Nếu cần hỗ trợ thêm, bạn cứ nhắn cho shop bất cứ lúc nào nhé.",
  },
];

/**
 * Popover câu trả lời mẫu: tìm, chèn vào ô soạn tin, gửi ngay, tạo/sửa/xóa mẫu.
 * Nút mở popover cần có thuộc tính data-canned-toggle để không bị coi là "click ra ngoài".
 */
export function CannedRepliesPicker({
  onPick,
  onSend,
  onClose,
}: {
  onPick: (content: string) => void;
  onSend: (content: string) => void;
  onClose: () => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [replies, setReplies] = useState<CannedReply[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<CannedReply | "new" | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      setReplies(await chatApi.listCannedReplies());
    } catch (error) {
      console.error("Unable to load canned replies", error);
      setLoadError(getChatErrorMessage(error, "Không thể tải câu trả lời mẫu"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const handlePointer = (event: MouseEvent) => {
      const target = event.target as Element | null;
      if (!target || containerRef.current?.contains(target)) return;
      if (target.closest("[data-canned-toggle]")) return;
      onClose();
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [onClose]);

  const filteredReplies = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    if (!keyword) return replies;
    return replies.filter(
      (reply) =>
        reply.title.toLowerCase().includes(keyword) ||
        reply.content.toLowerCase().includes(keyword)
    );
  }, [replies, query]);

  const startCreate = () => {
    setEditing("new");
    setTitle("");
    setContent("");
  };

  const startEdit = (reply: CannedReply) => {
    setEditing(reply);
    setTitle(reply.title);
    setContent(reply.content);
  };

  const handleSave = async () => {
    if (!title.trim() || !content.trim() || saving || editing === null) return;
    setSaving(true);
    try {
      if (editing === "new") {
        const created = await chatApi.createCannedReply(title.trim(), content.trim());
        setReplies((current) => [created, ...current]);
        toast.success("Đã lưu câu trả lời mẫu");
      } else {
        const updated = await chatApi.updateCannedReply(
          editing.id,
          title.trim(),
          content.trim()
        );
        setReplies((current) =>
          current.map((item) => (item.id === updated.id ? updated : item))
        );
        toast.success("Đã cập nhật câu trả lời mẫu");
      }
      setEditing(null);
    } catch (error) {
      console.error("Unable to save canned reply", error);
      toast.error(getChatErrorMessage(error, "Không thể lưu câu trả lời mẫu"));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (replyId: number) => {
    if (confirmDeleteId !== replyId) {
      setConfirmDeleteId(replyId);
      return;
    }
    try {
      await chatApi.deleteCannedReply(replyId);
      setReplies((current) => current.filter((item) => item.id !== replyId));
      toast.success("Đã xóa câu trả lời mẫu");
    } catch (error) {
      console.error("Unable to delete canned reply", error);
      toast.error(getChatErrorMessage(error, "Không thể xóa câu trả lời mẫu"));
    } finally {
      setConfirmDeleteId(null);
    }
  };

  const handleSeed = async () => {
    if (seeding) return;
    setSeeding(true);
    try {
      const created: CannedReply[] = [];
      for (const suggestion of SUGGESTED_REPLIES) {
        created.push(await chatApi.createCannedReply(suggestion.title, suggestion.content));
      }
      setReplies((current) => [...created.reverse(), ...current]);
      toast.success(`Đã thêm ${created.length} câu trả lời mẫu gợi ý`);
    } catch (error) {
      console.error("Unable to seed canned replies", error);
      toast.error(getChatErrorMessage(error, "Không thể thêm mẫu gợi ý"));
      void load();
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div
      ref={containerRef}
      className="absolute bottom-full left-0 z-40 mb-2 flex max-h-[26rem] w-[22rem] max-w-[calc(100vw-2rem)] flex-col rounded-2xl border border-gray-200 bg-white shadow-xl"
    >
      <div className="flex items-center justify-between border-b border-gray-100 px-3 py-2">
        <span className="text-xs font-bold text-gray-900">
          {editing === null
            ? "Trả lời mẫu"
            : editing === "new"
              ? "Tạo câu trả lời mẫu"
              : "Sửa câu trả lời mẫu"}
        </span>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1 text-gray-400 hover:bg-gray-100"
          aria-label="Đóng"
        >
          <X size={15} />
        </button>
      </div>

      {editing !== null ? (
        <div className="space-y-2 p-3">
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={100}
            autoFocus
            placeholder="Tiêu đề (vd: Chào hỏi)"
            className="h-8 w-full rounded-lg border border-gray-200 px-2 text-xs outline-none focus:ring-2 focus:ring-primary/20"
          />
          <textarea
            value={content}
            onChange={(event) => setContent(event.target.value)}
            maxLength={2000}
            rows={5}
            placeholder="Nội dung câu trả lời..."
            className="w-full resize-none rounded-lg border border-gray-200 px-2 py-1.5 text-xs outline-none focus:ring-2 focus:ring-primary/20"
          />
          <p className="text-[10px] text-gray-400">
            Mẹo: dùng <code className="rounded bg-gray-100 px-1">{"{ten_khach}"}</code> và{" "}
            <code className="rounded bg-gray-100 px-1">{"{thuong_hieu}"}</code> để tự điền tên
            khách và tên thương hiệu.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="flex-1 rounded-lg border border-gray-200 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-50"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={!title.trim() || !content.trim() || saving}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary py-1.5 text-xs font-semibold text-white disabled:opacity-40"
            >
              {saving && <Loader2 size={12} className="animate-spin" />}
              Lưu mẫu
            </button>
          </div>
        </div>
      ) : (
        <>
          {replies.length > 0 && (
            <div className="relative px-3 pt-2">
              <Search
                size={13}
                className="absolute left-5 top-1/2 mt-1 -translate-y-1/2 text-gray-400"
              />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                autoFocus
                placeholder="Tìm câu trả lời mẫu..."
                className="h-8 w-full rounded-lg bg-gray-100/80 pl-7 pr-2 text-xs outline-none focus:bg-white focus:ring-2 focus:ring-primary/20"
              />
            </div>
          )}

          <div className="min-h-0 flex-1 space-y-1 overflow-y-auto p-2">
            {loading ? (
              <div className="flex h-20 items-center justify-center text-gray-400">
                <Loader2 className="animate-spin" size={16} />
              </div>
            ) : loadError ? (
              <div className="flex flex-col items-center gap-2 py-6 text-center">
                <p className="text-[11px] text-red-500">{loadError}</p>
                <button
                  type="button"
                  onClick={() => void load()}
                  className="text-[11px] font-semibold text-primary hover:underline"
                >
                  Thử lại
                </button>
              </div>
            ) : replies.length === 0 ? (
              <div className="flex flex-col items-center gap-2 px-2 py-5 text-center">
                <p className="text-[11px] text-gray-500">
                  Chưa có câu trả lời mẫu. Tạo mẫu để trả lời khách nhanh hơn.
                </p>
                <button
                  type="button"
                  onClick={handleSeed}
                  disabled={seeding}
                  className="flex items-center gap-1.5 rounded-lg border border-primary/40 px-3 py-1.5 text-[11px] font-semibold text-primary hover:bg-primary/5 disabled:opacity-50"
                >
                  {seeding ? (
                    <Loader2 size={12} className="animate-spin" />
                  ) : (
                    <Sparkles size={12} />
                  )}
                  Thêm bộ mẫu gợi ý
                </button>
              </div>
            ) : filteredReplies.length === 0 ? (
              <p className="py-5 text-center text-[11px] text-gray-400">
                Không có mẫu phù hợp.
              </p>
            ) : (
              filteredReplies.map((reply) => (
                <div
                  key={reply.id}
                  className="group flex items-start gap-1 rounded-lg p-1.5 hover:bg-gray-50"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onPick(reply.content);
                      onClose();
                    }}
                    title="Chèn vào ô soạn tin"
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="truncate text-xs font-semibold text-gray-800">{reply.title}</p>
                    <p className="line-clamp-2 whitespace-pre-line text-[11px] text-gray-500">
                      {reply.content}
                    </p>
                  </button>
                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        onSend(reply.content);
                        onClose();
                      }}
                      className="rounded p-1 text-gray-400 hover:bg-primary/10 hover:text-primary"
                      aria-label="Gửi ngay"
                      title="Gửi ngay"
                    >
                      <Send size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => startEdit(reply)}
                      className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                      aria-label="Sửa mẫu"
                      title="Sửa"
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(reply.id)}
                      className={`rounded p-1 ${
                        confirmDeleteId === reply.id
                          ? "bg-red-50 text-[10px] font-semibold text-red-600"
                          : "text-gray-400 hover:bg-red-50 hover:text-red-500"
                      }`}
                      aria-label="Xóa mẫu"
                      title="Xóa"
                    >
                      {confirmDeleteId === reply.id ? "Xóa?" : <Trash2 size={13} />}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="border-t border-gray-100 p-2">
            <button
              type="button"
              onClick={startCreate}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-primary/10 py-2 text-xs font-semibold text-primary hover:bg-primary/15"
            >
              <Plus size={14} />
              Tạo câu trả lời mẫu mới
            </button>
          </div>
        </>
      )}
    </div>
  );
}
