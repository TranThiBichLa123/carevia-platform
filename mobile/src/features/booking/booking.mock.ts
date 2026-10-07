import { assets } from "@/constants/assets"

export const services = [
  {
    id: "nano",
    name: "Máy Làm Sạch NANO Kết Hợp OZONE",
    category: "Công nghệ làm sạch",
    price: "399.000₫",
    oldPrice: "699.000₫",
    discount: "-43%",
    image: assets.serviceNano,
  },
  {
    id: "sonic",
    name: "Máy Rửa Mặt Sóng Âm Mini",
    category: "Công nghệ sóng âm",
    price: "189.000₫",
    oldPrice: "399.000₫",
    discount: "-53%",
    image: assets.serviceSonic,
  },
  {
    id: "led",
    name: "Mặt Nạ LED 7 Màu Trẻ Hóa",
    category: "Công nghệ ánh sáng",
    price: "599.000₫",
    oldPrice: "799.000₫",
    discount: "-25%",
    image: assets.serviceLed,
  },
] as const

export const bookings = [
  {
    id: "7",
    name: "Máy Rửa Mặt Sóng Siêu Âm Pro",
    date: "25/04/2026",
    time: "09:00",
    location: "Chi nhánh Quận 1 · 123 Lê Lợi, TP.HCM",
    status: "Chờ xác nhận",
    image: assets.bookingSonic,
  },
  {
    id: "8",
    name: "Mặt Nạ LED 7 Màu Trẻ Hóa",
    date: "26/04/2026",
    time: "09:00",
    location: "Chi nhánh Quận 1 · 123 Lê Lợi, TP.HCM",
    status: "Sắp tới",
    image: assets.bookingLed,
  },
] as const
