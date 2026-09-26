"use client";

import Header from "@/components/common/header/Header";
import Footer from "@/components/common/footer/Footer";
import AuthInitializer from "@/components/pages/auth/AuthInitializer";
import Chatbot from '@/components/pages/ChatBot';

export default function ClientLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <AuthInitializer />
      <Header />

      <main className="bg-white min-h-screen pb-20">
        {children}
      </main>

      <Footer />

      {/* ĐẶT CHATBOT Ở ĐÂY (NẰM BÊN NGOẠI CÙNG HOÀN TOÀN) */}
      <Chatbot />
    </>
  );
}