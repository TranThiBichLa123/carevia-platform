import { api, cleanParams, toArray, toPage } from "@/services/api/client"
import type {
  Brand,
  BusinessSettings,
  Category,
  CreateReviewPayload,
  Device,
  DeviceFilters,
  ExperienceStep,
  PageParams,
  Review,
  ReviewEligibility,
  Voucher,
} from "@/services/api/types"

export const deviceApi = {
  async list(filters: DeviceFilters = {}) {
    const { data } = await api.get("/devices", {
      params: cleanParams({ size: 20, ...filters }),
    })
    return toPage<Device>(data)
  },

  async get(id: number | string) {
    const { data } = await api.get<Device>(`/devices/${id}`)
    return data
  },

  async popular(limit = 8) {
    const { data } = await api.get<Device[]>("/devices/popular", { params: { limit } })
    return toArray<Device>(data)
  },

  async similar(id: number | string, limit = 6) {
    const { data } = await api.get<Device[]>(`/devices/${id}/similar`, {
      params: { limit },
    })
    return toArray<Device>(data)
  },

  async experienceSteps(id: number | string) {
    const { data } = await api.get<ExperienceStep[]>(`/devices/${id}/experience-steps`)
    return toArray<ExperienceStep>(data)
  },

  async categories() {
    const { data } = await api.get<Category[]>("/devices/categories")
    return toArray<Category>(data)
  },

  async brands() {
    const { data } = await api.get<Brand[]>("/devices/brands")
    return toArray<Brand>(data)
  },

  async featuredBrands() {
    const { data } = await api.get<Brand[]>("/devices/brands/featured")
    return toArray<Brand>(data)
  },

  async skinTypes() {
    const { data } = await api.get<string[]>("/devices/skin-types")
    return toArray<string>(data)
  },
}

export const reviewApi = {
  async list(deviceId: number | string, params: PageParams = {}) {
    const { data } = await api.get(`/devices/${deviceId}/reviews`, {
      params: cleanParams({ size: 5, sort: "createdAt,desc", ...params }),
    })
    return toPage<Review>(data)
  },

  async eligibility(deviceId: number | string) {
    const { data } = await api.get<ReviewEligibility>(
      `/devices/${deviceId}/reviews/eligibility`,
    )
    return data
  },

  async create(deviceId: number | string, payload: CreateReviewPayload) {
    const { data } = await api.post<Review>(`/devices/${deviceId}/reviews`, payload)
    return data
  },
}

export const voucherApi = {
  async active() {
    const { data } = await api.get<Voucher[]>("/vouchers/active")
    return toArray<Voucher>(data)
  },

  async byCode(code: string) {
    const { data } = await api.get<Voucher>(
      `/vouchers/code/${encodeURIComponent(code.trim().toUpperCase())}`,
    )
    return data
  },

  async forDevice(deviceId: number | string) {
    const { data } = await api.get<Voucher[]>(`/vouchers/device/${deviceId}`)
    return toArray<Voucher>(data)
  },
}

export const systemApi = {
  async businessInfo() {
    const { data } = await api.get<BusinessSettings>("/system-settings/business-info")
    return data
  },
}
