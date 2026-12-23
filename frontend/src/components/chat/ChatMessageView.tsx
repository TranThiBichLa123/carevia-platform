"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  CheckCheck,
  Copy,
  Loader2,
  Package,
  ShoppingCart,
  Ticket,
} from "lucide-react";
import { toast } from "sonner";
import {
  ChatMessage,
  OrderCard,
  ProductCard,
  VoucherCard,
} from "@/services/chat/chatApi";
import { useCartStore } from "@/lib/store";

export const formatVnd = (value: number | null | undefined) =>
  value != null ? `${value.toLocaleString("vi-VN")} ₫` : "";

export const ORDER_STATUS_LABELS: Record<string, string> = {
  PENDING_PAYMENT: "Chờ thanh toán",
  PAID: "Đã thanh toán",
  PROCESSING: "Đang xử lý",
  SHIPPING: "Đang giao hàng",
  COMPLETED: "Hoàn thành",
  FAILED: "Thanh toán thất bại",
  CANCELLED: "Đã hủy",
};

export const ORDER_STATUS_COLORS: Record<string, string> = {
  PENDING_PAYMENT: "bg-amber-100 text-amber-700",
  PAID: "bg-blue-100 text-blue-700",
  PROCESSING: "bg-indigo-100 text-indigo-700",
  SHIPPING: "bg-cyan-100 text-cyan-700",
  COMPLETED: "bg-emerald-100 text-emerald-700",
  FAILED: "bg-red-100 text-red-700",
  CANCELLED: "bg-gray-200 text-gray-600",
};

