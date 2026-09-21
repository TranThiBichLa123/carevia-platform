"use client";

import {
  ArrowLeft,
  CheckCheck,
  Image as ImageIcon,
  Info,
  MoreVertical,
  Paperclip,
  Send,
  Smile,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  FormEvent,
  useEffect,
  useState,
} from "react";

interface Brand {
  id: number;
  name: string;
  slug: string;
  image: string | null;
  description?: string;
  isFeatured?: boolean;
  isActive?: boolean;
}

interface Message {
  id: number;
  sender: "me" | "brand";
  content: string;
  time: string;
}

export default function ChatPage() {
  const searchParams = useSearchParams();

  const brandId = searchParams.get("brandId");

  const [brand, setBrand] = useState<Brand | null>(
    null
  );

  const [loadingBrand, setLoadingBrand] =
    useState(true);

  const [message, setMessage] = useState("");

  const [messages, setMessages] = useState<Message[]>(
    []
  );

  // ============================================
  // LẤY BRAND THEO brandId TRÊN URL
  // ============================================
  useEffect(() => {
    if (!brandId) {
      setLoadingBrand(false);
      return;
    }

    const loadBrand = async () => {
      try {
        setLoadingBrand(true);

        /*
         * API brands hiện tại của bạn trả danh sách:
         * GET /api/v1/devices/brands
         *
         * Tạm thời lấy danh sách rồi tìm theo id.
         */
        const response = await fetch(
          "http://localhost:8081/api/v1/devices/brands"
        );

        if (!response.ok) {
          throw new Error(
            `Không thể lấy brand: ${response.status}`
          );
        }

        const brands: Brand[] =
          await response.json();

        const selectedBrand = brands.find(
          (item) =>
            item.id === Number(brandId)
        );

        if (!selectedBrand) {
          throw new Error(
            `Không tìm thấy brand id=${brandId}`
          );
        }

        console.log(
          "🔥 CHAT BRAND:",
          selectedBrand
        );

        setBrand(selectedBrand);

        // Tin nhắn demo riêng cho brand vừa chọn
        setMessages([
          {
            id: 1,
            sender: "brand",
            content: `Xin chào! Cảm ơn bạn đã liên hệ với ${selectedBrand.name}. Chúng tôi có thể hỗ trợ bạn vấn đề gì?`,
            time: "10:28",
          },
        ]);
      } catch (error) {
        console.error(
          "❌ LOAD CHAT BRAND ERROR:",
          error
        );

        setBrand(null);
      } finally {
        setLoadingBrand(false);
      }
    };

    loadBrand();
  }, [brandId]);

  // ============================================
  // GỬI TIN NHẮN DEMO
  // ============================================
  const handleSendMessage = (
    event: FormEvent
  ) => {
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

  // ============================================
  // LOADING
  // ============================================
  if (loadingBrand) {
    return (
      <div className="flex min-h-[500px] items-center justify-center">
        <p className="text-sm text-gray-500">
          Đang tải cuộc trò chuyện...
        </p>
      </div>
    );
  }

  // ============================================
  // BRAND KHÔNG TỒN TẠI
  // ============================================
  if (!brand) {
    return (
      <div className="flex min-h-[500px] flex-col items-center justify-center gap-3">
        <p className="font-semibold text-gray-700">
          Không tìm thấy thương hiệu.
        </p>

        <Link
          href="/client"
          className="text-sm text-primary"
        >
          Quay lại trang chủ
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-80px)] bg-gray-50 py-6">
      <div className="container mx-auto px-4">

        {/* BACK */}
        <div className="mb-4">
          <Link
            href={`/client/brand/${brand.id}`}
            className="inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-primary"
          >
            <ArrowLeft size={17} />

            Quay lại {brand.name}
          </Link>
        </div>

        <div className="mx-auto flex h-[700px] max-w-6xl overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">

          {/* ===================================
              LEFT SIDEBAR
          ==================================== */}
          <aside className="hidden w-[300px] shrink-0 border-r border-gray-200 md:block">
            <div className="border-b border-gray-100 p-5">
              <h1 className="text-xl font-bold text-gray-900">
                Tin nhắn
              </h1>

              <p className="mt-1 text-xs text-gray-400">
                Trao đổi trực tiếp với thương hiệu
              </p>
            </div>

            {/* BRAND ĐANG CHAT */}
            <div className="p-2">
              <div className="flex items-center gap-3 rounded-xl bg-primary/10 p-3">

                <div className="relative h-12 w-12 shrink-0">
                  {brand.image ? (
                    <Image
                      src={brand.image}
                      alt={brand.name}
                      fill
                      sizes="48px"
                      className="rounded-full border border-gray-100 object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center rounded-full bg-gray-200 font-bold">
                      {brand.name.charAt(0)}
                    </div>
                  )}

                  <span className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-white bg-green-500" />
                </div>

                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-gray-900">
                    {brand.name}
                  </p>

                  <p className="mt-1 text-xs text-green-600">
                    Đang hoạt động
                  </p>
                </div>
              </div>
            </div>
          </aside>

          {/* ===================================
              CHAT
          ==================================== */}
          <main className="flex min-w-0 flex-1 flex-col">

            {/* HEADER */}
            <div className="flex h-[76px] shrink-0 items-center justify-between border-b border-gray-200 px-5">

              <div className="flex items-center gap-3">

                <div className="relative h-11 w-11">
                  {brand.image ? (
                    <Image
                      src={brand.image}
                      alt={brand.name}
                      fill
                      sizes="44px"
                      className="rounded-full border object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center rounded-full bg-gray-100 font-bold">
                      {brand.name.charAt(0)}
                    </div>
                  )}

                  <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-green-500" />
                </div>

                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-bold text-gray-900">
                      {brand.name}
                    </h2>

                    <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
                      BRAND
                    </span>
                  </div>

                  <p className="text-xs text-green-600">
                    Đang hoạt động
                  </p>
                </div>
              </div>

              <div className="flex">
                <button
                  type="button"
                  className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                >
                  <Info size={19} />
                </button>

                <button
                  type="button"
                  className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                >
                  <MoreVertical size={19} />
                </button>
              </div>
            </div>

            {/* ===================================
                MESSAGE AREA
            ==================================== */}
            <div className="flex-1 overflow-y-auto bg-gray-50/50 px-5 py-6 md:px-8">

              <div className="mb-6 flex justify-center">
                <span className="rounded-full bg-gray-200 px-3 py-1 text-[11px] text-gray-500">
                  Hôm nay
                </span>
              </div>

              <div className="space-y-5">
                {messages.map((item) => {
                  const isMe =
                    item.sender === "me";

                  return (
                    <div
                      key={item.id}
                      className={`flex ${
                        isMe
                          ? "justify-end"
                          : "justify-start"
                      }`}
                    >

                      {!isMe && (
                        <div className="relative mr-2 mt-1 h-8 w-8 shrink-0">
                          {brand.image && (
                            <Image
                              src={brand.image}
                              alt={brand.name}
                              fill
                              sizes="32px"
                              className="rounded-full object-cover"
                            />
                          )}
                        </div>
                      )}

                      <div
                        className={`flex max-w-[70%] flex-col ${
                          isMe
                            ? "items-end"
                            : "items-start"
                        }`}
                      >
                        {!isMe && (
                          <span className="mb-1 text-[11px] text-gray-500">
                            {brand.name}
                          </span>
                        )}

                        <div
                          className={`rounded-2xl px-4 py-2.5 text-sm ${
                            isMe
                              ? "rounded-br-md bg-primary text-white"
                              : "rounded-bl-md border bg-white text-gray-700 shadow-sm"
                          }`}
                        >
                          {item.content}
                        </div>

                        <div className="mt-1 flex items-center gap-1">
                          <span className="text-[10px] text-gray-400">
                            {item.time}
                          </span>

                          {isMe && (
                            <CheckCheck
                              size={13}
                              className="text-primary"
                            />
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ===================================
                INPUT
            ==================================== */}
            <div className="border-t border-gray-200 bg-white p-4">

              <form
                onSubmit={handleSendMessage}
                className="flex items-center gap-2"
              >
                <button
                  type="button"
                  className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"
                >
                  <Paperclip size={20} />
                </button>

                <button
                  type="button"
                  className="hidden rounded-lg p-2 text-gray-400 hover:bg-gray-100 sm:block"
                >
                  <ImageIcon size={20} />
                </button>

                <div className="flex h-11 flex-1 items-center rounded-2xl bg-gray-100 px-4">
                  <input
                    value={message}
                    onChange={(e) =>
                      setMessage(e.target.value)
                    }
                    placeholder={`Nhắn tin cho ${brand.name}...`}
                    className="flex-1 bg-transparent text-sm outline-none"
                  />

                  <Smile
                    size={19}
                    className="text-gray-400"
                  />
                </div>

                <button
                  type="submit"
                  disabled={!message.trim()}
                  className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-white transition hover:opacity-90 disabled:opacity-40"
                >
                  <Send size={18} />
                </button>
              </form>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}