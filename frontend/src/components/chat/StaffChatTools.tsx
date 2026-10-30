"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  Check,
  Loader2,
  Package,
  Plus,
  Search,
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
} from "@/services/chat/chatApi";
import { formatVnd } from "./ChatMessageView";

function ModalShell({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-3">
          <h3 className="text-sm font-bold text-gray-900">{title}</h3>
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
      </div>
    </div>
  );
}

/** Chọn 1-5 sản phẩm từ danh mục của shop để gửi vào chat */
export function ProductPickerModal({
  conversation,
  onClose,
  onSent,
}: {
  conversation: ChatConversation;
  onClose: () => void;
  onSent: (message: ChatMessage) => void;
}) {
  const [keyword, setKeyword] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [inStockOnly, setInStockOnly] = useState(true);
  const [results, setResults] = useState<ProductCard[]>([]);
  const [selected, setSelected] = useState<Map<number, ProductCard>>(new Map());
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const debounceRef = useRef<number | null>(null);

  const search = useCallback(async () => {
    setLoading(true);
    try {
      const data = await chatApi.searchProducts(conversation.brandId, {
        keyword: keyword.trim() || undefined,
        minPrice: minPrice ? Number(minPrice) : undefined,
        maxPrice: maxPrice ? Number(maxPrice) : undefined,
        inStockOnly,
      });
      setResults(data);
    } catch (error) {
      console.error("Unable to search products", error);
      toast.error("Không thể tìm sản phẩm");
    } finally {
      setLoading(false);
    }
  }, [conversation.brandId, keyword, minPrice, maxPrice, inStockOnly]);

  useEffect(() => {
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(() => {
      void search();
    }, 350);
    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
    };
  }, [search]);

  const toggle = (product: ProductCard) => {
    setSelected((current) => {
      const next = new Map(current);
      if (next.has(product.deviceId)) {
        next.delete(product.deviceId);
      } else if (next.size < 5) {
        next.set(product.deviceId, product);
      } else {
        toast.error("Mỗi tin nhắn tối đa 5 sản phẩm");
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
        Array.from(selected.keys())
      );
      onSent(message);
      onClose();
    } catch (error) {
      console.error("Unable to send product message", error);
      toast.error("Gửi sản phẩm thất bại");
    } finally {
      setSending(false);
    }
  };

  return (
    <ModalShell title={`Gửi sản phẩm của ${conversation.brandName}`} onClose={onClose}>
      <div className="mb-3 grid grid-cols-2 gap-2 md:grid-cols-4">
        <div className="relative col-span-2">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            placeholder="Tìm theo tên sản phẩm..."
            className="h-9 w-full rounded-xl bg-gray-100/80 pl-8 pr-3 text-xs outline-none focus:bg-white focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <input
          value={minPrice}
          onChange={(event) => setMinPrice(event.target.value.replace(/\D/g, ""))}
          placeholder="Giá từ"
          inputMode="numeric"
          className="h-9 rounded-xl bg-gray-100/80 px-3 text-xs outline-none focus:bg-white focus:ring-2 focus:ring-primary/20"
        />
        <input
          value={maxPrice}
          onChange={(event) => setMaxPrice(event.target.value.replace(/\D/g, ""))}
          placeholder="Giá đến"
          inputMode="numeric"
          className="h-9 rounded-xl bg-gray-100/80 px-3 text-xs outline-none focus:bg-white focus:ring-2 focus:ring-primary/20"
        />
      </div>
      <label className="mb-3 flex items-center gap-2 text-xs text-gray-600">
        <input
          type="checkbox"
          checked={inStockOnly}
          onChange={(event) => setInStockOnly(event.target.checked)}
          className="accent-primary"
        />
        Chỉ hiện sản phẩm còn hàng
      </label>

      {loading ? (
        <div className="flex h-40 items-center justify-center text-gray-400">
          <Loader2 className="animate-spin" size={20} />
        </div>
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
                {isSelected && <Check size={16} className="shrink-0 text-primary" />}
              </button>
            );
          })}
        </div>
      )}

      <div className="mt-4 flex items-center justify-between">
        <span className="text-xs text-gray-500">Đã chọn {selected.size}/5 sản phẩm</span>
        <button
          type="button"
          onClick={handleSend}
          disabled={selected.size === 0 || sending}
          className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white disabled:opacity-40"
        >
          {sending && <Loader2 size={14} className="animate-spin" />}
          Gửi {selected.size > 0 ? `${selected.size} ` : ""}sản phẩm
        </button>
      </div>
    </ModalShell>
  );
}

