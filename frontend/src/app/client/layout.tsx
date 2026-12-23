"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import Header from "@/components/common/header/Header";
import Footer from "@/components/common/footer/Footer";
import AuthInitializer from "@/components/pages/auth/AuthInitializer";

const Chatbot = dynamic(() => import("@/components/pages/ChatBot"), {
  ssr: false,
});

export default function ClientLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const pathname = usePathname();
  const isChatPage = pathname?.startsWith("/client/chat");

  return (
    <>
      <AuthInitializer />
      <Header />

      <main className={isChatPage ? "bg-gray-50/50" : "bg-white min-h-screen pb-20"}>
        {children}
      </main>

      <Footer />

      {/* ĐẶT CHATBOT Ở ĐÂY (NẰM BÊN NGOẠI CÙNG HOÀN TOÀN) */}
      <Chatbot />
    </>
  );
}