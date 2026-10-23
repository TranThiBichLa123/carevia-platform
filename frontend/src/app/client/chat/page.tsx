"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, CheckCheck, Info, Loader2, Search, Send } from "lucide-react";
import { BrandData, deviceApi } from "@/lib/deviceApi";
import { ChatConversation, ChatMessage, chatApi } from "@/services/chat/chatApi";

const messageTime = (value: string) =>
  new Date(value).toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  });

const conversationTime = (value: string | null) =>
  value
    ? new Date(value).toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
      })
    : "Mới";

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
  const searchParams = useSearchParams();
  const requestedBrandId = Number(searchParams.get("brandId")) || null;
  const requestedConversationId = Number(searchParams.get("conversationId")) || null;
  const [brands, setBrands] = useState<BrandData[]>([]);
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [selectedConversationId, setSelectedConversationId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const requestedBrandRef = useRef<number | null>(null);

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
    return () => {
      active = false;
    };
  }, [requestedBrandId, requestedConversationId]);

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
        setError("");
      } catch (openError) {
        console.error("Unable to open chat conversation", openError);
        setError("Không thể mở cuộc trò chuyện. Vui lòng đăng nhập và thử lại.");
      }
    };

    void openRequestedConversation();
  }, [brands, loading, requestedBrandId]);

  useEffect(() => {
    if (!selectedConversationId) {
      setMessages([]);
      return;
    }

    let active = true;
    const loadMessages = async () => {
      const result = await chatApi.getMessages(selectedConversationId);
      if (active) setMessages(result);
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
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const content = message.trim();
    if (!content || !selectedConversation || sending) return;

    setSending(true);
    setError("");
    try {
      const sentMessage = await chatApi.sendMessage(selectedConversation.id, content);
      setMessages((current) => [...current, sentMessage]);
      setMessage("");
      setConversations((current) =>
        current.map((item) =>
          item.id === selectedConversation.id
            ? { ...item, lastMessage: sentMessage.content, lastMessageAt: sentMessage.createdAt }
            : item
        )
      );
    } catch (sendError) {
      console.error("Unable to send chat message", sendError);
      setError("Gửi tin nhắn thất bại. Vui lòng thử lại.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-80px)] flex-col bg-gray-50/50 py-4">
      <div className="container mx-auto flex w-full max-w-7xl flex-1 flex-col px-4">
        <div className="mb-3 shrink-0">
          <Link
            href="/client"
            className="inline-flex items-center gap-2 text-xs font-semibold text-gray-500 hover:text-primary"
          >
            <ArrowLeft size={16} />
            Quay lại
          </Link>
        </div>

        <div className="flex min-h-[600px] flex-1 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <aside className="flex w-full shrink-0 flex-col border-r border-gray-100 md:w-[320px] lg:w-[360px]">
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
                  Chưa có cuộc trò chuyện. Hãy mở trang thương hiệu và chọn “Nhắn tin”.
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
                          <p className="truncate text-[11px] text-gray-500">
                            {item.lastMessage || "Bắt đầu cuộc trò chuyện"}
                          </p>
                          {item.unreadCount > 0 && (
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

          <main className="hidden min-w-0 flex-1 flex-col bg-white md:flex">
            {selectedConversation ? (
              <>
                <div className="flex h-16 shrink-0 items-center justify-between border-b border-gray-100 px-6">
                  <div className="flex items-center gap-3">
                    <div className="relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-gray-100 text-sm font-bold text-gray-600">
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
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-sm font-bold text-gray-900">
                          {selectedConversation.brandName}
                        </h2>
                        <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[9px] font-bold uppercase text-primary">
                          Brand
                        </span>
                      </div>
                      <p className="text-[11px] text-gray-500">Trao đổi với thương hiệu</p>
                    </div>
                  </div>
                  <Info size={18} className="text-gray-400" />
                </div>

                <div className="flex-1 space-y-4 overflow-y-auto bg-slate-50/50 p-4 md:p-6">
                  {messages.length === 0 ? (
                    <p className="py-10 text-center text-sm text-gray-400">
                      Hãy gửi tin nhắn đầu tiên cho {selectedConversation.brandName}.
                    </p>
                  ) : (
                    messages.map((item) => {
                      const isMe = item.sender === "CLIENT";
                      return (
                        <div
                          key={item.id}
                          className={`flex items-end gap-2 ${isMe ? "justify-end" : "justify-start"}`}
                        >
                          <div
                            className={`flex max-w-[80%] flex-col ${
                              isMe ? "items-end" : "items-start"
                            }`}
                          >
                            <div
                              className={`whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-xs leading-relaxed shadow-sm ${
                                isMe
                                  ? "rounded-br-sm bg-primary text-white"
                                  : "rounded-bl-sm border border-gray-100 bg-white text-gray-800"
                              }`}
                            >
                              {item.content}
                            </div>
                            <div className="mt-1 flex items-center gap-1 px-1">
                              <span className="text-[10px] text-gray-400">
                                {messageTime(item.createdAt)}
                              </span>
                              {isMe && <CheckCheck size={12} className="text-primary" />}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                <div className="shrink-0 border-t border-gray-100 bg-white p-3 md:p-4">
                  {error && <p className="mb-2 text-xs text-red-600">{error}</p>}
                  <form onSubmit={handleSendMessage} className="flex items-center gap-2">
                    <input
                      value={message}
                      onChange={(event) => setMessage(event.target.value)}
                      maxLength={2000}
                      placeholder={`Nhắn tin cho ${selectedConversation.brandName}...`}
                      className="h-10 flex-1 rounded-xl bg-gray-100/80 px-3 text-xs text-gray-800 outline-none focus:bg-white focus:ring-2 focus:ring-primary/20"
                    />
                    <button
                      type="submit"
                      disabled={!message.trim() || sending}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white disabled:cursor-not-allowed disabled:opacity-40"
                      aria-label="Gửi tin nhắn"
                    >
                      {sending ? <Loader2 size={17} className="animate-spin" /> : <Send size={17} />}
                    </button>
                  </form>
                </div>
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
