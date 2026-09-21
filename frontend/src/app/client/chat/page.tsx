"use client";

import { Brand } from "@/types_enum/devices";
import {
    ArrowLeft,
    CheckCheck,
    Image as ImageIcon,
    Info,
    Loader2,
    MessageSquareX,
    MoreVertical,
    Paperclip,
    Search,
    Send,
    Smile,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";

interface Message {
    id: number;
    sender: "me" | "brand";
    content: string;
    time: string;
}

interface Conversation {
    id: number;
    brandId: number;
    brandName: string;
    avatar: string;
    lastMessage: string;
    time: string;
    unread?: number;
    online?: boolean;
}

const mockConversations: Conversation[] = [
    {
        id: 1,
        brandId: 1,
        brandName: "Foreo",
        avatar:
            "https://res.cloudinary.com/dcisx0vss/image/upload/q_auto/f_auto/v1780297918/_caJqGUhSu4h_vhNM9r8m3kFDCU5TXKEWp9cjYdaabltLFZmR1ZMmHJv1PWzPkK4Hw_enmcer.png",
        lastMessage: "Carevia có thể hỗ trợ bạn thêm gì không?",
        time: "10:32",
        unread: 2,
        online: true,
    },
    {
        id: 2,
        brandId: 4,
        brandName: "Beurer",
        avatar:
            "https://res.cloudinary.com/dcisx0vss/image/upload/q_auto/f_auto/v1780297718/AIdro_klrk32Ka1RifEN7Gayde8Z5B9iKXAyHE97qXB3IlL2lA_s900-c-k-c0x00ffffff-no-rj_isqive.jpg",
        lastMessage: "Cảm ơn bạn đã quan tâm sản phẩm.",
        time: "Hôm qua",
        online: false,
    },
    {
        id: 3,
        brandId: 6,
        brandName: "NuFace",
        avatar:
            "https://res.cloudinary.com/dcisx0vss/image/upload/q_auto/f_auto/v1780298242/687064111_1420096096828709_480307635068409920_n.jpg_mqitrn.jpg",
        lastMessage: "Sản phẩm hiện vẫn còn hàng bạn nhé.",
        time: "T2",
        online: true,
    },
];

export default function ChatPage() {
    const searchParams = useSearchParams();
    const queryBrandId = Number(searchParams.get("brandId")) || 1;

    const [allBrands, setAllBrands] = useState<Brand[]>([]);
    const [selectedBrandId, setSelectedBrandId] = useState<number>(queryBrandId);
    const [messages, setMessages] = useState<Message[]>([]);
    const [message, setMessage] = useState("");
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);

    const messagesEndRef = useRef<HTMLDivElement | null>(null);

    // Cuộn xuống cuối khung chat khi có tin nhắn mới
    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    // Fetch danh sách brands từ API
    useEffect(() => {
        const loadBrands = async () => {
            try {
                setLoading(true);
                const response = await fetch("http://localhost:8081/api/v1/devices/brands");
                if (response.ok) {
                    const data: Brand[] = await response.json();
                    setAllBrands(data);
                }
            } catch (error) {
                console.error("❌ LOAD BRANDS ERROR:", error);
            } finally {
                setLoading(false);
            }
        };

        loadBrands();
    }, []);

    // Brand đang được chọn
    const selectedBrand = useMemo(() => {
        return allBrands.find((b) => Number(b.id) === selectedBrandId) || null;
    }, [allBrands, selectedBrandId]);

    // Lấy danh sách conversation hiển thị bên trái
    const conversations = useMemo(() => {
        let list = [...mockConversations];

        if (selectedBrand) {
            const exists = list.some((item) => item.brandId === Number(selectedBrand.id));
            if (!exists) {
                list.unshift({
                    id: Number(selectedBrand.id),
                    brandId: Number(selectedBrand.id),
                    brandName: selectedBrand.name,
                    avatar: selectedBrand.image || "",
                    lastMessage: "Bắt đầu cuộc trò chuyện",
                    time: "Bây giờ",
                    unread: 0,
                    online: true,
                });
            }
        }
        return list;
    }, [selectedBrand]);

    // Lọc danh sách trò chuyện theo từ khóa tìm kiếm
    const filteredConversations = useMemo(() => {
        return conversations.filter((c) =>
            c.brandName.toLowerCase().includes(search.toLowerCase())
        );
    }, [search, conversations]);

    // Đổi tin nhắn mẫu khi chọn thương hiệu
    useEffect(() => {
        if (selectedBrand) {
            setMessages([
                {
                    id: 1,
                    sender: "brand",
                    content: `Xin chào! Cảm ơn bạn đã liên hệ với ${selectedBrand.name}. Chúng tôi có thể hỗ trợ bạn vấn đề gì?`,
                    time: "10:28",
                },
            ]);
        }
    }, [selectedBrandId, selectedBrand]);

    const handleSendMessage = (event: FormEvent) => {
        event.preventDefault();
        const content = message.trim();
        if (!content) return;

        const now = new Date();
        setMessages((prev) => [
            ...prev,
            {
                id: Date.now(),
                sender: "me",
                content,
                time: now.toLocaleTimeString("vi-VN", {
                    hour: "2-digit",
                    minute: "2-digit",
                }),
            },
        ]);

        setMessage("");
    };

    return (
        <div className="flex flex-col bg-gray-50/50 py-4 min-h-[calc(100vh-80px)]">
            <div className="container mx-auto flex flex-1 flex-col px-4 max-w-7xl">
                {/* Nút Quay lại */}
                <div className="mb-3 shrink-0">
                    <Link
                        href="/client"
                        className="inline-flex items-center gap-2 text-xs font-semibold text-gray-500 transition-colors hover:text-primary"
                    >
                        <ArrowLeft size={16} />
                        Quay lại
                    </Link>
                </div>

                {/* Main Chat Container */}
                <div className="flex flex-1 h-[calc(100vh-160px)] min-h-[550px] overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                    {/* ============================
                        LEFT - SIDEBAR DANH SÁCH CHAT
                    ============================= */}
                    <aside className="flex w-full flex-col border-r border-gray-100 md:w-[320px] lg:w-[360px] shrink-0">
                        {/* Header Sidebar */}
                        <div className="border-b border-gray-100 p-4">
                            <h1 className="text-lg font-bold text-gray-900">Tin nhắn</h1>
                            <p className="mt-0.5 text-xs text-gray-400">
                                Trao đổi trực tiếp với các thương hiệu
                            </p>

                            {/* Ô tìm kiếm */}
                            <div className="relative mt-3">
                                <Search
                                    size={16}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                                />
                                <input
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Tìm thương hiệu..."
                                    className="h-9 w-full rounded-xl bg-gray-100/80 pl-9 pr-4 text-xs font-medium outline-none transition-all placeholder:text-gray-400 focus:bg-white focus:ring-2 focus:ring-primary/20"
                                />
                            </div>
                        </div>

                        {/* List Conversations */}
                        <div className="flex-1 overflow-y-auto p-2 space-y-1">
                            {loading ? (
                                <div className="flex h-32 items-center justify-center text-gray-400">
                                    <Loader2 className="animate-spin" size={20} />
                                </div>
                            ) : filteredConversations.length === 0 ? (
                                <div className="py-10 text-center text-xs text-gray-400">
                                    Không tìm thấy thương hiệu
                                </div>
                            ) : (
                                filteredConversations.map((item) => {
                                    const active = item.brandId === selectedBrandId;
                                    return (
                                        <button
                                            key={item.id}
                                            type="button"
                                            onClick={() => setSelectedBrandId(item.brandId)}
                                            className={`flex w-full items-center gap-3 rounded-xl p-3 text-left transition-all ${
                                                active
                                                    ? "bg-primary/10 text-primary"
                                                    : "hover:bg-gray-50"
                                            }`}
                                        >
                                            {/* Avatar */}
                                            <div className="relative h-11 w-11 shrink-0">
                                                {item.avatar ? (
                                                    <Image
                                                        src={item.avatar}
                                                        alt={item.brandName}
                                                        fill
                                                        sizes="44px"
                                                        className="rounded-full border border-gray-100 object-cover"
                                                    />
                                                ) : (
                                                    <div className="flex h-full w-full items-center justify-center rounded-full bg-gray-100 text-xs font-bold text-gray-600">
                                                        {item.brandName.charAt(0)}
                                                    </div>
                                                )}
                                                {item.online && (
                                                    <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" />
                                                )}
                                            </div>

                                            {/* Thông tin */}
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center justify-between gap-1">
                                                    <h3
                                                        className={`truncate text-xs font-bold ${
                                                            active ? "text-primary" : "text-gray-900"
                                                        }`}
                                                    >
                                                        {item.brandName}
                                                    </h3>
                                                    <span className="shrink-0 text-[10px] text-gray-400">
                                                        {item.time}
                                                    </span>
                                                </div>
                                                <div className="mt-1 flex items-center justify-between gap-1">
                                                    <p className="truncate text-[11px] text-gray-500">
                                                        {item.lastMessage}
                                                    </p>
                                                    {!!item.unread && (
                                                        <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold text-white">
                                                            {item.unread}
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

                    {/* ============================
                        RIGHT - KHUNG CHAT CHÍNH
                    ============================= */}
                    <main className="flex flex-1 flex-col bg-white">
                        {selectedBrand ? (
                            <>
                                {/* Header Chat Room */}
                                <div className="flex h-16 shrink-0 items-center justify-between border-b border-gray-100 px-6">
                                    <div className="flex items-center gap-3">
                                        <div className="relative h-10 w-10 shrink-0">
                                            {selectedBrand.image ? (
                                                <Image
                                                    src={selectedBrand.image}
                                                    alt={selectedBrand.name}
                                                    fill
                                                    sizes="40px"
                                                    className="rounded-full border border-gray-100 object-cover"
                                                />
                                            ) : (
                                                <div className="flex h-full w-full items-center justify-center rounded-full bg-gray-100 text-xs font-bold text-gray-600">
                                                    {selectedBrand.name?.charAt(0)}
                                                </div>
                                            )}
                                            <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />
                                        </div>

                                        <div>
                                            <div className="flex items-center gap-2">
                                                <h2 className="text-sm font-bold text-gray-900">
                                                    {selectedBrand.name}
                                                </h2>
                                                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[9px] font-bold uppercase text-primary">
                                                    Brand
                                                </span>
                                            </div>
                                            <p className="text-[11px] font-medium text-emerald-600">
                                                Đang hoạt động
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-1 text-gray-400">
                                        <button
                                            type="button"
                                            className="rounded-lg p-2 transition hover:bg-gray-100 hover:text-gray-600"
                                        >
                                            <Info size={18} />
                                        </button>
                                        <button
                                            type="button"
                                            className="rounded-lg p-2 transition hover:bg-gray-100 hover:text-gray-600"
                                        >
                                            <MoreVertical size={18} />
                                        </button>
                                    </div>
                                </div>

                                {/* Body - Messages Container */}
                                <div className="flex-1 overflow-y-auto bg-slate-50/50 p-4 md:p-6 space-y-4">
                                    <div className="flex justify-center">
                                        <span className="rounded-full bg-gray-200/60 px-3 py-1 text-[10px] font-medium text-gray-500">
                                            Hôm nay
                                        </span>
                                    </div>

                                    {messages.map((item) => {
                                        const isMe = item.sender === "me";
                                        return (
                                            <div
                                                key={item.id}
                                                className={`flex items-end gap-2 ${
                                                    isMe ? "justify-end" : "justify-start"
                                                }`}
                                            >
                                                {!isMe && (
                                                    <div className="relative h-7 w-7 shrink-0">
                                                        {selectedBrand.image ? (
                                                            <Image
                                                                src={selectedBrand.image}
                                                                alt={selectedBrand.name}
                                                                fill
                                                                sizes="28px"
                                                                className="rounded-full border border-gray-100 object-cover"
                                                            />
                                                        ) : (
                                                            <div className="flex h-full w-full items-center justify-center rounded-full bg-gray-200 text-[10px] font-bold text-gray-600">
                                                                {selectedBrand.name?.charAt(0)}
                                                            </div>
                                                        )}
                                                    </div>
                                                )}

                                                <div
                                                    className={`flex max-w-[80%] flex-col md:max-w-[65%] ${
                                                        isMe ? "items-end" : "items-start"
                                                    }`}
                                                >
                                                    <div
                                                        className={`rounded-2xl px-4 py-2.5 text-xs leading-relaxed shadow-sm ${
                                                            isMe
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
                                                        {isMe && (
                                                            <CheckCheck
                                                                size={12}
                                                                className="text-primary"
                                                            />
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                    <div ref={messagesEndRef} />
                                </div>

                                {/* Input Footer */}
                                <div className="shrink-0 border-t border-gray-100 bg-white p-3 md:p-4">
                                    <form
                                        onSubmit={handleSendMessage}
                                        className="flex items-center gap-2"
                                    >
                                        <button
                                            type="button"
                                            className="rounded-xl p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
                                        >
                                            <Paperclip size={18} />
                                        </button>
                                        <button
                                            type="button"
                                            className="hidden rounded-xl p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600 sm:block"
                                        >
                                            <ImageIcon size={18} />
                                        </button>

                                        <div className="flex h-10 flex-1 items-center rounded-xl bg-gray-100/80 px-3 transition-all focus-within:bg-white focus-within:ring-2 focus-within:ring-primary/20">
                                            <input
                                                value={message}
                                                onChange={(e) => setMessage(e.target.value)}
                                                placeholder={`Nhắn tin cho ${selectedBrand.name}...`}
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
                                            disabled={!message.trim()}
                                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white shadow-sm transition-all hover:bg-primary/90 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
                                        >
                                            <Send size={16} />
                                        </button>
                                    </form>

                                    <p className="mt-2 text-center text-[10px] text-gray-400">
                                        Chỉ chia sẻ thông tin cần thiết khi trao đổi với thương hiệu.
                                    </p>
                                </div>
                            </>
                        ) : (
                            <div className="flex flex-1 flex-col items-center justify-center p-6 text-center text-gray-400">
                                <MessageSquareX size={48} className="mb-2 stroke-1" />
                                <p className="text-sm font-medium">Vui lòng chọn một thương hiệu để trò chuyện</p>
                            </div>
                        )}
                    </main>
                </div>
            </div>
        </div>
    );
}