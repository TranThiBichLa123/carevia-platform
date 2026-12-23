"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Suspense } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ClipboardList,
  Loader2,
  Package,
  Search,
  Send,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { BrandData, deviceApi } from "@/lib/deviceApi";
import {
  ChatConversation,
  ChatMessage,
  chatApi,
  getChatErrorMessage,
  messagePreview,
} from "@/services/chat/chatApi";
import ChatMessageView, { formatVnd } from "@/components/chat/ChatMessageView";
import ChatComposer from "@/components/chat/ChatComposer";
import { OrderPickerModal, ProductPickerModal } from "@/components/chat/StaffChatTools";

const conversationTime = (value: string | null) =>
  value
    ? new Date(value).toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
      })
    : "Mới";

/** Sản phẩm khách đang xem khi bấm "Chat với shop" từ trang chi tiết */
interface ContextProduct {
  id: number;
  name: string;
  image: string | null;
  price: number;
  brandId: number | null;
}

export default function ChatPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[500px] items-center justify-center text-sm text-gray-500">
          Đang tải hộp thư...
        </div>
      }
    >
      <ChatPageContent />
    </Suspense>
  );
}

function ChatPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedBrandId = Number(searchParams.get("brandId")) || null;
  const requestedConversationId = Number(searchParams.get("conversationId")) || null;
  const requestedDeviceId = Number(searchParams.get("deviceId")) || null;
  const [brands, setBrands] = useState<BrandData[]>([]);
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [selectedConversationId, setSelectedConversationId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [activeTool, setActiveTool] = useState<"product" | "order" | null>(null);
  const [contextProduct, setContextProduct] = useState<ContextProduct | null>(null);
  const [sendingContext, setSendingContext] = useState(false);
  const [mobileChatOpen, setMobileChatOpen] = useState(
    Boolean(requestedBrandId || requestedConversationId)
  );
  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const requestedBrandRef = useRef<number | null>(null);
  const selectedConversationIdRef = useRef<number | null>(null);
  const lastScrolledConversationRef = useRef<number | null>(null);
  const lastMessageIdRef = useRef<number | null>(null);

  useEffect(() => {
    selectedConversationIdRef.current = selectedConversationId;
  }, [selectedConversationId]);

  const selectedConversation = useMemo(
    () => conversations.find((item) => item.id === selectedConversationId) ?? null,
    [conversations, selectedConversationId]
  );
  const filteredConversations = useMemo(
    () =>
      conversations.filter((item) =>
        item.brandName.toLowerCase().includes(search.trim().toLowerCase())
      ),
    [conversations, search]
  );
  const showContextProduct =
    contextProduct !== null &&
    selectedConversation !== null &&
    contextProduct.brandId === selectedConversation.brandId;

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const brandList = await deviceApi.getBrands();
        if (!active) return;
        setBrands(brandList);
        const conversationList = await chatApi.getConversations();
        if (!active) return;
        setConversations(conversationList);
        if (!requestedBrandId) {
          const requestedConversation = conversationList.find(
            (item) => item.id === requestedConversationId
          );
          setSelectedConversationId(
            requestedConversation?.id ??
              (requestedConversationId ? null : conversationList[0]?.id ?? null)
          );
          if (requestedConversationId && !requestedConversation) {
            setError("Không tìm thấy cuộc trò chuyện.");
          }
        }
      } catch (loadError) {
        console.error("Unable to load chat data", loadError);
        if (active) {
          setError("Không thể tải hộp thư. Vui lòng đăng nhập và thử lại.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();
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
        })
        .catch((refreshError) =>
          console.error("Unable to refresh chat conversations", refreshError)
        );
    }, 10000);

    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [requestedBrandId, requestedConversationId]);

  useEffect(() => {
    if (!requestedDeviceId) {
      setContextProduct(null);
      return;
    }
    let active = true;
    deviceApi
      .getById(requestedDeviceId)
      .then((device) => {
        if (!active) return;
        setContextProduct({
          id: device.id,
          name: device.name,
          image: device.image || null,
          price: device.price,
          brandId: device.brand?.id != null ? Number(device.brand.id) : null,
        });
      })
      .catch((loadError) => console.error("Unable to load product context", loadError));
    return () => {
      active = false;
    };
  }, [requestedDeviceId]);

  useEffect(() => {
    if (!requestedBrandId || loading || requestedBrandRef.current === requestedBrandId) return;
    requestedBrandRef.current = requestedBrandId;

    const openRequestedConversation = async () => {
      const brand = brands.find((item) => item.id === requestedBrandId);
      if (!brand) {
        setError("Không tìm thấy thương hiệu.");
        return;
      }

      try {
        const conversation = await chatApi.openConversation(requestedBrandId);
        setConversations((current) => [
          conversation,
          ...current.filter((item) => item.id !== conversation.id),
        ]);
        setSelectedConversationId(conversation.id);
        setMobileChatOpen(true);
        setError("");
      } catch (openError) {
        console.error("Unable to open chat conversation", openError);
        setError("Không thể mở cuộc trò chuyện. Vui lòng đăng nhập và thử lại.");
      }
    };

    void openRequestedConversation();
  }, [brands, loading, requestedBrandId]);

  useEffect(() => {
    setActiveTool(null);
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
      console.error("Unable to load chat messages", loadError);
      if (active) setError("Không thể tải tin nhắn của cuộc trò chuyện này.");
    });

    const intervalId = window.setInterval(() => {
      void loadMessages().catch((loadError) =>
        console.error("Unable to refresh chat messages", loadError)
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
      const shouldAutoScroll = latest.sender === "CLIENT" || distanceFromBottom < 140;
      lastMessageIdRef.current = latest.id;
      if (shouldAutoScroll) {
        container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
      }
    }
  }, [messages, selectedConversationId]);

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
              status: "PENDING" as const,
            }
          : item
      )
    );
  }, []);

  const handleSendMessage = async () => {
    const content = message.trim();
    if (!content || !selectedConversation || sending) return;

    setSending(true);
    setError("");
    try {
      const sentMessage = await chatApi.sendMessage(selectedConversation.id, content);
      appendSentMessage(sentMessage);
      setMessage("");
    } catch (sendError) {
      console.error("Unable to send chat message", sendError);
      setError(getChatErrorMessage(sendError, "Gửi tin nhắn thất bại. Vui lòng thử lại."));
    } finally {
      setSending(false);
    }
  };

  const handleSendContextProduct = async () => {
    if (!contextProduct || !selectedConversation || sendingContext) return;
    setSendingContext(true);
    try {
      const sentMessage = await chatApi.sendProductMessage(selectedConversation.id, [
        contextProduct.id,
      ]);
      appendSentMessage(sentMessage);
      setContextProduct(null);
    } catch (sendError) {
      console.error("Unable to send product context", sendError);
      toast.error(getChatErrorMessage(sendError, "Không thể gửi sản phẩm"));
    } finally {
      setSendingContext(false);
    }
  };

  return (
    <div className="flex h-[calc(100vh-165px)] min-h-[500px] flex-col overflow-hidden bg-gray-50/50 py-3">
      <div className="container mx-auto flex min-h-0 w-full max-w-7xl flex-1 flex-col px-4">
        <div className="relative z-10 mb-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (window.history.length > 1) {
                router.back();
              } else {
                router.push("/client");
              }
            }}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-xs font-semibold text-gray-500 transition-colors hover:bg-gray-100 hover:text-primary"
          >
            <ArrowLeft size={16} />
            Quay lại
          </button>
        </div>

        <div className="flex min-h-0 flex-1 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <aside
            className={`${
              mobileChatOpen ? "hidden md:flex" : "flex"
            } w-full shrink-0 flex-col border-r border-gray-100 md:w-[320px] lg:w-[360px]`}
          >
            <div className="border-b border-gray-100 p-4">
              <h1 className="text-lg font-bold text-gray-900">Tin nhắn</h1>
              <p className="mt-0.5 text-xs text-gray-400">
                Trao đổi trực tiếp với các thương hiệu
              </p>
              <div className="relative mt-3">
                <Search
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Tìm thương hiệu..."
                  className="h-9 w-full rounded-xl bg-gray-100/80 pl-9 pr-4 text-xs outline-none focus:bg-white focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>

            <div className="flex-1 space-y-1 overflow-y-auto p-2">
              {loading ? (
                <div className="flex h-32 items-center justify-center text-gray-400">
                  <Loader2 className="animate-spin" size={20} />
                </div>
              ) : filteredConversations.length === 0 ? (
                <p className="px-3 py-10 text-center text-xs text-gray-400">
                  Chưa có cuộc trò chuyện. Hãy mở trang thương hiệu hoặc sản phẩm và chọn
                  “Chat với shop”.
                </p>
              ) : (
                filteredConversations.map((item) => {
                  const active = item.id === selectedConversationId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSelectedConversationId(item.id);
                        setConversations((current) =>
                          current.map((conv) =>
                            conv.id === item.id ? { ...conv, unreadCount: 0 } : conv
                          )
                        );
                        setMobileChatOpen(true);
                        setError("");
                      }}
                      className={`flex w-full items-center gap-3 rounded-xl p-3 text-left ${
                        active ? "bg-primary/10" : "hover:bg-gray-50"
                      }`}
                    >
                      <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-100 text-sm font-bold text-gray-600">
                        {item.brandAvatar ? (
                          <Image
                            src={item.brandAvatar}
                            alt={item.brandName}
                            fill
                            sizes="44px"
                            className="object-cover"
                          />
                        ) : (
                          item.brandName.charAt(0)
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <h2 className="truncate text-xs font-bold text-gray-900">
                            {item.brandName}
                          </h2>
                          <span className="shrink-0 text-[10px] text-gray-400">
                            {conversationTime(item.lastMessageAt)}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center justify-between gap-1">
                          <p
                            className={`truncate text-[11px] ${
                              !active && item.unreadCount > 0
                                ? "font-semibold text-gray-800"
                                : "text-gray-500"
                            }`}
                          >
                            {item.lastMessage || "Bắt đầu cuộc trò chuyện"}
                          </p>
                          {!active && item.unreadCount > 0 && (
                            <span className="rounded-full bg-primary px-1.5 py-0.5 text-[9px] font-bold text-white">
                              {item.unreadCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          <main
            className={`${
              mobileChatOpen ? "flex" : "hidden md:flex"
            } min-w-0 flex-1 flex-col bg-white`}
          >
            {selectedConversation ? (
              <>
                <div className="flex h-16 shrink-0 items-center gap-3 border-b border-gray-100 px-4 md:px-6">
                  <button
                    type="button"
                    onClick={() => setMobileChatOpen(false)}
                    className="rounded-lg p-1 text-gray-500 hover:bg-gray-100 md:hidden"
                    aria-label="Quay lại danh sách"
                  >
                    <ArrowLeft size={18} />
                  </button>
                  <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-100 text-sm font-bold text-gray-600">
                    {selectedConversation.brandAvatar ? (
                      <Image
                        src={selectedConversation.brandAvatar}
                        alt={selectedConversation.brandName}
                        fill
                        sizes="40px"
                        className="object-cover"
                      />
                    ) : (
                      selectedConversation.brandName.charAt(0)
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="truncate text-sm font-bold text-gray-900">
                        {selectedConversation.brandName}
                      </h2>
                      <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[9px] font-bold uppercase text-primary">
                        Brand
                      </span>
                      {selectedConversation.status === "PENDING" && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-bold text-amber-700">
                          Chờ phản hồi
                        </span>
                      )}
                      {selectedConversation.status === "RESOLVED" && (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-bold text-emerald-700">
                          Đã giải quyết
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-gray-500">Trao đổi với thương hiệu</p>
                  </div>
                </div>

                <div
                  ref={messagesContainerRef}
                  className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-slate-50/50 p-4 md:p-6"
                >
                  {messages.length === 0 ? (
                    <p className="py-10 text-center text-sm text-gray-400">
                      Hãy gửi tin nhắn đầu tiên cho {selectedConversation.brandName}.
                    </p>
                  ) : (
                    messages.map((item) => (
                      <ChatMessageView
                        key={item.id}
                        message={item}
                        isMe={item.sender === "CLIENT"}
                        viewer="client"
                      />
                    ))
                  )}
                </div>

                <div className="shrink-0 border-t border-gray-100 bg-white p-3 md:p-4">
                  {showContextProduct && contextProduct && (
                    <div className="mb-2 flex items-center gap-3 rounded-xl border border-primary/30 bg-primary/5 p-2">
                      <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-white">
                        {contextProduct.image ? (
                          <Image
                            src={contextProduct.image}
                            alt={contextProduct.name}
                            fill
                            sizes="44px"
                            className="object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-gray-300">
                            <Package size={18} />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] text-gray-500">Bạn đang hỏi về sản phẩm</p>
                        <p className="truncate text-xs font-semibold text-gray-900">
                          {contextProduct.name}
                        </p>
                        <p className="text-[11px] font-bold text-primary">
                          {formatVnd(contextProduct.price)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleSendContextProduct}
                        disabled={sendingContext}
                        className="flex shrink-0 items-center gap-1.5 rounded-xl bg-primary px-3 py-1.5 text-[11px] font-semibold text-white disabled:opacity-50"
                      >
                        {sendingContext ? (
                          <Loader2 size={12} className="animate-spin" />
                        ) : (
                          <Send size={12} />
                        )}
                        Gửi sản phẩm
                      </button>
                      <button
                        type="button"
                        onClick={() => setContextProduct(null)}
                        className="rounded-lg p-1 text-gray-400 hover:bg-white"
                        aria-label="Bỏ qua sản phẩm"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  )}
                  {error && <p className="mb-2 text-xs text-red-600">{error}</p>}
                  <div className="mb-2 flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setActiveTool("product")}
                      className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-gray-600 hover:bg-gray-100"
                    >
                      <Package size={14} className="text-primary" />
                      Hỏi về sản phẩm
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTool("order")}
                      className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-gray-600 hover:bg-gray-100"
                    >
                      <ClipboardList size={14} className="text-primary" />
                      Hỏi về đơn hàng
                    </button>
                  </div>
                  <ChatComposer
                    value={message}
                    onChange={setMessage}
                    onSubmit={() => void handleSendMessage()}
                    sending={sending}
                    placeholder={`Nhắn tin cho ${selectedConversation.brandName}...`}
                    textareaRef={textareaRef}
                  />
                </div>

                {activeTool === "product" && (
                  <ProductPickerModal
                    conversation={selectedConversation}
                    viewer="client"
                    onClose={() => setActiveTool(null)}
                    onSent={appendSentMessage}
                  />
                )}
                {activeTool === "order" && (
                  <OrderPickerModal
                    conversationId={selectedConversation.id}
                    viewer="client"
                    onClose={() => setActiveTool(null)}
                    onSent={appendSentMessage}
                  />
                )}
              </>
            ) : (
              <div className="flex flex-1 items-center justify-center p-8 text-center text-sm text-gray-400">
                {error || "Chọn một cuộc trò chuyện để bắt đầu."}
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
