"use client";

import React, { useState, useEffect, useRef, FormEvent } from "react";
import Image from "next/image";
import {
    Search,
    Send,
    Paperclip,
    Image as ImageIcon,
    Smile,
    MoreVertical,
    Phone,
    Video,
    CheckCheck,
    User,
    ShoppingBag,
    Clock,
    ChevronRight,
    Filter,
} from "lucide-react";

interface Message {
    id: number;
    sender: "client" | "staff";
    content: string;
    time: string;
}

interface ClientConversation {
    id: number;
    clientId: number;
    clientName: string;
    avatar: string;
    lastMessage: string;
    time: string;
    unread: number;
    online: boolean;
    phone: string;
    email: string;
    totalOrders: number;
    recentOrder?: {
        code: string;
        productName: string;
        amount: string;
        status: string;
    };
}

const mockClients: ClientConversation[] = [
    {
        id: 1,
        clientId: 101,
        clientName: "Nguyễn Văn An",
        avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80",
        lastMessage: "Shop ơi, máy rửa mặt Foreo LUNA 4 còn bảo hành bao lâu vậy?",
        time: "10:42",
        unread: 2,
        online: true,
        phone: "0987 654 321",
        email: "nguyenvanan@gmail.com",
        totalOrders: 3,
        recentOrder: {
            code: "ORD-2026-8891",
            productName: "Máy rửa mặt Foreo LUNA 4",
            amount: "3.290.000đ",
            status: "Đang giao",
        },
    },
    {
        id: 2,
        clientId: 102,
        clientName: "Trần Thị Mai",
        avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80",
        lastMessage: "Cảm ơn shop nhé, mình đã nhận được hàng rồi ạ.",
        time: "Hôm qua",
        unread: 0,
        online: false,
        phone: "0912 345 678",
        email: "maitt@gmail.com",
        totalOrders: 1,
        recentOrder: {
            code: "ORD-2026-7721",
            productName: "Máy nâng cơ NuFace Trinity",
            amount: "8.500.000đ",
            status: "Hoàn thành",
        },
    },
    {
        id: 3,
        clientId: 103,
        clientName: "Lê Hoàng Nam",
        avatar: "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150&auto=format&fit=crop&q=80",
        lastMessage: "Gửi cho mình xem hình thật của Beurer 150 với.",
        time: "T2",
        unread: 0,
        online: true,
        phone: "0903 112 233",
        email: "namlh@gmail.com",
        totalOrders: 0,
    },
];

const initialMessages: Message[] = [
    {
        id: 1,
        sender: "client",
        content: "Chào shop, mình mới đặt đơn hàng máy rửa mặt Foreo LUNA 4 hồi sáng.",
        time: "10:38",
    },
    {
        id: 2,
        sender: "staff",
        content: "Chào bạn An ạ! Shop đã nhận được đơn hàng ORD-2026-8891 của bạn rồi nhé.",
        time: "10:40",
    },
    {
        id: 3,
        sender: "client",
        content: "Shop ơi, máy rửa mặt Foreo LUNA 4 còn bảo hành bao lâu vậy?",
        time: "10:42",
    },
];

