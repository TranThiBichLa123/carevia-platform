import { useState } from "react"
import { Image, ImageProps, ImageStyle, StyleProp } from "react-native"
import { assets } from "@/constants/assets"

/** Ảnh từ URL backend; tự dùng ảnh mặc định khi URL trống hoặc lỗi */
export default function RemoteImage({
  uri,
  style,
  resizeMode = "cover",
  ...rest
}: Omit<ImageProps, "source"> & {
  uri?: string | null
  style?: StyleProp<ImageStyle>
}) {
  const [failed, setFailed] = useState(false)
  const usable = uri && /^https?:\/\//.test(uri) && !failed

  return (
    <Image
      {...rest}
      onError={() => setFailed(true)}
      resizeMode={resizeMode}
      source={usable ? { uri } : assets.productSonic}
      style={style}
    />
  )
}
