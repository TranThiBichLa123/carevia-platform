import { Ionicons } from "@expo/vector-icons"
import { router, useLocalSearchParams } from "expo-router"
import { useState } from "react"
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import ScreenHeader from "@/components/layout/ScreenHeader"
import Card from "@/components/ui/Card"
import PrimaryButton from "@/components/ui/PrimaryButton"
import { EmptyBlock, LoadingState, LoginRequired } from "@/components/ui/StateViews"
import { colors, radius, spacing } from "@/constants/theme"
import { useApi } from "@/hooks/useApi"
import { useSession } from "@/lib/store"
import { reviewApi } from "@/services/api/catalog.api"
import { getErrorMessage } from "@/services/api/client"

const criteria = [
  { key: "effectivenessRating", label: "Hiệu quả" },
  { key: "safetyRating", label: "An toàn" },
  { key: "ergonomicsRating", label: "Dễ sử dụng" },
  { key: "durabilityRating", label: "Độ bền" },
] as const

type CriteriaKey = (typeof criteria)[number]["key"]

export default function WriteReviewScreen() {
  const { deviceId, name } = useLocalSearchParams<{ deviceId: string; name?: string }>()
  const authenticated = useSession((state) => state.status === "authenticated")
  const [rating, setRating] = useState(5)
  const [scores, setScores] = useState<Record<CriteriaKey, number>>({
    effectivenessRating: 5,
    safetyRating: 5,
    ergonomicsRating: 5,
    durabilityRating: 5,
  })
  const [comment, setComment] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const { data: eligibility, loading } = useApi(
    () => reviewApi.eligibility(deviceId),
    [deviceId],
    { enabled: authenticated },
  )

  async function submit() {
    setSubmitting(true)
    try {
      await reviewApi.create(deviceId, { rating, ...scores, comment: comment.trim() || undefined })
      Alert.alert("Cảm ơn bạn!", "Đánh giá của bạn đã được ghi nhận.")
      router.back()
    } catch (err) {
      Alert.alert("Không gửi được đánh giá", getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <SafeAreaView edges={["top"]} style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader back subtitle={name} title="Đánh giá thiết bị" />
        {!authenticated ? (
          <LoginRequired />
        ) : loading ? (
          <LoadingState />
        ) : !eligibility?.canReview ? (
          <EmptyBlock
            description={
              eligibility?.message ||
              (eligibility?.alreadyReviewed
                ? "Bạn đã đánh giá thiết bị này rồi."
                : "Bạn cần có đơn hàng hoàn thành chứa thiết bị này để đánh giá.")
            }
            icon="star-outline"
            title="Chưa thể đánh giá"
          />
        ) : (
          <>
            <Card style={styles.card}>
              <Text style={styles.label}>Mức độ hài lòng chung</Text>
              <Stars onChange={setRating} size={36} value={rating} />
              <Text style={styles.ratingText}>
                {["", "Rất tệ", "Chưa tốt", "Bình thường", "Hài lòng", "Tuyệt vời"][rating]}
              </Text>
            </Card>
            <Card style={styles.card}>
              <Text style={styles.label}>Chi tiết</Text>
              {criteria.map((item) => (
                <View key={item.key} style={styles.criteria}>
                  <Text style={styles.criteriaLabel}>{item.label}</Text>
                  <Stars
                    onChange={(value) => setScores((current) => ({ ...current, [item.key]: value }))}
                    size={22}
                    value={scores[item.key]}
                  />
                </View>
              ))}
            </Card>
            <Card style={styles.card}>
              <Text style={styles.label}>Chia sẻ trải nghiệm</Text>
              <TextInput
                multiline
                onChangeText={setComment}
                placeholder="Thiết bị dùng thế nào? Hiệu quả trên làn da của bạn ra sao?"
                placeholderTextColor={colors.mutedForeground}
                style={styles.input}
                value={comment}
              />
            </Card>
            <View style={styles.submit}>
              <PrimaryButton loading={submitting} onPress={submit}>
                Gửi đánh giá
              </PrimaryButton>
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

function Stars({
  value,
  onChange,
  size,
}: {
  value: number
  onChange: (value: number) => void
  size: number
}) {
  return (
    <View style={styles.stars}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Pressable hitSlop={4} key={star} onPress={() => onChange(star)}>
          <Ionicons
            color={colors.warning}
            name={star <= value ? "star" : "star-outline"}
            size={size}
          />
        </Pressable>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: spacing.screen, paddingBottom: 40 },
  card: { marginTop: spacing.lg, gap: spacing.md },
  label: { color: colors.staffPrimary, fontSize: 16, fontWeight: "900" },
  stars: { flexDirection: "row", gap: spacing.sm },
  ratingText: { color: colors.warning, fontSize: 14, fontWeight: "800" },
  criteria: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  criteriaLabel: { color: colors.foreground, fontSize: 14 },
  input: {
    minHeight: 120,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    color: colors.foreground,
    fontSize: 14,
    textAlignVertical: "top",
  },
  submit: { marginTop: spacing.xl },
})
