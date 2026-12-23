"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Check,
  CheckCircle2,
  ClipboardList,
  Loader2,
  MessageSquareText,
  Package,
  RotateCcw,
  Search,
  Tag,
  Ticket,
} from "lucide-react";
import { toast } from "sonner";
import {
  ChatConversation,
  ChatMessage,
  ConversationStatus,
  chatApi,
  getChatErrorMessage,
  messagePreview,
} from "@/services/chat/chatApi";
import ChatMessageView from "@/components/chat/ChatMessageView";
import ChatComposer from "@/components/chat/ChatComposer";
import {
  CannedRepliesPicker,
  OrderPickerModal,
  ProductPickerModal,
  VoucherPickerModal,
  fillCannedReply,
} from "@/components/chat/StaffChatTools";

const formatConversationTime = (value: string | null) =>
  value
    ? new Date(value).toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
      })
    : "Mới";

const STATUS_META: Record<ConversationStatus, { label: string; className: string }> = {
  OPEN: { label: "Đang xử lý", className: "bg-blue-100 text-blue-700" },
  PENDING: { label: "Chờ phản hồi", className: "bg-amber-100 text-amber-700" },
  RESOLVED: { label: "Đã giải quyết", className: "bg-emerald-100 text-emerald-700" },
};

type ConversationFilter = "ALL" | "UNREAD" | ConversationStatus;

const FILTERS: Array<{ value: ConversationFilter; label: string }> = [
  { value: "ALL", label: "Tất cả" },
  { value: "UNREAD", label: "Chưa đọc" },
  { value: "PENDING", label: "Chờ phản hồi" },
  { value: "RESOLVED", label: "Đã giải quyết" },
];

const PRESET_TAGS = [
  "Hỏi sản phẩm",
  "Tư vấn giá",
  "Đơn hàng",
  "Đặt lịch",
  "Bảo hành",
  "Khiếu nại",
];
const MAX_TAGS = 5;

