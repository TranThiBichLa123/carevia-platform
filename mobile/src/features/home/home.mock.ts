export const categories = [
  { id: "face", label: "Chăm sóc da", icon: "sparkles-outline" },
  { id: "clean", label: "Làm sạch", icon: "water-outline" },
  { id: "massage", label: "Massage", icon: "fitness-outline" },
  { id: "hair", label: "Tóc & da đầu", icon: "leaf-outline" },
] as const

export const featuredDevices = [
  {
    id: "device-1",
    name: "Máy chăm sóc da Lumi Pro",
    brand: "LumiCare",
    price: "2.490.000₫",
    image:
      "https://images.unsplash.com/photo-1710839006592-4fdfc6caca80?crop=entropy&cs=tinysrgb&fit=crop&fm=jpg&q=80&w=800",
  },
  {
    id: "device-2",
    name: "Máy làm sạch da Pure Glow",
    brand: "DermaLab",
    price: "1.890.000₫",
    image:
      "https://images.unsplash.com/photo-1616750819456-5cdee9b85d22?crop=entropy&cs=tinysrgb&fit=crop&fm=jpg&q=80&w=800",
  },
] as const
