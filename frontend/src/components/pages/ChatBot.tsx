'use client';

import React, { useEffect, useRef, useState } from 'react';

import dynamic from 'next/dynamic';
import { createPortal } from 'react-dom';
import { ChatDevice } from '@/types_enum/devices';

const Mascot3D = dynamic(() => import('@/components/pages/Mascot3D'), {
    ssr: false,
});

interface Message {
    sender: "user" | "bot";
    text: string;

    type?: "TEXT" | "DEVICE_LIST";
    devices?: ChatDevice[];
}

export default function Chatbot() {

    const [mounted, setMounted] = useState(false);
    const [isOpen, setIsOpen] = useState(false);

    const [messages, setMessages] = useState<Message[]>([
        {
            sender: 'bot',
            text: 'Xin chào! Bạn cần hỗ trợ gì về các thiết bị chăm sóc da Carevia hôm nay?',
            type: 'TEXT',
        },
    ]);

    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);

    const [conversationId, setConversationId] =
        useState<number | null>(null);

    const messagesEndRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (isOpen) {
            messagesEndRef.current?.scrollIntoView({
                behavior: 'smooth',
            });
        }
    }, [messages, loading, isOpen]);

    const handleSend = async (
        e: React.FormEvent<HTMLFormElement>
    ) => {

        e.preventDefault();

        if (!input.trim() || loading) return;

        const userMessage = input.trim();

        // USER MESSAGE
        setMessages((prev) => [
            ...prev,
            {
                sender: 'user',
                text: userMessage,
                type: 'TEXT',
            },
        ]);

        setInput('');
        setLoading(true);

        try {

            const token =
                localStorage.getItem("carevia_access_token");

            if (!token) {
                throw new Error(
                    "Không tìm thấy carevia_access_token"
                );
            }

            const response = await fetch(
                "http://localhost:8081/api/v1/ai/chat",
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${token}`,
                    },

                    body: JSON.stringify({
                        conversationId: conversationId,
                        message: userMessage,
                    }),
                }
            );

            console.log(
                "🤖 Chatbot response status:",
                response.status
            );

            if (!response.ok) {

                const errorText =
                    await response.text();

                console.error(
                    "❌ Chatbot API error:",
                    response.status,
                    errorText
                );

                throw new Error(
                    `Chatbot API error ${response.status}`
                );
            }

            const data = await response.json();

            if (data.conversationId != null) {
                setConversationId(data.conversationId);
            }

            console.log(
                " CHAT RESPONSE:",
                data
            );

            // BOT MESSAGE
            setMessages((prev) => [
                ...prev,
                {
                    sender: "bot",
                    text: data.reply,
                    type: data.type ?? "TEXT",
                    devices: data.devices ?? [],
                },
            ]);

        } catch (error) {

            console.error(
                "❌ Lỗi kết nối Chatbot API:",
                error
            );

            setMessages((prev) => [
                ...prev,
                {
                    sender: "bot",
                    text: "Không thể kết nối đến máy chủ Carevia.",
                    type: "TEXT",
                },
            ]);

        } finally {

            setLoading(false);
        }
    };
    if (!mounted) return null;

    return createPortal(
        <>
            {/* =========================
    MASCOT FLOATING
========================== */}

            {!isOpen && (
                <div className="fixed bottom-5 right-5 z-[99999]">
                    <button
                        type="button"
                        onClick={() => setIsOpen(true)}
                        aria-label="Mở Carevia Assistant"
                        className="
        group
        relative
        flex
        h-[92px]
        w-[92px]
        items-center
        justify-center
        border-0
        bg-transparent
        p-0
        cursor-pointer
        transition-transform
        duration-300
        hover:scale-105
        active:scale-95
      "
                    >
                        {/* Glow nhẹ phía sau */}
                        <div
                            className="
          absolute
          inset-4
          rounded-full
          bg-purple-400/20
          blur-xl
          transition-all
          duration-300
          group-hover:bg-purple-400/30
        "
                        />

                        {/* Mascot 3D */}
                        <div
                            className="
          absolute
          inset-0
          z-10
          pointer-events-none
        "
                        >
                            <Mascot3D />
                        </div>

                        {/* Online */}
                        <span
                            className="
          absolute
          right-1
          bottom-1
          z-20
          h-3
          w-3
          rounded-full
          border-2
          border-white
          bg-green-500
          shadow-sm
        "
                        />

                        {/* Tooltip */}
                        <div
                            className="
          absolute
          right-[105%]
          top-1/2
          z-30
          -translate-y-1/2
          mr-2

          whitespace-nowrap
          rounded-xl
          bg-gray-900/90
          px-3
          py-2

          text-xs
          font-medium
          text-white

          opacity-0
          translate-x-2

          shadow-lg
          backdrop-blur-sm

          transition-all
          duration-200

          pointer-events-none

          group-hover:opacity-100
          group-hover:translate-x-0
        "
                        >
                            Hỏi Carevia nhé ✨
                        </div>
                    </button>
                </div>
            )}
            {/* =========================
          CHAT WINDOW
      ========================== */}

            {isOpen && (
                <div
                    className="
      fixed
      bottom-5
      right-5
      z-[99999]

      flex
      h-[520px]
      w-[380px]
      max-h-[calc(100vh-40px)]
      max-w-[calc(100vw-40px)]
      flex-col
      overflow-hidden

      rounded-2xl
      border
      border-gray-200
      bg-white
      shadow-[0_20px_60px_rgba(0,0,0,0.18)]
    "
                >
                    {/* ================= HEADER ================= */}
                    <div
                        className="
        flex
        min-h-[68px]
        items-center
        justify-between
        bg-gradient-to-r
        from-purple-600
        via-purple-500
        to-pink-500
        px-4
        py-3
        text-white
      "
                    >
                        <div className="flex min-w-0 items-center gap-3">

                            {/* Avatar mascot */}
                            <div
                                className="
            relative
            flex
            h-11
            w-11
            shrink-0
            items-center
            justify-center
            overflow-hidden
            rounded-full
            border
            border-white/40
            bg-white/15
            shadow-sm
            backdrop-blur-sm
          "
                            >
                                {/*
            Không render Mascot3D ở đây.
            Canvas 3D trong avatar 44px vừa nặng vừa dễ bị crop.
          */}
                                <span className="text-xl">✨</span>
                            </div>

                            {/* Title */}
                            <div className="min-w-0">
                                <h3 className="truncate text-sm font-semibold">
                                    Carevia Assistant
                                </h3>

                                <div className="mt-1 flex items-center gap-1.5">
                                    <span
                                        className="
                h-2
                w-2
                shrink-0
                rounded-full
                bg-green-400
                shadow-[0_0_6px_rgba(74,222,128,0.8)]
              "
                                    />

                                    <span className="truncate text-[11px] text-white/80">
                                        Trợ lý chăm sóc da 24/7
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Close */}
                        <button
                            type="button"
                            onClick={() => setIsOpen(false)}
                            aria-label="Đóng chatbot"
                            className="
          ml-3
          flex
          h-8
          w-8
          shrink-0
          items-center
          justify-center
          rounded-full
          bg-white/10
          text-xl
          font-light
          text-white/90
          transition-all
          duration-200
          hover:bg-white/20
          hover:text-white
          active:scale-90
        "
                        >
                            ×
                        </button>
                    </div>

                    {/* ================= MESSAGES ================= */}
                    <div
                        className="
        flex-1
        overflow-y-auto
        bg-slate-50/80
        px-4
        py-4
      "
                    >
                        <div className="flex min-h-full flex-col gap-3">

                            {messages.map((msg, index) => {

                                // ==========================================
                                // DEVICE LIST MESSAGE
                                // ==========================================
                                if (
                                    msg.sender === "bot" &&
                                    msg.type === "DEVICE_LIST" &&
                                    msg.devices &&
                                    msg.devices.length > 0
                                ) {
                                    return (
                                        <div
                                            key={index}
                                            className="mr-auto w-full max-w-[92%]"
                                        >
                                            {/* Bot reply */}
                                            <div
                                                className="
                        mb-2
                        rounded-2xl
                        rounded-bl-md
                        border
                        border-gray-100
                        bg-white
                        px-3.5
                        py-2.5
                        text-[13px]
                        leading-relaxed
                        text-gray-700
                        shadow-sm
                    "
                                            >
                                                {msg.text}
                                            </div>

                                            {/* PRODUCT CARDS */}
                                            <div className="space-y-2">
                                                {msg.devices.map((device) => (
                                                    <a
                                                        key={device.id}
                                                        href={`/client/devices/${device.id}`} className="
                                flex
                                items-center
                                gap-3
                                rounded-2xl
                                border
                                border-gray-200
                                bg-white
                                p-2.5
                                shadow-sm
                                transition-all
                                duration-200
                                hover:border-purple-300
                                hover:shadow-md
                            "
                                                    >
                                                        {/* PRODUCT IMAGE */}
                                                        <div
                                                            className="
                                    flex
                                    h-[72px]
                                    w-[72px]
                                    shrink-0
                                    items-center
                                    justify-center
                                    overflow-hidden
                                    rounded-xl
                                    bg-gradient-to-br
                                    from-purple-50
                                    to-pink-50
                                "
                                                        >
                                                            {device.imageUrl ? (
                                                                <img
                                                                    src={device.imageUrl}
                                                                    alt={device.name}
                                                                    className="
                                            h-full
                                            w-full
                                            object-contain
                                            p-1
                                        "
                                                                />
                                                            ) : (
                                                                <span className="text-2xl">
                                                                    ✨
                                                                </span>
                                                            )}
                                                        </div>

                                                        {/* PRODUCT INFORMATION */}
                                                        <div className="min-w-0 flex-1">

                                                            {device.brand && (
                                                                <p
                                                                    className="
                                            mb-0.5
                                            text-[10px]
                                            font-semibold
                                            uppercase
                                            tracking-wide
                                            text-purple-500
                                        "
                                                                >
                                                                    {device.brand}
                                                                </p>
                                                            )}

                                                            <p
                                                                className="
                                        line-clamp-2
                                        text-[13px]
                                        font-semibold
                                        leading-snug
                                        text-gray-800
                                    "
                                                            >
                                                                {device.name}
                                                            </p>

                                                            <p
                                                                className="
                                        mt-1
                                        text-[13px]
                                        font-bold
                                        text-purple-600
                                    "
                                                            >
                                                                {Number(device.price)
                                                                    .toLocaleString("vi-VN")} ₫
                                                            </p>

                                                            {device.skinType && (
                                                                <p
                                                                    className="
                                            mt-0.5
                                            truncate
                                            text-[11px]
                                            text-gray-500
                                        "
                                                                >
                                                                    Phù hợp: {device.skinType}
                                                                </p>
                                                            )}
                                                        </div>

                                                        {/* ARROW */}
                                                        <span
                                                            className="
                                    shrink-0
                                    text-lg
                                    text-purple-400
                                "
                                                        >
                                                            ›
                                                        </span>
                                                    </a>
                                                ))}
                                            </div>

                                            {/* VIEW MORE */}
                                            <a
                                                href={`/client/devices/${msg.devices[0].id}`}
                                                className="
                        mt-2
                        block
                        pr-1
                        text-right
                        text-[11px]
                        font-medium
                        text-purple-600
                        transition
                        hover:text-purple-700
                    "
                                            >
                                                Xem chi tiết sản phẩm →
                                            </a>
                                        </div>
                                    );
                                }

                                // ==========================================
                                // NORMAL TEXT MESSAGE
                                // ==========================================
                                return (
                                    <div
                                        key={index}
                                        className={`
                max-w-[82%]
                break-words
                px-3.5
                py-2.5
                text-[13px]
                leading-relaxed

                ${msg.sender === "user"
                                                ? `
                            ml-auto
                            rounded-2xl
                            rounded-br-md
                            bg-gradient-to-r
                            from-purple-600
                            to-purple-500
                            text-white
                            shadow-sm
                        `
                                                : `
                            mr-auto
                            rounded-2xl
                            rounded-bl-md
                            border
                            border-gray-100
                            bg-white
                            text-gray-700
                            shadow-sm
                        `
                                            }
            `}
                                    >
                                        {msg.text}
                                    </div>
                                );
                            })}
                            {/* Loading */}
                            {loading && (
                                <div
                                    className="
              mr-auto
              flex
              items-center
              gap-1.5
              rounded-2xl
              rounded-bl-md
              border
              border-gray-100
              bg-white
              px-4
              py-3
              shadow-sm
            "
                                >
                                    <span
                                        className="
                h-1.5
                w-1.5
                animate-bounce
                rounded-full
                bg-purple-400
                [animation-delay:-0.3s]
              "
                                    />

                                    <span
                                        className="
                h-1.5
                w-1.5
                animate-bounce
                rounded-full
                bg-purple-500
                [animation-delay:-0.15s]
              "
                                    />

                                    <span
                                        className="
                h-1.5
                w-1.5
                animate-bounce
                rounded-full
                bg-purple-600
              "
                                    />
                                </div>
                            )}

                            <div ref={messagesEndRef} />
                        </div>
                    </div>

                    {/* ================= INPUT ================= */}
                    <form
                        onSubmit={handleSend}
                        className="
        flex
        items-end
        gap-2
        border-t
        border-gray-100
        bg-white
        p-3
      "
                    >
                        <div
                            className="
          flex
          min-h-[42px]
          flex-1
          items-center
          rounded-xl
          border
          border-gray-200
          bg-gray-50/60
          transition-all
          duration-200
          focus-within:border-purple-400
          focus-within:bg-white
          focus-within:ring-2
          focus-within:ring-purple-100
        "
                        >
                            <input
                                type="text"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                placeholder="Nhắn tin cho Carevia..."
                                className="
            min-w-0
            flex-1
            bg-transparent
            px-3.5
            py-2.5
            text-sm
            text-gray-700
            outline-none
            placeholder:text-gray-400
          "
                            />
                        </div>

                        {/* Send */}
                        <button
                            type="submit"
                            disabled={loading || !input.trim()}
                            className="
          flex
          h-[42px]
          shrink-0
          items-center
          justify-center
          rounded-xl
          bg-gradient-to-r
          from-purple-600
          to-pink-500
          px-4
          text-sm
          font-semibold
          text-white
          shadow-sm
          transition-all
          duration-200

          hover:shadow-md
          hover:brightness-105

          active:scale-95

          disabled:cursor-not-allowed
          disabled:opacity-40
          disabled:shadow-none
        "
                        >
                            Gửi
                        </button>
                    </form>
                </div>
            )}
        </>,
        document.body
    );
}