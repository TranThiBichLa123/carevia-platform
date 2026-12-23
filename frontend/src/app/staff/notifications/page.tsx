"use client";

import Link from "next/link";
import { Bell, Check, CheckCheck, ExternalLink, Loader2, RefreshCcw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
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
import { notificationApi, type NotificationItem } from "@/lib/notificationApi";
import { useUserStore } from "@/lib/store";
import { formatDateTime } from "@/lib/backofficeUtils";
import { cn } from "@/lib/utils";

const NOTIFICATION_TYPE_LABELS: Record<string, string> = {
  REFUND_CREATED: "Yêu cầu đổi trả / hoàn tiền",
  REFUND_UPDATED: "Cập nhật đổi trả",
  REFUND_SUCCESS: "Hoàn tiền thành công",
  REFUND_FAILED: "Hoàn tiền thất bại",
  ORDER_CREATED: "Đơn hàng mới",
  ORDER_PAID: "Đơn hàng đã thanh toán",
  ORDER_PROCESSING: "Đơn hàng đang xử lý",
  ORDER_COMPLETED: "Đơn hàng hoàn thành",
  ORDER_CANCELLED: "Đơn hàng đã hủy",
  CHAT_MESSAGE: "Tin nhắn khách hàng",
  BOOKING_CREATED: "Lịch hẹn mới",
  BOOKING_CONFIRMED: "Xác nhận lịch hẹn",
  BOOKING_CANCELLED: "Hủy lịch hẹn",
  BOOKING_COMPLETED: "Lịch hẹn hoàn tất",
  SYSTEM: "Hệ thống",
};

const resolveNotificationHref = (notification: NotificationItem): string | null => {
  if (notification.referenceType === "REFUND" && notification.referenceId) {
    return `/staff/refunds?refundId=${notification.referenceId}`;
  }
  if (notification.referenceType === "ORDER" && notification.referenceId) {
    return `/staff/orders/${notification.referenceId}`;
  }
  if (notification.referenceType === "CHAT_CONVERSATION" && notification.referenceId) {
    return `/staff/chat?conversationId=${notification.referenceId}`;
  }
  return notification.actionUrl;
};

export default function StaffNotificationsPage() {
  const { authUser, isAuthenticated } = useUserStore();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showUnreadOnly, setShowUnreadOnly] = useState(false);

  const loadNotifications = useCallback(async () => {
    try {
      setLoading(true);
      const response = showUnreadOnly
        ? await notificationApi.getUnread(0, 50)
        : await notificationApi.getAll(0, 50);
      setNotifications(response.items || []);
    } catch {
      toast.error("Không thể tải thông báo nhân viên.");
    } finally {
      setLoading(false);
    }
  }, [showUnreadOnly]);

  useEffect(() => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    void loadNotifications();
  }, [isAuthenticated, loadNotifications, showUnreadOnly]);

  const unreadCount = notifications.filter((n) => n.status === "UNREAD").length;

  const handleMarkAsRead = async (id: number) => {
    try {
      await notificationApi.markAsRead(id);
      setNotifications((current) =>
        current.map((item) =>
          item.id === id ? { ...item, status: "READ" as const } : item
        )
      );
      window.dispatchEvent(new Event("staff-notifications-updated"));
    } catch {
      toast.error("Không thể cập nhật trạng thái thông báo.");
    }
  };

  const handleMarkAll = async () => {
    try {
      await notificationApi.markAllAsRead();
      setNotifications((current) =>
        current.map((item) => ({ ...item, status: "READ" as const }))
      );
      window.dispatchEvent(new Event("staff-notifications-updated"));
      toast.success("Đã đánh dấu toàn bộ thông báo là đã đọc.");
    } catch {
      toast.error("Không thể đánh dấu tất cả là đã đọc.");
    }
  };

  if (!isAuthenticated || authUser?.role !== "STAFF") {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-sm text-muted-foreground">
        Chỉ Brand Staff mới truy cập được trang thông báo nhân viên.
      </div>
    );
  }

  return (
    <div className="space-y-6 font-vietnam">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Thông báo Brand Staff</h1>
          <p className="text-sm text-muted-foreground">
            Nhận cảnh báo thời gian thực cho tin nhắn khách hàng, yêu cầu đổi trả và hoàn tiền thuộc thương hiệu.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant={showUnreadOnly ? "outline" : "default"}
            onClick={() => setShowUnreadOnly(false)}
            className={cn(
              "rounded-lg px-4 h-9 text-xs",
              !showUnreadOnly && "bg-[#052962] text-white hover:bg-[#031F4B]"
            )}
          >
            Tất cả
          </Button>
          <Button
            variant={showUnreadOnly ? "default" : "outline"}
            onClick={() => setShowUnreadOnly(true)}
            className={cn(
              "rounded-lg px-4 h-9 text-xs",
              showUnreadOnly && "bg-[#052962] text-white hover:bg-[#031F4B]"
            )}
          >
            Chưa đọc
          </Button>
          <Button
            variant="outline"
            onClick={() => void loadNotifications()}
            disabled={loading}
            className="rounded-lg px-4 h-9 text-xs"
          >
            <RefreshCcw className={cn("w-3.5 h-3.5 mr-1.5", loading && "animate-spin")} />
            Làm mới
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardDescription>Tổng thông báo</CardDescription>
            <CardTitle className="text-3xl">{notifications.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Chưa đọc</CardDescription>
            <CardTitle className="text-3xl text-[#052962]">{unreadCount}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Thao tác nhanh</CardDescription>
            <CardTitle>
              <Button
                variant="outline"
                onClick={() => void handleMarkAll()}
                disabled={unreadCount === 0}
              >
                <CheckCheck className="w-4 h-4 mr-1.5" />
                Đánh dấu tất cả đã đọc
              </Button>
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Danh sách thông báo</CardTitle>
          <CardDescription>
            {showUnreadOnly ? "Đang lọc các thông báo chưa đọc." : "Hiển thị 50 thông báo gần nhất."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex min-h-56 items-center justify-center">
              <Loader2 className="size-5 animate-spin" />
            </div>
          ) : notifications.length === 0 ? (
            <div className="rounded-2xl border border-dashed px-6 py-16 text-center text-sm text-muted-foreground">
              Chưa có thông báo nào.
            </div>
          ) : (
            <div className="space-y-3">
              {notifications.map((notification) => {
                const targetHref = resolveNotificationHref(notification);
                const typeLabel =
                  NOTIFICATION_TYPE_LABELS[notification.notificationType] ||
                  notification.notificationType.replace(/_/g, " ");
                return (
                <div
                  key={notification.id}
                  className={cn(
                    "rounded-2xl border p-4 transition-colors",
                    notification.status === "UNREAD"
                      ? "border-sky-200 bg-sky-50/60"
                      : "border-border bg-background"
                  )}
                >
                  <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <Bell className="size-4 text-[#052962]" />
                        <Badge variant={notification.status === "UNREAD" ? "default" : "outline"}>
                          {typeLabel}
                        </Badge>
                      </div>
                      <p className="font-semibold text-slate-900">{notification.title}</p>
                      <p className="text-sm text-slate-600">{notification.message}</p>
                      <p className="text-xs text-slate-400">
                        {formatDateTime(notification.createdAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {targetHref && (
                        <Button asChild size="sm" variant="outline" className="text-xs">
                          <Link
                            href={targetHref}
                            onClick={() => {
                              if (notification.status === "UNREAD") {
                                void handleMarkAsRead(notification.id);
                              }
                            }}
                          >
                            <ExternalLink className="size-3.5 mr-1" />
                            Mở
                          </Link>
                        </Button>
                      )}
                      {notification.status === "UNREAD" && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void handleMarkAsRead(notification.id)}
                          className="text-xs"
                        >
                          <Check className="size-3.5 mr-1" />
                          Đã đọc
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
