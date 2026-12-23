import { api } from "@/services/api/client"
import type {
  Address,
  AddressMutationResponse,
  AddressPayload,
  LoginResponse,
  Me,
  RegisterPayload,
  UpdateProfilePayload,
} from "@/services/api/types"

export const authApi = {
  async login(login: string, password: string) {
    const { data } = await api.post<LoginResponse>("/auth/signin", {
      login: login.trim(),
      password,
      deviceInfo: "carevia-mobile",
    })
    return data
  },

  async register(payload: RegisterPayload) {
    const { data } = await api.post("/auth/register", {
      username: payload.username.trim(),
      email: payload.email.trim(),
      password: payload.password,
      fullName: payload.fullName?.trim() || undefined,
      role: "CLIENT",
      langKey: "vi",
    })
    return data
  },

  async logout(refreshToken: string) {
    await api.post("/auth/logout", { refreshToken })
  },

  async me() {
    const { data } = await api.get<Me>("/auth/me")
    return data
  },

  async forgotPassword(email: string) {
    await api.post("/auth/password/forgot", { email: email.trim() })
  },

  async changePassword(oldPassword: string, newPassword: string) {
    await api.put("/auth/password/change", { oldPassword, newPassword })
  },

  async resendVerification(email: string) {
    await api.post("/auth/resend-verification", { email: email.trim() })
  },
}

export const accountApi = {
  async updateProfile(payload: UpdateProfilePayload) {
    const { data } = await api.put("/accounts/me", payload)
    return data
  },

  async getAddresses(): Promise<Address[]> {
    const { data } = await api.get<AddressMutationResponse>("/accounts/me/addresses")
    return data.addresses ?? []
  },

  async addAddress(payload: AddressPayload) {
    const { data } = await api.post<AddressMutationResponse>(
      "/accounts/me/addresses",
      payload,
    )
    return data.addresses ?? []
  },

  async updateAddress(id: number, payload: AddressPayload) {
    const { data } = await api.put<AddressMutationResponse>(
      `/accounts/me/addresses/${id}`,
      payload,
    )
    return data.addresses ?? []
  },

  async deleteAddress(id: number) {
    const { data } = await api.delete<AddressMutationResponse>(
      `/accounts/me/addresses/${id}`,
    )
    return data.addresses ?? []
  },
}
