import { Ionicons } from "@expo/vector-icons"
import { router, useFocusEffect } from "expo-router"
import { useCallback } from "react"
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import RemoteImage from "@/components/ui/RemoteImage"
import {
  EmptyBlock,
  ErrorState,
  LoadingState,
  LoginRequired,
} from "@/components/ui/StateViews"
import { colors, radius, spacing } from "@/constants/theme"
import { useApi } from "@/hooks/useApi"
import { timeAgo } from "@/lib/format"
import { useSession } from "@/lib/store"
import { chatApi } from "@/services/api/engagement.api"

const POLL_MS = 15000

export default function ConversationsScreen() {
  const authenticated = useSession((state) => state.status === "authenticated")
  const { data, loading, error, refresh, refreshing, reload } = useApi(
    () => chatApi.conversations(),
    [],
    { enabled: authenticated },
  )

  // Làm mới định kỳ khi đang mở tab (backend dùng SockJS nên mobile dùng polling)
  useFocusEffect(
    useCallback(() => {
      if (!authenticated) return
      const timer = setInterval(() => void reload(), POLL_MS)
      return () => clearInterval(timer)
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [authenticated]),
  )

  const conversations = [...(data ?? [])].sort(
    (a, b) =>
      new Date(b.lastMessageAt ?? 0).getTime() - new Date(a.lastMessageAt ?? 0).getTime(),
  )

  return (
    <SafeAreaView edges={["top"]} style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          authenticated ? (
            <RefreshControl colors={[colors.primary]} onRefresh={refresh} refreshing={refreshing} />
          ) : undefined
        }
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>Tin nhắn</Text>
        <Text style={styles.subtitle}>Trao đổi trực tiếp với từng thương hiệu</Text>

        <Pressable onPress={() => router.push("/(client)/ai-assistant")} style={styles.ai}>
          <View style={styles.aiIcon}>
            <Ionicons color={colors.background} name="sparkles" size={22} />
          </View>
          <View style={styles.flex}>
            <Text style={styles.aiTitle}>Trợ lý CareVia AI</Text>
            <Text style={styles.aiText}>Hỏi về thiết bị, lịch hẹn, voucher 24/7</Text>
          </View>
          <Ionicons color={colors.background} name="chevron-forward" size={20} />
        </Pressable>

        {!authenticated ? (
          <LoginRequired description="Đăng nhập để nhắn tin với các thương hiệu trên CareVia." />
        ) : loading ? (
          <LoadingState />
        ) : error ? (
          <ErrorState message={error} onRetry={refresh} />
        ) : !conversations.length ? (
          <EmptyBlock
            action="Khám phá thiết bị"
            description='Mở trang thiết bị và chọn "Chat với thương hiệu" để bắt đầu trò chuyện.'
            icon="chatbubbles-outline"
            onPress={() => router.push("/(client)/devices")}
            title="Chưa có cuộc trò chuyện"
          />
        ) : (
          <View style={styles.list}>
            {conversations.map((conversation) => (
              <Pressable
                key={conversation.id}
                onPress={() =>
                  router.push({
                    pathname: "/(client)/conversation",
                    params: { id: conversation.id, title: conversation.brandName ?? "Thương hiệu" },
                  })
                }
                style={styles.item}
              >
                {conversation.brandAvatar ? (
                  <RemoteImage style={styles.avatar} uri={conversation.brandAvatar} />
                ) : (
                  <View style={[styles.avatar, styles.avatarFallback]}>
                    <Text style={styles.avatarText}>
                      {(conversation.brandName ?? "B").charAt(0).toUpperCase()}
                    </Text>
                  </View>
                )}
                <View style={styles.flex}>
                  <View style={styles.row}>
                    <Text numberOfLines={1} style={styles.name}>
                      {conversation.brandName ?? "Thương hiệu"}
                    </Text>
                    <Text style={styles.time}>{timeAgo(conversation.lastMessageAt)}</Text>
                  </View>
                  <View style={styles.row}>
                    <Text
                      numberOfLines={1}
                      style={[styles.preview, conversation.unreadCount > 0 && styles.previewUnread]}
                    >
                      {conversation.lastMessage || "Bắt đầu cuộc trò chuyện"}
                    </Text>
                    {conversation.unreadCount > 0 ? (
                      <View style={styles.badge}>
                        <Text style={styles.badgeText}>{conversation.unreadCount}</Text>
                      </View>
                    ) : null}
                  </View>
                </View>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: spacing.screen, paddingBottom: 40 },
  flex: { flex: 1 },
  title: { marginTop: spacing.lg, color: colors.staffPrimary, fontSize: 26, fontWeight: "900" },
  subtitle: { marginTop: 4, color: colors.mutedForeground, fontSize: 13 },
  ai: {
    marginVertical: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.primary,
  },
  aiIcon: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    backgroundColor: "rgba(255,255,255,0.2)",
  },
  aiTitle: { color: colors.background, fontSize: 15, fontWeight: "900" },
  aiText: { marginTop: 2, color: colors.primaryLight, fontSize: 12 },
  list: { gap: spacing.sm },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.background,
  },
  avatar: { width: 50, height: 50, borderRadius: radius.pill, backgroundColor: colors.muted },
  avatarFallback: { alignItems: "center", justifyContent: "center", backgroundColor: colors.primaryLight },
  avatarText: { color: colors.primary, fontSize: 20, fontWeight: "900" },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  name: { flex: 1, color: colors.staffPrimary, fontSize: 15, fontWeight: "900" },
  time: { color: colors.mutedForeground, fontSize: 11 },
  preview: { flex: 1, marginTop: 3, color: colors.mutedForeground, fontSize: 13 },
  previewUnread: { color: colors.foreground, fontWeight: "800" },
  badge: {
    minWidth: 20,
    height: 20,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 5,
    borderRadius: radius.pill,
    backgroundColor: colors.danger,
  },
  badgeText: { color: colors.background, fontSize: 11, fontWeight: "900" },
})
