export const orders = [
  {
    id: "ORD20260505001",
    date: "05/05/2026 · 17:30",
    items: ["Máy Rửa Mặt Sonic Premium"],
    total: "3.290.000₫",
    status: "Đang xử lý",
    tone: "info" as const,
  },
  {
    id: "ORD20260504002",
    date: "04/05/2026 · 21:20",
    items: ["Mặt Nạ LED 7 Màu Trẻ Hóa"],
    total: "2.990.000₫",
    status: "Đã thanh toán",
    tone: "success" as const,
  },
  {
    id: "ORD20260503003",
    date: "03/05/2026 · 16:15",
    items: ["Máy Massage Mặt Cao Cấp", "Thanh Lăn Age-Stop"],
    total: "4.380.000₫",
    status: "Hoàn thành",
    tone: "success" as const,
  },
  {
    id: "ORD20260502004",
    date: "02/05/2026 · 23:45",
    items: ["Bộ Chăm Sóc Da Premium"],
    total: "4.990.000₫",
    status: "Chờ thanh toán",
    tone: "warning" as const,
  },
] as const
