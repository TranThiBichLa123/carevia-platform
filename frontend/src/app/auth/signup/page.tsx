"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { authService } from "@/services/auth/auth.service";
import type { RegisterRequest } from "@/services/auth/auth.types";

// 1. Component con chứa toàn bộ logic & giao diện signup
function SignUpForm() {
  const searchParams = useSearchParams();
  // ... Giữ nguyên toàn bộ code logic/JSX signup hiện tại ở đây ...
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState<RegisterRequest["role"]>("CLIENT");
  const [requestedBrandName, setRequestedBrandName] = useState("");
  const [requestedBrandDescription, setRequestedBrandDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const requestedRole = searchParams.get("role");
    if (requestedRole === "CLIENT" || requestedRole === "STAFF") {
      setRole(requestedRole);
    }
  }, [searchParams]);

  const animationSpeed = 0.8;

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isSubmitting) {
      return;
    }

    if (password !== confirmPassword) {
      toast.error("Mật khẩu xác nhận không khớp");
      return;
    }

    if (role === "STAFF" && !requestedBrandName.trim()) {
      toast.error("Seller cần khai báo tên brand để gửi hồ sơ duyệt");
      return;
    }

    setIsSubmitting(true);

    try {
      await authService.register({
        username: username.trim(),
        email: email.trim(),
        password,
        role,
        fullName: fullName.trim() || undefined,
        requestedBrandName: role === "STAFF" ? requestedBrandName.trim() : undefined,
        requestedBrandDescription:
          role === "STAFF" ? requestedBrandDescription.trim() || undefined : undefined,
      });

      toast.success("Đăng ký thành công", {
        description:
          role === "STAFF"
            ? "Tài khoản Brand Staff đã được tạo. Vui lòng kiểm tra email để xác thực rồi tiếp tục seller onboarding."
            : "Tài khoản đã được tạo. Vui lòng kiểm tra email để xác thực.",
      });

      router.push("/auth/signin");
    } catch (error) {
      toast.error("Đăng ký thất bại", {
        description: error instanceof Error ? error.message : "Vui lòng thử lại",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        duration: 0.6 * animationSpeed,
        staggerChildren: 0.1 * animationSpeed,
        delayChildren: 0,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 10 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.5 * animationSpeed },
    },
  };

  const blobVariants = {
    hidden: { scale: 0.8, opacity: 0 },
    visible: (custom: number) => ({
      scale: 1,
      opacity: custom < 3 ? 0.8 : 0.6,
      transition: {
        duration: 0.7 * animationSpeed,
        delay: custom * 0.1 * animationSpeed,
        ease: "easeOut" as const,
      },
    }),
  };

  const buttonHoverVariants = {
    rest: { scale: 1 },
    hover: {
      scale: 1.03,
      transition: { duration: 0.2 * animationSpeed },
    },
    tap: { scale: 0.98 },
  };

  const inputHoverVariants = {
    rest: { boxShadow: "0 0 0 rgba(0, 0, 0, 0)" },
    hover: {
      boxShadow: "0 4px 12px rgba(0, 0, 0, 0.05)",
      transition: { duration: 0.3 * animationSpeed },
    },
  };
  return (
     <div className="min-h-screen w-full flex items-center justify-center bg-blue-50 p-4 overflow-hidden">
      <motion.div
        className="fixed top-[15%] left-[10%] w-64 h-64 rounded-full opacity-70"
        style={{
          background: "linear-gradient(135deg, #ecf284 0%, #eff299 50%, #f2f2a5 100%)",
          animation: "blobMove 25s ease-in-out infinite",
        }}
        variants={blobVariants}
        initial="hidden"
        animate="visible"
        custom={0}
      />

      <motion.div
        className="fixed bottom-[20%] left-[20%] w-96 h-96 rounded-full opacity-60"
        style={{
          background: "linear-gradient(135deg, rgba(32, 175, 178, 0.2) 0%, rgba(16, 174, 178, 0.3) 100%)",
          animation: "blobFloatLarge 30s ease-in-out infinite alternate",
        }}
        variants={blobVariants}
        initial="hidden"
        animate="visible"
        custom={1}
      />

      <motion.div
        className="fixed top-[30%] right-[15%] w-72 h-72 rounded-full opacity-50"
        style={{
          background: "linear-gradient(135deg, #ecf284 0%, #eff299 50%, #f2f2a5 100%)",
          animation: "blobPulse 18s ease-in-out infinite",
        }}
        variants={blobVariants}
        initial="hidden"
        animate="visible"
        custom={2}
      />

      <motion.div
        className="fixed top-[70%] right-[25%] w-40 h-40 rounded-full bg-white opacity-30"
        style={{ animation: "blobSpin 22s linear infinite" }}
        variants={blobVariants}
        initial="hidden"
        animate="visible"
        custom={3}
      />

      <motion.div
        className="fixed top-[10%] right-[30%] w-24 h-24 rounded-full opacity-70"
        style={{
          background: "linear-gradient(135deg, rgba(32, 175, 178, 0.3) 0%, rgba(16, 174, 178, 0.4) 100%)",
          animation: "blobBounce 12s ease-in-out infinite",
        }}
        variants={blobVariants}
        initial="hidden"
        animate="visible"
        custom={4}
      />

      <motion.div
        className="relative w-full max-w-xl bg-white rounded-3xl overflow-hidden shadow-2xl"
        style={{
          boxShadow: "0 20px 60px rgba(32, 175, 178, 0.15), 0 8px 20px rgba(0, 0, 0, 0.1)",
        }}
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <motion.div className="p-10">
          <motion.div className="mb-8" variants={itemVariants}>
            <motion.h2 className="text-4xl text-gray-700 font-medium mb-2">
              Tạo tài khoản mới
            </motion.h2>
            <motion.p className="text-lg text-gray-600">
              Mua sắm, đặt lịch hoặc bắt đầu hành trình bán hàng trên Carevia

            </motion.p>
          </motion.div>

          <motion.div variants={itemVariants} className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            Muốn bán hàng trên marketplace? Chuẩn bị hồ sơ brand trước khi Platform Admin duyệt quyền vận hành.
            <div className="mt-2">
              <Link href="/sell-with-carevia" className="font-semibold underline underline-offset-4">
                Xem luồng seller onboarding
              </Link>
            </div>
          </motion.div>

          <form onSubmit={handleSignup} className="space-y-5">
            <motion.div variants={itemVariants}>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Tên người dùng
              </label>
              <motion.div
                className="relative"
                variants={inputHoverVariants}
                initial="rest"
                whileHover="hover"
              >
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.replace(/@/g, ""))}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#20afb2] focus:border-transparent transition-all duration-300"
                  style={{ boxShadow: "0 2px 8px rgba(0, 0, 0, 0.04)" }}
                  placeholder="janedoe"
                  autoComplete="username"
                  required
                />
              </motion.div>
            </motion.div>

            <motion.div variants={itemVariants}>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Tên hiển thị / Người liên hệ
              </label>
              <motion.div
                className="relative"
                variants={inputHoverVariants}
                initial="rest"
                whileHover="hover"
              >
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#20afb2] focus:border-transparent transition-all duration-300"
                  style={{ boxShadow: "0 2px 8px rgba(0, 0, 0, 0.04)" }}
                  placeholder="Trần Thị Lan"
                  autoComplete="name"
                />
              </motion.div>
            </motion.div>

            <motion.div variants={itemVariants}>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Địa chỉ email
              </label>
              <motion.div
                className="relative"
                variants={inputHoverVariants}
                initial="rest"
                whileHover="hover"
              >
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#20afb2] focus:border-transparent transition-all duration-300"
                  style={{ boxShadow: "0 2px 8px rgba(0, 0, 0, 0.04)" }}
                  placeholder="your@email.com"
                  autoComplete="email"
                  required
                />
              </motion.div>
            </motion.div>

            <motion.div variants={itemVariants}>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Loại tài khoản
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole("CLIENT")}
                  className={`rounded-lg border px-4 py-3 text-sm font-medium transition-all ${role === "CLIENT"
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-gray-200 bg-gray-50 text-gray-600"
                    }`}
                >
                  <span className="block">Khách mua hàng</span>
                  <span className="mt-1 block text-xs font-normal opacity-80">Shopping, booking, review sản phẩm và phiên trải nghiệm</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRole("STAFF")}
                  className={`rounded-lg border px-4 py-3 text-sm font-medium transition-all ${role === "STAFF"
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-gray-200 bg-gray-50 text-gray-600"
                    }`}
                >
                  <span className="block">Brand Staff / Seller</span>
                  <span className="mt-1 block text-xs font-normal opacity-80">Vận hành catalog, booking, đơn hàng và review của brand đã được duyệt</span>
                </button>
              </div>
            </motion.div>

            {role === "STAFF" && (
              <motion.div
                variants={itemVariants}
                initial="hidden"
                animate="visible"
                className="space-y-4 rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-900"
              >
                <p>
                  Tài khoản Brand Staff không có quyền bán ngay sau khi tạo. Seller cần gửi thông tin brand để Platform Admin duyệt và chỉ được thao tác trong phạm vi brand đã được cấp quyền.
                </p>

                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-sky-950">
                      Tên brand đăng ký
                    </label>
                    <input
                      type="text"
                      value={requestedBrandName}
                      onChange={(e) => setRequestedBrandName(e.target.value)}
                      className="w-full rounded-lg border border-sky-200 bg-white px-4 py-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#20afb2]"
                      placeholder="GlowLab Vietnam"
                      required={role === "STAFF"}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-sky-950">
                      Mô tả brand cho admin duyệt
                    </label>
                    <textarea
                      value={requestedBrandDescription}
                      onChange={(e) => setRequestedBrandDescription(e.target.value)}
                      className="min-h-28 w-full rounded-lg border border-sky-200 bg-white px-4 py-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#20afb2]"
                      placeholder="Nêu rõ nhóm sản phẩm, định vị thương hiệu và lý do muốn bán trên Carevia."
                    />
                  </div>
                </div>
              </motion.div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <motion.div variants={itemVariants}>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Mật khẩu
                </label>
                <motion.div
                  className="relative"
                  variants={inputHoverVariants}
                  initial="rest"
                  whileHover="hover"
                >
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#20afb2] focus:border-transparent transition-all duration-300"
                    style={{ boxShadow: "0 2px 8px rgba(0, 0, 0, 0.04)" }}
                    placeholder="••••••••"
                    autoComplete="new-password"
                    minLength={6}
                    required
                  />
                </motion.div>
              </motion.div>

              <motion.div variants={itemVariants}>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Xác nhận mật khẩu
                </label>
                <motion.div
                  className="relative"
                  variants={inputHoverVariants}
                  initial="rest"
                  whileHover="hover"
                >
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#20afb2] focus:border-transparent transition-all duration-300"
                    style={{ boxShadow: "0 2px 8px rgba(0, 0, 0, 0.04)" }}
                    placeholder="••••••••"
                    autoComplete="new-password"
                    minLength={6}
                    required
                  />
                </motion.div>
              </motion.div>
            </div>

            <motion.div className="pt-2" variants={itemVariants}>
              <div className="flex items-start">
                <motion.input
                  id="terms"
                  name="terms"
                  type="checkbox"
                  className="h-4 w-4 mt-1 rounded cursor-pointer border-gray-200 bg-gray-50 text-primary focus:ring-primary focus:ring-2 focus:ring-offset-0 transition-all"
                  style={{ accentColor: "var(--primary)" }}
                  required
                  whileTap={{ scale: 0.9 }}
                />
                <motion.label
                  htmlFor="terms"
                  className="ml-2 block text-sm text-gray-600 cursor-pointer"
                  whileHover={{ color: "var(--primary)" }}
                >
                  Tôi đồng ý với{" "}
                  <a
                    href="/terms"
                    className="transition-colors duration-200"
                    style={{ color: "var(--primary)" }}
                  >
                    Điều khoản dịch vụ
                  </a>{" "}
                  và{" "}
                  <a
                    href="/privacy"
                    className="transition-colors duration-200"
                    style={{ color: "var(--primary)" }}
                  >
                    Chính sách bảo mật
                  </a>
                </motion.label>
              </div>
            </motion.div>

            <motion.div variants={itemVariants} className="pt-2">
              <motion.button
                type="submit"
                disabled={isSubmitting}
                className="w-full flex items-center justify-center py-3 px-4 border border-transparent rounded-lg shadow-lg text-base font-medium text-white focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary transition-all duration-200 disabled:cursor-not-allowed"
                style={{
                  background: "linear-gradient(135deg, var(--primary) 0%, var(--primary) 50%, var(--primary) 100%)",
                  boxShadow: "0 8px 20px rgba(32, 175, 178, 0.3), 0 2px 8px rgba(0, 0, 0, 0.1)",
                  opacity: isSubmitting ? 0.8 : 1,
                }}
                variants={buttonHoverVariants}
                initial="rest"
                whileHover={isSubmitting ? "rest" : "hover"}
                whileTap="tap"
              >
                {isSubmitting ? "Đang tạo tài khoản..." : "Tạo tài khoản mới"}
                <motion.svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-6 w-6 ml-2"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  initial={{ x: 0 }}
                  whileHover={{ x: isSubmitting ? 0 : 3 }}
                  transition={{ type: "spring", stiffness: 400 }}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M14 5l7 7m0 0l-7 7m7-7H3"
                  />
                </motion.svg>
              </motion.button>
            </motion.div>

            <motion.div
              className="mt-6 text-center"
              variants={itemVariants}
              transition={{ delay: 0.2 }}
            >
              <p className="text-gray-600">
                Đã có tài khoản?{" "}
                <a
                  href="/auth/signin"
                  className="font-medium transition-colors duration-200"
                  style={{ color: "var(--purple)" }}
                >
                  Đăng nhập
                </a>
              </p>
            </motion.div>
          </form>
        </motion.div>
      </motion.div>

      <style jsx global>{`
        @keyframes blobMove {
          0%,
          100% {
            transform: translate(0, 0);
          }
          25% {
            transform: translate(40px, -30px);
          }
          50% {
            transform: translate(-20px, 40px);
          }
          75% {
            transform: translate(30px, 20px);
          }
        }

        @keyframes blobFloatLarge {
          0%,
          100% {
            transform: translate(0, 0) scale(1);
          }
          50% {
            transform: translate(-40px, -30px) scale(1.1);
          }
        }

        @keyframes blobPulse {
          0%,
          100% {
            transform: scale(1);
            opacity: 0.5;
          }
          50% {
            transform: scale(1.2);
            opacity: 0.7;
          }
        }

        @keyframes blobSpin {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }

        @keyframes blobBounce {
          0%,
          100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-40px);
          }
        }
      `}</style>
    </div>
  );
}


export default function SignUpPage() {
  return (
    <Suspense fallback={<div className="flex justify-center p-8">Đang tải...</div>}>
      <SignUpForm />
    </Suspense>
  );
}