/** Chọn đơn hàng của khách (có sản phẩm của brand) để gửi vào chat */
export function OrderPickerModal({
  conversationId,
  onClose,
  onSent,
}: {
  conversationId: number;
  onClose: () => void;
  onSent: (message: ChatMessage) => void;
}) {
  const [orders, setOrders] = useState<OrderCard[]>([]);
  const [loading, setLoading] = useState(true);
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
        toast.error("Không thể tải đơn hàng của khách");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [conversationId]);

  const handleSend = async (orderId: number) => {
    setSendingId(orderId);
    try {
      const message = await chatApi.sendOrderMessage(conversationId, orderId);
      onSent(message);
      onClose();
    } catch (error) {
      console.error("Unable to send order message", error);
      toast.error("Gửi đơn hàng thất bại");
    } finally {
      setSendingId(null);
    }
  };

  return (
    <ModalShell title="Gửi đơn hàng của khách" onClose={onClose}>
      {loading ? (
        <div className="flex h-40 items-center justify-center text-gray-400">
          <Loader2 className="animate-spin" size={20} />
        </div>
      ) : orders.length === 0 ? (
        <p className="py-10 text-center text-xs text-gray-400">
          Khách chưa có đơn hàng nào với shop.
        </p>
      ) : (
        <div className="space-y-2">
          {orders.map((order) => (
            <div
              key={order.orderId}
              className="flex items-center justify-between gap-3 rounded-xl border border-gray-200 p-3"
            >
              <div className="min-w-0">
                <p className="text-xs font-bold text-gray-900">{order.orderCode}</p>
                <p className="truncate text-[11px] text-gray-500">
                  {order.firstItemName ?? "Đơn hàng"} · {order.totalItems} sản phẩm ·{" "}
                  {formatVnd(order.totalAmount)}
                </p>
                <p className="text-[10px] text-gray-400">
                  {new Date(order.createdAt).toLocaleDateString("vi-VN")} · {order.status}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleSend(order.orderId)}
                disabled={sendingId !== null}
                className="flex shrink-0 items-center gap-1.5 rounded-xl bg-primary px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
              >
                {sendingId === order.orderId && (
                  <Loader2 size={12} className="animate-spin" />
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

/** Chọn voucher còn hiệu lực để gửi cho khách */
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
        toast.error("Không thể tải voucher");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [conversationId]);

  const handleSend = async (voucherId: number) => {
    setSendingId(voucherId);
    try {
      const message = await chatApi.sendVoucherMessage(conversationId, voucherId);
      onSent(message);
      onClose();
    } catch (error) {
      console.error("Unable to send voucher message", error);
      toast.error("Gửi voucher thất bại");
    } finally {
      setSendingId(null);
    }
  };

  return (
    <ModalShell title="Gửi voucher cho khách" onClose={onClose}>
      {loading ? (
        <div className="flex h-40 items-center justify-center text-gray-400">
          <Loader2 className="animate-spin" size={20} />
        </div>
      ) : vouchers.length === 0 ? (
        <p className="py-10 text-center text-xs text-gray-400">
          Chưa có voucher nào còn hiệu lực.
        </p>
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
                <p className="text-[11px] text-gray-600">
                  {voucher.voucherType === "PERCENTAGE"
                    ? `Giảm ${voucher.discountValue}%`
                    : `Giảm ${formatVnd(voucher.discountValue)}`}
                  {voucher.minOrderValue
                    ? ` · Đơn tối thiểu ${formatVnd(voucher.minOrderValue)}`
                    : ""}
                </p>
                <p className="text-[10px] text-gray-400">
                  HSD: {new Date(voucher.endDate).toLocaleDateString("vi-VN")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleSend(voucher.voucherId)}
                disabled={sendingId !== null}
                className="flex shrink-0 items-center gap-1.5 rounded-xl bg-primary px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
              >
                {sendingId === voucher.voucherId && (
                  <Loader2 size={12} className="animate-spin" />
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

/** Popover câu trả lời mẫu: chọn để chèn vào ô soạn tin, thêm/xóa mẫu */
export function CannedRepliesPicker({
  onPick,
  onClose,
}: {
  onPick: (content: string) => void;
  onClose: () => void;
}) {
  const [replies, setReplies] = useState<CannedReply[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await chatApi.listCannedReplies();
      setReplies(data);
    } catch (error) {
      console.error("Unable to load canned replies", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async () => {
    if (!title.trim() || !content.trim() || saving) return;
    setSaving(true);
    try {
      const created = await chatApi.createCannedReply(title.trim(), content.trim());
      setReplies((current) => [created, ...current]);
      setTitle("");
      setContent("");
      setCreating(false);
      toast.success("Đã lưu câu trả lời mẫu");
    } catch (error) {
      console.error("Unable to create canned reply", error);
      toast.error("Không thể lưu câu trả lời mẫu");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (replyId: number) => {
    try {
      await chatApi.deleteCannedReply(replyId);
      setReplies((current) => current.filter((item) => item.id !== replyId));
    } catch (error) {
      console.error("Unable to delete canned reply", error);
      toast.error("Không thể xóa câu trả lời mẫu");
    }
  };

  return (
    <div className="absolute bottom-12 left-0 z-40 w-80 rounded-2xl border border-gray-200 bg-white p-3 shadow-xl">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-bold text-gray-900">Trả lời mẫu</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setCreating((value) => !value)}
            className="rounded-lg p-1 text-gray-500 hover:bg-gray-100"
            aria-label="Thêm mẫu mới"
          >
            <Plus size={15} />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-gray-400 hover:bg-gray-100"
            aria-label="Đóng"
          >
            <X size={15} />
          </button>
        </div>
      </div>

      {creating && (
        <div className="mb-2 space-y-1.5 rounded-xl bg-gray-50 p-2">
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={100}
            placeholder="Tiêu đề mẫu (vd: Chào hỏi)"
            className="h-8 w-full rounded-lg border border-gray-200 px-2 text-xs outline-none focus:ring-2 focus:ring-primary/20"
          />
          <textarea
            value={content}
            onChange={(event) => setContent(event.target.value)}
            maxLength={2000}
            rows={3}
            placeholder="Nội dung câu trả lời..."
            className="w-full rounded-lg border border-gray-200 px-2 py-1.5 text-xs outline-none focus:ring-2 focus:ring-primary/20"
          />
          <button
            type="button"
            onClick={handleCreate}
            disabled={!title.trim() || !content.trim() || saving}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-primary py-1.5 text-xs font-semibold text-white disabled:opacity-40"
          >
            {saving && <Loader2 size={12} className="animate-spin" />}
            Lưu mẫu
          </button>
        </div>
      )}

      <div className="max-h-56 space-y-1 overflow-y-auto">
        {loading ? (
          <div className="flex h-16 items-center justify-center text-gray-400">
            <Loader2 className="animate-spin" size={16} />
          </div>
        ) : replies.length === 0 ? (
          <p className="py-4 text-center text-[11px] text-gray-400">
            Chưa có mẫu nào. Nhấn + để tạo.
          </p>
        ) : (
          replies.map((reply) => (
            <div
              key={reply.id}
              className="group flex items-start gap-1 rounded-lg p-1 hover:bg-gray-50"
            >
              <button
                type="button"
                onClick={() => {
                  onPick(reply.content);
                  onClose();
                }}
                className="min-w-0 flex-1 text-left"
              >
                <p className="truncate text-xs font-semibold text-gray-800">{reply.title}</p>
                <p className="line-clamp-2 text-[11px] text-gray-500">{reply.content}</p>
              </button>
              <button
                type="button"
                onClick={() => handleDelete(reply.id)}
                className="rounded p-1 text-gray-300 opacity-0 hover:text-red-500 group-hover:opacity-100"
                aria-label="Xóa mẫu"
              >
                <Trash2 size={13} />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