function ProductCardItem({
  product,
  viewer,
}: {
  product: ProductCard;
  viewer: "client" | "staff";
}) {
  const addToCart = useCartStore((state) => state.addToCart);
  const [adding, setAdding] = useState(false);

  const handleAddToCart = async () => {
    if (adding || !product.available) return;
    setAdding(true);
    try {
      await addToCart(
        {
          id: product.deviceId,
          name: product.name,
          price: product.price,
          image: product.image ?? undefined,
        } as never,
        1
      );
      toast.success("Đã thêm vào giỏ hàng");
    } catch {
      toast.error("Thêm vào giỏ hàng thất bại");
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="w-52 shrink-0 overflow-hidden rounded-xl border border-gray-200 bg-white text-left shadow-sm">
      <div className="relative h-28 w-full bg-gray-100">
        {product.image ? (
          <Image
            src={product.image}
            alt={product.name}
            fill
            sizes="208px"
            className="object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-gray-300">
            <Package size={28} />
          </div>
        )}
        {(product.discountPercentage ?? 0) > 0 && (
          <span className="absolute left-2 top-2 rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
            -{Math.round(product.discountPercentage ?? 0)}%
          </span>
        )}
      </div>
      <div className="space-y-1 p-2.5">
        <p className="line-clamp-2 text-xs font-semibold text-gray-900">
          {product.name}
        </p>
        <div className="flex items-baseline gap-1.5">
          <span className="text-sm font-bold text-primary">
            {formatVnd(product.price)}
          </span>
          {product.originalPrice != null &&
            product.originalPrice > product.price && (
              <span className="text-[10px] text-gray-400 line-through">
                {formatVnd(product.originalPrice)}
              </span>
            )}
        </div>
        <p
          className={`text-[10px] font-medium ${
            product.available ? "text-emerald-600" : "text-red-500"
          }`}
        >
          {product.available ? `Còn hàng (${product.stock})` : "Hết hàng"}
        </p>
        {viewer === "client" && (
          <div className="flex gap-1.5 pt-1">
            <Link
              href={`/client/devices/${product.deviceId}`}
              className="flex-1 rounded-lg border border-primary/40 px-2 py-1 text-center text-[10px] font-semibold text-primary hover:bg-primary/5"
            >
              Xem chi tiết
            </Link>
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={!product.available || adding}
              className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-primary px-2 py-1 text-[10px] font-semibold text-white disabled:opacity-40"
            >
              {adding ? (
                <Loader2 size={11} className="animate-spin" />
              ) : (
                <ShoppingCart size={11} />
              )}
              Thêm vào giỏ
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function OrderCardItem({
  order,
  viewer,
}: {
  order: OrderCard;
  viewer: "client" | "staff";
}) {
  const href =
    viewer === "client"
      ? `/client/user/orders/${order.orderId}`
      : `/staff/orders/${order.orderId}`;
  return (
    <Link
      href={href}
      className="block w-64 rounded-xl border border-gray-200 bg-white p-3 text-left shadow-sm hover:border-primary/40"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-bold text-gray-900">
          <Package size={14} className="text-primary" />
          {order.orderCode}
        </span>
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
            ORDER_STATUS_COLORS[order.status] ?? "bg-gray-100 text-gray-600"
          }`}
        >
          {ORDER_STATUS_LABELS[order.status] ?? order.status}
        </span>
      </div>
      {order.firstItemName && (
        <p className="mt-1.5 truncate text-[11px] text-gray-500">
          {order.firstItemName}
          {order.totalItems > 1 ? ` và ${order.totalItems - 1} sản phẩm khác` : ""}
        </p>
      )}
      <div className="mt-1.5 flex items-center justify-between text-[11px]">
        <span className="text-gray-400">{order.totalItems} sản phẩm</span>
        <span className="font-bold text-primary">
          {formatVnd(order.totalAmount)}
        </span>
      </div>
    </Link>
  );
}

function VoucherCardItem({ voucher }: { voucher: VoucherCard }) {
  const discountText =
    voucher.voucherType === "PERCENTAGE"
      ? `Giảm ${voucher.discountValue}%${
          voucher.maxDiscount ? ` (tối đa ${formatVnd(voucher.maxDiscount)})` : ""
        }`
      : `Giảm ${formatVnd(voucher.discountValue)}`;

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(voucher.code);
      toast.success(`Đã sao chép mã ${voucher.code}`);
    } catch {
      toast.error("Không thể sao chép mã");
    }
  };

  return (
    <div className="w-64 rounded-xl border border-dashed border-primary/50 bg-primary/5 p-3 text-left shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-bold text-primary">
          <Ticket size={14} />
          {voucher.code}
        </span>
        <button
          type="button"
          onClick={copyCode}
          className="flex items-center gap-1 rounded-lg bg-primary px-2 py-1 text-[10px] font-semibold text-white"
        >
          <Copy size={11} />
          Sao chép
        </button>
      </div>
      <p className="mt-1.5 text-[11px] font-semibold text-gray-800">{discountText}</p>
      {voucher.minOrderValue != null && voucher.minOrderValue > 0 && (
        <p className="text-[10px] text-gray-500">
          Đơn tối thiểu {formatVnd(voucher.minOrderValue)}
        </p>
      )}
      <p className="text-[10px] text-gray-500">
        Áp dụng: {voucher.applicableDeviceName ?? "Toàn sàn"}
      </p>
      {voucher.description && (
        <p className="mt-0.5 line-clamp-2 text-[10px] text-gray-500">
          {voucher.description}
        </p>
      )}
      <p className={`mt-1 text-[10px] ${voucher.valid ? "text-emerald-600" : "text-red-500"}`}>
        {voucher.valid
          ? `HSD: ${new Date(voucher.endDate).toLocaleDateString("vi-VN")}`
          : "Voucher đã hết hạn hoặc hết lượt"}
      </p>
    </div>
  );
}

/**
 * Hiển thị một tin nhắn: bubble text + thẻ sản phẩm / đơn hàng / voucher.
 * Dùng chung cho trang chat của khách (client) và nhân viên (staff).
 */
export default function ChatMessageView({
  message,
  isMe,
  viewer,
}: {
  message: ChatMessage;
  isMe: boolean;
  viewer: "client" | "staff";
}) {
  return (
    <div className={`flex items-end gap-2 ${isMe ? "justify-end" : "justify-start"}`}>
      <div className={`flex max-w-[80%] flex-col ${isMe ? "items-end" : "items-start"}`}>
        {message.content && (
          <div
            className={`whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-xs leading-relaxed shadow-sm ${
              isMe
                ? "rounded-br-sm bg-primary text-white"
                : "rounded-bl-sm border border-gray-100 bg-white text-gray-800"
            }`}
          >
            {message.content}
          </div>
        )}

        {(message.products?.length ?? 0) > 0 && (
          <div className="mt-1.5 flex max-w-full gap-2 overflow-x-auto pb-1">
            {message.products!.map((product) => (
              <ProductCardItem
                key={product.deviceId}
                product={product}
                viewer={viewer}
              />
            ))}
          </div>
        )}

        {message.order && (
          <div className="mt-1.5">
            <OrderCardItem order={message.order} viewer={viewer} />
          </div>
        )}

        {message.voucher && (
          <div className="mt-1.5">
            <VoucherCardItem voucher={message.voucher} />
          </div>
        )}

        <div className="mt-1 flex items-center gap-1 px-1">
          <span className="text-[10px] text-gray-400">
            {new Date(message.createdAt).toLocaleTimeString("vi-VN", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
          {isMe && <CheckCheck size={12} className="text-primary" />}
        </div>
      </div>
    </div>
  );
}
