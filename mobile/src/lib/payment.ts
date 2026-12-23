import * as Linking from "expo-linking"
import { paymentApi } from "@/services/api/shopping.api"

/**
 * Tạo phiên thanh toán ZaloPay cho đơn hàng và mở cổng thanh toán.
 * redirectUrl là deep link quay về màn hình kết quả thanh toán trong app.
 */
export async function startZaloPayment(orderId: number) {
  const redirectUrl = Linking.createURL("/payment-result", {
    queryParams: { orderId: String(orderId) },
  })

  let result
  try {
    result = await paymentApi.createZaloPay(orderId, redirectUrl)
  } catch {
    // Một số môi trường ZaloPay chỉ nhận redirect http(s) → dùng mặc định của backend
    result = await paymentApi.createZaloPay(orderId)
  }

  if (!result?.orderUrl) {
    throw new Error("ZaloPay không trả về đường dẫn thanh toán.")
  }
  await Linking.openURL(result.orderUrl)
  return result
}