function TagMenu({
  tags,
  disabled,
  onToggle,
}: {
  tags: string[];
  disabled: boolean;
  onToggle: (tag: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handlePointer = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handlePointer);
    return () => document.removeEventListener("mousedown", handlePointer);
  }, [open]);

  const options = Array.from(new Set([...PRESET_TAGS, ...tags]));

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex items-center gap-1 rounded-xl border border-gray-200 px-2.5 py-1.5 text-[11px] font-semibold text-gray-600 hover:bg-gray-50"
      >
        <Tag size={13} />
        Nhãn
      </button>
      {open && (
        <div className="absolute right-0 top-full z-40 mt-1 w-52 rounded-xl border border-gray-200 bg-white p-1.5 shadow-xl">
          <p className="px-2 pb-1 pt-0.5 text-[10px] text-gray-400">
            Phân loại hội thoại (tối đa {MAX_TAGS} nhãn)
          </p>
          {options.map((tag) => {
            const checked = tags.includes(tag);
            const blocked = !checked && tags.length >= MAX_TAGS;
            return (
              <button
                key={tag}
                type="button"
                disabled={disabled || blocked}
                onClick={() => onToggle(tag)}
                className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-xs text-gray-700 hover:bg-gray-50 disabled:opacity-40"
              >
                {tag}
                {checked && <Check size={13} className="text-primary" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function StaffChatPageContent() {
  const searchParams = useSearchParams();
  const conversationIdParam = searchParams.get("conversationId");
  const handledConversationParamRef = useRef<number | null>(null);
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [selectedConversationId, setSelectedConversationId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState<ConversationFilter>("ALL");
  const [activeTool, setActiveTool] = useState<"product" | "order" | "voucher" | null>(null);
  const [showCanned, setShowCanned] = useState(false);
  const [updatingConversation, setUpdatingConversation] = useState(false);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const selectedConversationIdRef = useRef<number | null>(null);
  const lastScrolledConversationRef = useRef<number | null>(null);
  const lastMessageIdRef = useRef<number | null>(null);

  useEffect(() => {
    if (!conversationIdParam) {
      handledConversationParamRef.current = null;
      return;
    }
    const paramId = Number(conversationIdParam);
    if (!Number.isInteger(paramId) || paramId <= 0) {
      return;
    }
    if (handledConversationParamRef.current === paramId) {
      return;
    }
    handledConversationParamRef.current = paramId;
    setSelectedConversationId(paramId);
  }, [conversationIdParam]);

  useEffect(() => {
    selectedConversationIdRef.current = selectedConversationId;
  }, [selectedConversationId]);

  const selectedConversation = useMemo(
    () => conversations.find((item) => item.id === selectedConversationId) ?? null,
    [conversations, selectedConversationId]
  );
  const filteredConversations = useMemo(
    () =>
      conversations.filter((item) => {
        const matchesSearch = item.clientName
          .toLowerCase()
          .includes(searchQuery.trim().toLowerCase());
        if (!matchesSearch) return false;
        if (statusFilter === "ALL") return true;
        if (statusFilter === "UNREAD") return item.unreadCount > 0;
        return item.status === statusFilter;
      }),
    [conversations, searchQuery, statusFilter]
  );

  useEffect(() => {
    let active = true;
    const loadConversations = async () => {
      try {
        const result = await chatApi.getConversations();
        if (!active) return;
        setConversations(result);
        const paramId = conversationIdParam ? Number(conversationIdParam) : NaN;
        if (Number.isInteger(paramId) && paramId > 0 && result.some((item) => item.id === paramId)) {
          handledConversationParamRef.current = paramId;
          setSelectedConversationId(paramId);
        } else {
          setSelectedConversationId((current) => current ?? result[0]?.id ?? null);
        }
      } catch (loadError) {
        console.error("Unable to load brand conversations", loadError);
        if (active) setError("Không thể tải hộp thư. Hãy kiểm tra tài khoản nhân viên/brand.");
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadConversations();
    const intervalId = window.setInterval(() => {
      void chatApi
        .getConversations()
        .then((result) => {
          if (!active) return;
          const activeId = selectedConversationIdRef.current;
          setConversations(
            result.map((conv) =>
              conv.id === activeId ? { ...conv, unreadCount: 0 } : conv
            )
          );
          setSelectedConversationId((current) => current ?? result[0]?.id ?? null);
        })
        .catch((refreshError) =>
          console.error("Unable to refresh brand conversations", refreshError)
        );
    }, 10000);

    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, []);

  useEffect(() => {
    setActiveTool(null);
    setShowCanned(false);
    if (!selectedConversationId) {
      setMessages([]);
      return;
    }

    let active = true;
    const loadMessages = async () => {
      const result = await chatApi.getMessages(selectedConversationId);
      if (!active) return;
      setMessages(result);
      const latest = result[result.length - 1];
      setConversations((current) =>
        current.map((conv) =>
          conv.id === selectedConversationId
            ? {
                ...conv,
                unreadCount: 0,
                ...(latest
                  ? {
                      lastMessage: messagePreview(latest, conv.lastMessage),
                      lastMessageAt: latest.createdAt,
                    }
                  : {}),
              }
            : conv
        )
      );
    };

    void loadMessages().catch((loadError) => {
      console.error("Unable to load conversation messages", loadError);
      if (active) setError("Không thể tải tin nhắn của khách hàng.");
    });

    const intervalId = window.setInterval(() => {
      void loadMessages().catch((refreshError) =>
        console.error("Unable to refresh conversation messages", refreshError)
      );
    }, 4000);

    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [selectedConversationId]);

  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container || messages.length === 0) return;

    const latest = messages[messages.length - 1];
    const switchedConversation = lastScrolledConversationRef.current !== selectedConversationId;
    const hasNewMessage = latest.id !== lastMessageIdRef.current;

    if (switchedConversation) {
      lastScrolledConversationRef.current = selectedConversationId;
      lastMessageIdRef.current = latest.id;
      container.scrollTo({ top: container.scrollHeight, behavior: "auto" });
      return;
    }

    if (hasNewMessage) {
      const distanceFromBottom =
        container.scrollHeight - container.scrollTop - container.clientHeight;
      const shouldAutoScroll = latest.sender === "BRAND" || distanceFromBottom < 140;
      lastMessageIdRef.current = latest.id;
      if (shouldAutoScroll) {
        container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
      }
    }
  }, [messages, selectedConversationId]);

  /** Thêm tin vừa gửi vào khung chat và cập nhật bản xem trước của hội thoại */
  const appendSentMessage = useCallback((sentMessage: ChatMessage) => {
    setMessages((current) =>
      current.some((item) => item.id === sentMessage.id) ? current : [...current, sentMessage]
    );
    setConversations((current) =>
      current.map((item) =>
        item.id === sentMessage.conversationId
          ? {
              ...item,
              lastMessage: messagePreview(sentMessage, item.lastMessage),
              lastMessageAt: sentMessage.createdAt,
              status: item.status === "PENDING" ? ("OPEN" as const) : item.status,
            }
          : item
      )
    );
  }, []);

  const sendText = async (rawContent: string, clearInput: boolean) => {
    const content = rawContent.trim();
    if (!content || !selectedConversation || sending) return;

    setSending(true);
    setError("");
    try {
      const sentMessage = await chatApi.sendMessage(selectedConversation.id, content);
      appendSentMessage(sentMessage);
      if (clearInput) setInputMessage("");
    } catch (sendError) {
      console.error("Unable to send brand chat message", sendError);
      setError(getChatErrorMessage(sendError, "Gửi tin nhắn thất bại. Vui lòng thử lại."));
    } finally {
      setSending(false);
    }
  };

  const fillTemplate = (content: string) =>
    selectedConversation
      ? fillCannedReply(content, {
          clientName: selectedConversation.clientName,
          brandName: selectedConversation.brandName,
        })
      : content;

  const handlePickCanned = (content: string) => {
    setInputMessage(fillTemplate(content));
    window.requestAnimationFrame(() => textareaRef.current?.focus());
  };

  const applyConversationUpdate = (updated: ChatConversation) =>
    setConversations((current) =>
      current.map((item) => (item.id === updated.id ? updated : item))
    );

  const handleUpdateStatus = async (status: ConversationStatus) => {
    if (!selectedConversation || updatingConversation) return;
    setUpdatingConversation(true);
    setError("");
    try {
      applyConversationUpdate(
        await chatApi.updateConversation(selectedConversation.id, { status })
      );
    } catch (updateError) {
      console.error("Unable to update conversation", updateError);
      setError(getChatErrorMessage(updateError, "Không thể cập nhật trạng thái hội thoại."));
    } finally {
      setUpdatingConversation(false);
    }
  };

  const handleToggleTag = async (tag: string) => {
    if (!selectedConversation || updatingConversation) return;
    const current = selectedConversation.tags;
    const tags = current.includes(tag)
      ? current.filter((item) => item !== tag)
      : [...current, tag];
    if (tags.length > MAX_TAGS) {
      toast.error(`Mỗi hội thoại tối đa ${MAX_TAGS} nhãn`);
      return;
    }
    setUpdatingConversation(true);
    try {
      applyConversationUpdate(
        await chatApi.updateConversation(selectedConversation.id, { tags })
      );
    } catch (updateError) {
      console.error("Unable to update conversation tags", updateError);
      toast.error(getChatErrorMessage(updateError, "Không thể cập nhật nhãn"));
    } finally {
      setUpdatingConversation(false);
    }
  };

  return (
    <div className="flex h-[calc(100vh-80px)] min-h-[560px] w-full overflow-hidden bg-gray-100 p-3">
      <div className="flex flex-1 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <aside className="flex w-80 shrink-0 flex-col border-r border-gray-100 lg:w-96">
          <div className="border-b border-gray-100 p-4">
            <div className="mb-3 flex items-center justify-between">
              <h1 className="text-lg font-bold text-gray-900">Hộp thư khách hàng</h1>
              <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                Brand
              </span>
            </div>
            <div className="relative">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Tìm tên khách hàng..."
                className="h-9 w-full rounded-xl bg-gray-100/80 pl-9 pr-4 text-xs outline-none focus:bg-white focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {FILTERS.map((filter) => (
                <button
                  key={filter.value}
                  type="button"
                  onClick={() => setStatusFilter(filter.value)}
                  className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                    statusFilter === filter.value
                      ? "bg-primary text-white"
                      : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                  }`}
                >
                  {filter.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 space-y-1 overflow-y-auto p-2">
            {loading ? (
              <div className="flex h-32 items-center justify-center text-gray-400">
                <Loader2 className="animate-spin" size={20} />
              </div>
            ) : filteredConversations.length === 0 ? (
              <p className="px-3 py-10 text-center text-xs text-gray-400">
                {conversations.length === 0
                  ? "Chưa có khách hàng nhắn tin."
                  : "Không có hội thoại phù hợp bộ lọc."}
              </p>
            ) : (
              filteredConversations.map((conversation) => {
                const active = conversation.id === selectedConversationId;
                return (
                  <button
                    key={conversation.id}
                    type="button"
                    onClick={() => {
                      setSelectedConversationId(conversation.id);
                      setConversations((current) =>
                        current.map((conv) =>
                          conv.id === conversation.id ? { ...conv, unreadCount: 0 } : conv
                        )
                      );
                      setError("");
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl p-3 text-left ${
                      active ? "bg-primary/10" : "hover:bg-gray-50"
                    }`}
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gray-100 text-sm font-bold text-gray-600">
                      {conversation.clientName.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-xs font-bold text-gray-900">
                          {conversation.clientName}
                        </span>
                        <span className="shrink-0 text-[10px] text-gray-400">
                          {formatConversationTime(conversation.lastMessageAt)}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-1">
                        <span
                          className={`truncate text-[11px] ${
                            !active && conversation.unreadCount > 0
                              ? "font-semibold text-gray-800"
                              : "text-gray-500"
                          }`}
                        >
                          {conversation.lastMessage || "Bắt đầu cuộc trò chuyện"}
                        </span>
                        {!active && conversation.unreadCount > 0 && (
                          <span className="rounded-full bg-primary px-1.5 py-0.5 text-[9px] font-bold text-white">
                            {conversation.unreadCount}
                          </span>
                        )}
                      </div>
                      {(conversation.status !== "OPEN" || conversation.tags.length > 0) && (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {conversation.status !== "OPEN" && (
                            <span
                              className={`rounded-full px-1.5 py-0.5 text-[9px] font-semibold ${
                                STATUS_META[conversation.status].className
                              }`}
                            >
                              {STATUS_META[conversation.status].label}
                            </span>
                          )}
                          {conversation.tags.slice(0, 2).map((tag) => (
                            <span
                              key={tag}
                              className="rounded-full bg-gray-100 px-1.5 py-0.5 text-[9px] font-semibold text-gray-500"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        <main className="flex min-w-0 flex-1 flex-col bg-white">
          {selectedConversation ? (
            <>
              <div className="flex min-h-16 shrink-0 items-center justify-between gap-3 border-b border-gray-100 px-6 py-2">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gray-100 text-sm font-bold text-gray-600">
                    {selectedConversation.clientName.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-bold text-gray-900">
                      {selectedConversation.clientName}
                    </h2>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1">
                      <span className="text-[11px] text-gray-500">Khách hàng</span>
                      {selectedConversation.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-gray-600"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                      STATUS_META[selectedConversation.status].className
                    }`}
                  >
                    {STATUS_META[selectedConversation.status].label}
                  </span>
                  <TagMenu
                    tags={selectedConversation.tags}
                    disabled={updatingConversation}
                    onToggle={(tag) => void handleToggleTag(tag)}
                  />
                  {selectedConversation.status !== "RESOLVED" ? (
                    <button
                      type="button"
                      onClick={() => handleUpdateStatus("RESOLVED")}
                      disabled={updatingConversation}
                      className="flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                    >
                      {updatingConversation ? (
                        <Loader2 size={12} className="animate-spin" />
                      ) : (
                        <CheckCircle2 size={13} />
                      )}
                      Đánh dấu đã giải quyết
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleUpdateStatus("OPEN")}
                      disabled={updatingConversation}
                      className="flex items-center gap-1 rounded-xl border border-gray-200 px-3 py-1.5 text-[11px] font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                    >
                      {updatingConversation ? (
                        <Loader2 size={12} className="animate-spin" />
                      ) : (
                        <RotateCcw size={13} />
                      )}
                      Mở lại
                    </button>
                  )}
                </div>
              </div>

              <div
                ref={messagesContainerRef}
                className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-slate-50/50 p-4 md:p-6"
              >
                {messages.length === 0 ? (
                  <p className="py-10 text-center text-sm text-gray-400">
                    Chưa có tin nhắn trong cuộc trò chuyện này.
                  </p>
                ) : (
                  messages.map((item) => (
                    <ChatMessageView
                      key={item.id}
                      message={item}
                      isMe={item.sender === "BRAND"}
                      viewer="staff"
                    />
                  ))
                )}
              </div>

              <div className="shrink-0 border-t border-gray-100 bg-white p-3 md:p-4">
                {error && <p className="mb-2 text-xs text-red-600">{error}</p>}
                <div className="mb-2 flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setActiveTool("product")}
                    className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-gray-600 hover:bg-gray-100"
                  >
                    <Package size={14} className="text-primary" />
                    Sản phẩm
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTool("order")}
                    className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-gray-600 hover:bg-gray-100"
                  >
                    <ClipboardList size={14} className="text-primary" />
                    Đơn hàng
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTool("voucher")}
                    className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-gray-600 hover:bg-gray-100"
                  >
                    <Ticket size={14} className="text-primary" />
                    Voucher
                  </button>
                  <div className="relative">
                    <button
                      type="button"
                      data-canned-toggle
                      onClick={() => setShowCanned((value) => !value)}
                      className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold ${
                        showCanned
                          ? "bg-primary/10 text-primary"
                          : "text-gray-600 hover:bg-gray-100"
                      }`}
                    >
                      <MessageSquareText size={14} className="text-primary" />
                      Trả lời mẫu
                    </button>
                    {showCanned && (
                      <CannedRepliesPicker
                        onPick={handlePickCanned}
                        onSend={(content) => void sendText(fillTemplate(content), false)}
                        onClose={() => setShowCanned(false)}
                      />
                    )}
                  </div>
                  <span className="ml-auto hidden text-[10px] text-gray-400 md:inline">
                    Enter để gửi · Shift + Enter để xuống dòng
                  </span>
                </div>
                <ChatComposer
                  value={inputMessage}
                  onChange={setInputMessage}
                  onSubmit={() => void sendText(inputMessage, true)}
                  sending={sending}
                  placeholder={`Nhắn tin cho ${selectedConversation.clientName}...`}
                  textareaRef={textareaRef}
                />
              </div>

              {activeTool === "product" && (
                <ProductPickerModal
                  conversation={selectedConversation}
                  viewer="staff"
                  onClose={() => setActiveTool(null)}
                  onSent={appendSentMessage}
                />
              )}
              {activeTool === "order" && (
                <OrderPickerModal
                  conversationId={selectedConversation.id}
                  viewer="staff"
                  onClose={() => setActiveTool(null)}
                  onSent={appendSentMessage}
                />
              )}
              {activeTool === "voucher" && (
                <VoucherPickerModal
                  conversationId={selectedConversation.id}
                  onClose={() => setActiveTool(null)}
                  onSent={appendSentMessage}
                />
              )}
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center p-8 text-center text-sm text-gray-400">
              {error || "Chọn khách hàng để xem tin nhắn."}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default function StaffChatPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Loader2 className="size-6 animate-spin text-primary" />
        </div>
      }
    >
      <StaffChatPageContent />
    </Suspense>
  );
}
