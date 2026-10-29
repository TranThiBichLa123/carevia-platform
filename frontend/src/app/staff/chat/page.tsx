"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { CheckCheck, Loader2, Search, Send } from "lucide-react";
import {
  ChatConversation,
  ChatMessage,
  chatApi,
} from "@/services/chat/chatApi";

const formatMessageTime = (value: string) =>
  new Date(value).toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  });

const formatConversationTime = (value: string | null) =>
  value
    ? new Date(value).toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
      })
    : "Mới";

export default function StaffChatPage() {
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [selectedConversationId, setSelectedConversationId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const selectedConversation = useMemo(
    () => conversations.find((item) => item.id === selectedConversationId) ?? null,
    [conversations, selectedConversationId]
  );
  const filteredConversations = useMemo(
    () =>
      conversations.filter((item) =>
        item.clientName.toLowerCase().includes(searchQuery.trim().toLowerCase())
      ),
    [conversations, searchQuery]
  );

  useEffect(() => {
    let active = true;
    const loadConversations = async () => {
      try {
        const result = await chatApi.getConversations();
        if (!active) return;
        setConversations(result);
        setSelectedConversationId((current) => current ?? result[0]?.id ?? null);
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
          setConversations(result);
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
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const content = inputMessage.trim();
    if (!content || !selectedConversation || sending) return;

    setSending(true);
    setError("");
    try {
      const sentMessage = await chatApi.sendMessage(selectedConversation.id, content);
      setMessages((current) => [...current, sentMessage]);
      setInputMessage("");
      setConversations((current) =>
        current.map((item) =>
          item.id === selectedConversation.id
            ? { ...item, lastMessage: content, lastMessageAt: sentMessage.createdAt }
            : item
        )
      );
    } catch (sendError) {
      console.error("Unable to send brand chat message", sendError);
      setError("Gửi tin nhắn thất bại. Vui lòng thử lại.");
    } finally {
      setSending(false);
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
          </div>

          <div className="flex-1 space-y-1 overflow-y-auto p-2">
            {loading ? (
              <div className="flex h-32 items-center justify-center text-gray-400">
                <Loader2 className="animate-spin" size={20} />
              </div>
            ) : filteredConversations.length === 0 ? (
              <p className="px-3 py-10 text-center text-xs text-gray-400">
                Chưa có khách hàng nhắn tin.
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
                        <span className="truncate text-[11px] text-gray-500">
                          {conversation.lastMessage || "Bắt đầu cuộc trò chuyện"}
                        </span>
                        {conversation.unreadCount > 0 && (
                          <span className="rounded-full bg-primary px-1.5 py-0.5 text-[9px] font-bold text-white">
                            {conversation.unreadCount}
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

        <main className="flex min-w-0 flex-1 flex-col bg-white">
          {selectedConversation ? (
            <>
              <div className="flex h-16 shrink-0 items-center justify-between border-b border-gray-100 px-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-sm font-bold text-gray-600">
                    {selectedConversation.clientName.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-gray-900">
                      {selectedConversation.clientName}
                    </h2>
                    <p className="text-[11px] text-gray-500">Khách hàng</p>
                  </div>
                </div>
                <span className="text-xs text-gray-400">{selectedConversation.brandName}</span>
              </div>

              <div className="flex-1 space-y-4 overflow-y-auto bg-slate-50/50 p-4 md:p-6">
                {messages.length === 0 ? (
                  <p className="py-10 text-center text-sm text-gray-400">
                    Chưa có tin nhắn trong cuộc trò chuyện này.
                  </p>
                ) : (
                  messages.map((item) => {
                    const isMe = item.sender === "BRAND";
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
                              {formatMessageTime(item.createdAt)}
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
                    value={inputMessage}
                    onChange={(event) => setInputMessage(event.target.value)}
                    maxLength={2000}
                    placeholder={`Nhắn tin cho ${selectedConversation.clientName}...`}
                    className="h-10 flex-1 rounded-xl bg-gray-100/80 px-3 text-xs outline-none focus:bg-white focus:ring-2 focus:ring-primary/20"
                  />
                  <button
                    type="submit"
                    disabled={!inputMessage.trim() || sending}
                    aria-label="Gửi tin nhắn"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {sending ? <Loader2 size={17} className="animate-spin" /> : <Send size={17} />}
                  </button>
                </form>
              </div>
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