export default function StaffChatPage() {
    const [clients, setClients] = useState<ClientConversation[]>(mockClients);
    const [selectedClient, setSelectedClient] = useState<ClientConversation>(mockClients[0]);
    const [messages, setMessages] = useState<Message[]>(initialMessages);
    const [inputMessage, setInputMessage] = useState("");
    const [searchQuery, setSearchQuery] = useState("");
    const messagesEndRef = useRef<HTMLDivElement>(null);

    // Tự động cuộn xuống tin nhắn mới nhất
    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    // Đổi khách hàng đang chọn
    const handleSelectClient = (client: ClientConversation) => {
        setSelectedClient(client);
        // Đánh dấu đã đọc
        setClients((prev) =>
            prev.map((item) => (item.id === client.id ? { ...item, unread: 0 } : item))
        );
    };

    // Xử lý gửi tin nhắn
    const handleSendMessage = (e: FormEvent) => {
        e.preventDefault();
        const content = inputMessage.trim();
        if (!content) return;

        const now = new Date();
        const timeStr = now.toLocaleTimeString("vi-VN", {
            hour: "2-digit",
            minute: "2-digit",
        });

        const newMessage: Message = {
            id: Date.now(),
            sender: "staff",
            content,
            time: timeStr,
        };

        setMessages((prev) => [...prev, newMessage]);
        setInputMessage("");

        // Cập nhật tin nhắn cuối ở danh sách bên trái
        setClients((prev) =>
            prev.map((item) =>
                item.id === selectedClient.id
                    ? { ...item, lastMessage: `Bạn: ${content}`, time: timeStr }
                    : item
            )
        );
    };

    const filteredClients = clients.filter((c) =>
        c.clientName.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div className="flex h-[calc(100vh-80px)] w-full overflow-hidden bg-gray-100 p-3">
            <div className="flex flex-1 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                
                {/* ========================================================= */}
                {/* 1. CỘT TRÁI: DANH SÁCH KHÁCH HÀNG (CONVERSATION LIST)       */}
                {/* ========================================================= */}
                <aside className="flex w-80 shrink-0 flex-col border-r border-gray-100 lg:w-88">
                    {/* Header Sidebar */}
                    <div className="p-4 border-b border-gray-100">
                        <div className="flex items-center justify-between mb-3">
                            <h1 className="text-lg font-bold text-gray-900">Hộp thư khách hàng</h1>
                            <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                                Staff
                            </span>
                        </div>

                        {/* Thanh tìm kiếm */}
                        <div className="relative">
                            <Search
                                size={16}
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                            />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Tìm tên khách hàng..."
                                className="h-9 w-full rounded-xl bg-gray-100/80 pl-9 pr-4 text-xs outline-none transition-all focus:bg-white focus:ring-2 focus:ring-primary/20"
                            />
                        </div>
                    </div>

                    {/* Danh sách tin nhắn */}
                    <div className="flex-1 overflow-y-auto p-2 space-y-1">
                        {filteredClients.map((client) => {
                            const isSelected = client.id === selectedClient.id;

                            return (
                                <button
                                    key={client.id}
                                    type="button"
                                    onClick={() => handleSelectClient(client)}
                                    className={`flex w-full items-center gap-3 rounded-xl p-3 text-left transition-all ${
                                        isSelected
                                            ? "bg-primary/10 text-primary"
                                            : "hover:bg-gray-50"
                                    }`}
                                >
                                    <div className="relative h-11 w-11 shrink-0">
                                        <Image
                                            src={client.avatar}
                                            alt={client.clientName}
                                            fill
                                            className="rounded-full object-cover"
                                        />
                                        {client.online && (
                                            <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" />
                                        )}
                                    </div>

                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center justify-between gap-1">
                                            <h3
                                                className={`truncate text-xs font-bold ${
                                                    isSelected ? "text-primary" : "text-gray-900"
                                                }`}
                                            >
                                                {client.clientName}
                                            </h3>
                                            <span className="shrink-0 text-[10px] text-gray-400">
                                                {client.time}
                                            </span>
                                        </div>
                                        <div className="mt-1 flex items-center justify-between gap-1">
                                            <p className="truncate text-[11px] text-gray-500">
                                                {client.lastMessage}
                                            </p>
                                            {client.unread > 0 && (
                                                <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold text-white">
                                                    {client.unread}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </aside>

                {/* ========================================================= */}
                {/* 2. CỘT GIỮA: KHUNG CHAT CHÍNH (CHAT ROOM)                   */}
                {/* ========================================================= */}
                <main className="flex flex-1 flex-col bg-white">
                    {/* Header Chat */}
                    <div className="flex h-16 shrink-0 items-center justify-between border-b border-gray-100 px-6">
                        <div className="flex items-center gap-3">
                            <div className="relative h-10 w-10 shrink-0">
                                <Image
                                    src={selectedClient.avatar}
                                    alt={selectedClient.clientName}
                                    fill
                                    className="rounded-full object-cover"
                                />
                                {selectedClient.online && (
                                    <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />
                                )}
                            </div>
                            <div>
                                <h2 className="text-sm font-bold text-gray-900">
                                    {selectedClient.clientName}
                                </h2>
                                <p className="text-[11px] text-emerald-600 font-medium">
                                    {selectedClient.online ? "Đang hoạt động" : "Ngoại tuyến"}
                                </p>
                            </div>
                        </div>

                        {/* Action buttons */}
                        <div className="flex items-center gap-1 text-gray-400">
                            <button className="rounded-lg p-2 transition hover:bg-gray-100 hover:text-gray-600">
                                <Phone size={18} />
                            </button>
                            <button className="rounded-lg p-2 transition hover:bg-gray-100 hover:text-gray-600">
                                <Video size={18} />
                            </button>
                            <button className="rounded-lg p-2 transition hover:bg-gray-100 hover:text-gray-600">
                                <MoreVertical size={18} />
                            </button>
                        </div>
                    </div>

                    {/* Chat Messages List */}
                    <div className="flex-1 overflow-y-auto bg-slate-50/50 p-4 space-y-4">
                        <div className="flex justify-center">
                            <span className="rounded-full bg-gray-200/60 px-3 py-1 text-[10px] font-medium text-gray-500">
                                Hôm nay
                            </span>
                        </div>

                        {messages.map((item) => {
                            const isStaff = item.sender === "staff";
                            return (
                                <div
                                    key={item.id}
                                    className={`flex items-end gap-2 ${
                                        isStaff ? "justify-end" : "justify-start"
                                    }`}
                                >
                                    {!isStaff && (
                                        <div className="relative h-7 w-7 shrink-0">
                                            <Image
                                                src={selectedClient.avatar}
                                                alt={selectedClient.clientName}
                                                fill
                                                className="rounded-full object-cover"
                                            />
                                        </div>
                                    )}

                                    <div
                                        className={`flex max-w-[75%] flex-col ${
                                            isStaff ? "items-end" : "items-start"
                                        }`}
                                    >
                                        <div
                                            className={`rounded-2xl px-4 py-2.5 text-xs leading-relaxed shadow-sm ${
                                                isStaff
                                                    ? "rounded-br-xs bg-primary text-white"
                                                    : "rounded-bl-xs border border-gray-100 bg-white text-gray-800"
                                            }`}
                                        >
                                            {item.content}
                                        </div>

                                        <div className="mt-1 flex items-center gap-1 px-1">
                                            <span className="text-[10px] text-gray-400">
                                                {item.time}
                                            </span>
                                            {isStaff && (
                                                <CheckCheck size={12} className="text-primary" />
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Chat Input Box */}
                    <div className="shrink-0 border-t border-gray-100 bg-white p-3">
                        <form onSubmit={handleSendMessage} className="flex items-center gap-2">
                            <button
                                type="button"
                                className="rounded-xl p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
                            >
                                <Paperclip size={18} />
                            </button>
                            <button
                                type="button"
                                className="rounded-xl p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
                            >
                                <ImageIcon size={18} />
                            </button>

                            <div className="flex h-10 flex-1 items-center rounded-xl bg-gray-100/80 px-3 transition-all focus-within:bg-white focus-within:ring-2 focus-within:ring-primary/20">
                                <input
                                    type="text"
                                    value={inputMessage}
                                    onChange={(e) => setInputMessage(e.target.value)}
                                    placeholder={`Trả lời ${selectedClient.clientName}...`}
                                    className="h-full w-full bg-transparent text-xs text-gray-800 outline-none placeholder:text-gray-400"
                                />
                                <button
                                    type="button"
                                    className="ml-1 text-gray-400 transition hover:text-gray-600"
                                >
                                    <Smile size={18} />
                                </button>
                            </div>

                            <button
                                type="submit"
                                disabled={!inputMessage.trim()}
                                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white shadow-sm transition-all hover:bg-primary/90 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                <Send size={16} />
                            </button>
                        </form>
                    </div>
                </main>

                {/* ========================================================= */}
                {/* 3. CỘT PHẢI: THÔNG TIN KHÁCH HÀNG & ĐƠN HÀNG (CLIENT INFO) */}
                {/* ========================================================= */}
                <aside className="hidden w-72 shrink-0 flex-col border-l border-gray-100 bg-gray-50/30 p-4 xl:flex">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-4">
                        Thông tin khách hàng
                    </h2>

                    {/* Avatar & Tên */}
                    <div className="flex flex-col items-center border-b border-gray-100 pb-4 text-center">
                        <div className="relative h-16 w-16 mb-2">
                            <Image
                                src={selectedClient.avatar}
                                alt={selectedClient.clientName}
                                fill
                                className="rounded-full object-cover border-2 border-white shadow-sm"
                            />
                        </div>
                        <h3 className="text-sm font-bold text-gray-900">{selectedClient.clientName}</h3>
                        <p className="text-xs text-gray-500 mt-0.5">{selectedClient.email}</p>
                        <p className="text-xs text-gray-500">{selectedClient.phone}</p>
                    </div>

                    {/* Thống kê mua hàng */}
                    <div className="py-4 border-b border-gray-100">
                        <div className="flex items-center justify-between text-xs mb-2">
                            <span className="text-gray-500 flex items-center gap-1.5">
                                <ShoppingBag size={14} /> Tổng đơn hàng:
                            </span>
                            <span className="font-bold text-gray-900">{selectedClient.totalOrders} đơn</span>
                        </div>
                    </div>

                    {/* Đơn hàng gần nhất */}
                    {selectedClient.recentOrder && (
                        <div className="pt-4">
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-xs font-bold text-gray-700">Đơn hàng gần đây</span>
                                <span className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                                    {selectedClient.recentOrder.status}
                                </span>
                            </div>

                            <div className="rounded-xl border border-gray-200 bg-white p-3 space-y-1.5 shadow-2xs">
                                <p className="text-[11px] font-bold text-primary">
                                    {selectedClient.recentOrder.code}
                                </p>
                                <p className="text-xs font-medium text-gray-800 truncate">
                                    {selectedClient.recentOrder.productName}
                                </p>
                                <p className="text-xs font-bold text-gray-900 pt-1 border-t border-gray-50">
                                    {selectedClient.recentOrder.amount}
                                </p>
                            </div>
                        </div>
                    )}
                </aside>

            </div>
        </div>
    );
}