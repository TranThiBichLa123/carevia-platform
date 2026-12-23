import apiClient from "@/services/apiClient";

export interface PayPalConfigResponse {
  configured: boolean;
  vndToUsdRate: number;
}

export interface PayPalCreateOrderResponse {
  approvalUrl: string;
  paypalOrderId: string;
  usdAmount: string;
  vndToUsdRate: number;
}

export interface PayPalCaptureResponse {
  status: string;
  captureId?: string;
  paypalOrderId?: string;
  usdAmount?: string;
  message?: string;
}

export const getPayPalConfig = async (): Promise<PayPalConfigResponse> => {
  const response = await apiClient.get<PayPalConfigResponse>("/payments/paypal/config");
  return response.data;
};

export const createPayPalOrder = async (
  orderId: string | number,
  token: string,
  returnUrl?: string,
  cancelUrl?: string
): Promise<PayPalCreateOrderResponse> => {
  try {
    const response = await apiClient.post<PayPalCreateOrderResponse>(
      "/payments/paypal/create",
      {
        orderId: Number(orderId),
        returnUrl:
          returnUrl ??
          `${window.location.origin}/client/success?orderId=${orderId}&provider=paypal`,
        cancelUrl:
          cancelUrl ??
          `${window.location.origin}/client/user/checkout?orderId=${orderId}&paypalCancelled=true`,
      },
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    return response.data;
  } catch (error: any) {
    const backendMessage =
      error?.response?.data?.message ||
      error?.response?.data ||
      error?.message ||
      "Không thể tạo đơn thanh toán PayPal";
    throw new Error(String(backendMessage));
  }
};

export const capturePayPalOrder = async (
  orderId: string | number,
  paypalOrderId: string,
  token: string
): Promise<PayPalCaptureResponse> => {
  try {
    const response = await apiClient.post<PayPalCaptureResponse>(
      "/payments/paypal/capture",
      {
        orderId: Number(orderId),
        paypalOrderId,
      },
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    return response.data;
  } catch (error: any) {
    const backendMessage =
      error?.response?.data?.message ||
      error?.response?.data ||
      error?.message ||
      "Không thể xác nhận thanh toán PayPal";
    throw new Error(String(backendMessage));
  }
};
