import { ImageSourcePropType } from "react-native"
import { assets } from "@/constants/assets"

export type Device = {
  id: string
  name: string
  category: string
  price: string
  oldPrice?: string
  discount?: string
  image: ImageSourcePropType
}

export const devices: Device[] = [
  {
    id: "sonic",
    name: "Máy Rửa Mặt Sonic Tự Động Premium",
    category: "Thiết bị làm sạch",
    price: "3.290.000₫",
    oldPrice: "4.990.000₫",
    discount: "-35%",
    image: assets.productSonic,
  },
  {
    id: "led",
    name: "Mặt Nạ LED 7 Màu Trẻ Hóa",
    category: "Chăm sóc da",
    price: "2.990.000₫",
    oldPrice: "3.790.000₫",
    discount: "-20%",
    image: assets.wishLed,
  },
  {
    id: "massage",
    name: "Máy Massage Mặt Công Nghệ Cao",
    category: "Massage",
    price: "2.190.000₫",
    oldPrice: "2.990.000₫",
    discount: "-25%",
    image: assets.wishMassage,
  },
  {
    id: "premium",
    name: "Bộ Chăm Sóc Da Premium",
    category: "Premium",
    price: "4.990.000₫",
    image: assets.wishPremium,
  },
]
