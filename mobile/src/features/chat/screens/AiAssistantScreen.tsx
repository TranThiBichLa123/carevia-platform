import { Ionicons } from "@expo/vector-icons"
import { router } from "expo-router"
import { useRef, useState } from "react"
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import ScreenHeader from "@/components/layout/ScreenHeader"
import RemoteImage from "@/components/ui/RemoteImage"
import { LoginRequired } from "@/components/ui/StateViews"
import { colors, radius, spacing } from "@/constants/theme"
import { formatCurrency } from "@/lib/format"
import { useSession } from "@/lib/store"
import { getErrorMessage } from "@/services/api/client"
import { aiApi } from "@/services/api/engagement.api"
import type { AiDevice } from "@/services/api/types"

type Message = { id: string; role: "user" | "ai"; text: string; devices?: AiDevice[] }

const suggestions = [
  "Da dầu mụn nên dùng thiết bị nào?",
  "Có voucher nào đang áp dụng không?",
  "Lịch hẹn của tôi thế nào rồi?",
  "Máy rửa mặt dưới 2 triệu",
]

export default function AiAssistantScreen() {
  const authenticated = useSession((state) => state.status === "authenticated")
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "hello",
      role: "ai",
      text: "Xin chào! Mình là trợ lý CareVia AI. Bạn có thể hỏi về thiết bị phù hợp với làn da, lịch hẹn hoặc mã giảm giá nhé.",
    },
  ])
  const [conversationId, setConversationId] = useState<number | undefined>()
  const [text, setText] = useState("")
  const [thinking, setThinking] = useState(false)
  const listRef = useRef<FlatList<Message>>(null)

  async function send(content = text.trim()) {
    if (!content || thinking) return
    setText("")
    setMessages((current) => [...current, { id: `u-${Date.now()}`, role: "user", text: content }])
    setThinking(true)
    try {
      const response = await aiApi.chat(content, conversationId)
      setConversationId(response.conversationId)
      setMessages((current) => [
        ...current,
        { id: `a-${Date.now()}`, role: "ai", text: response.reply, devices: response.devices },
      ])
    } catch (err) {
      setMessages((current) => [
        ...current,
        { id: `e-${Date.now()}`, role: "ai", text: `⚠️ ${getErrorMessage(err, "Trợ lý đang bận, thử lại sau.")}` },
      ])
    } finally {
      setThinking(false)
    }
  }

  return (
    <SafeAreaView edges={["top", "bottom"]} style={styles.safeArea}>
      <View style={styles.header}>
        <ScreenHeader back subtitle="Tư vấn tự động 24/7" title="CareVia AI" />
      </View>
      {!authenticated ? (
        <LoginRequired description="Đăng nhập để trò chuyện với trợ lý AI và nhận gợi ý cá nhân hóa." />
      ) : (
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.flex}
        >
          <FlatList
            ListFooterComponent={
              thinking ? (
                <View style={styles.thinking}>
                  <ActivityIndicator color={colors.primary} size="small" />
                  <Text style={styles.thinkingText}>CareVia AI đang trả lời...</Text>
                </View>
              ) : messages.length === 1 ? (
                <View style={styles.suggestions}>
                  {suggestions.map((item) => (
                    <Pressable key={item} onPress={() => send(item)} style={styles.suggestion}>
                      <Text style={styles.suggestionText}>{item}</Text>
                    </Pressable>
                  ))}
                </View>
              ) : null
            }
            contentContainerStyle={styles.messages}
            data={messages}
            keyExtractor={(item) => item.id}
            onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
            ref={listRef}
            renderItem={({ item }) => (
              <View style={[styles.row, item.role === "user" && styles.rowMine]}>
                {item.role === "ai" ? (
                  <View style={styles.avatar}>
                    <Ionicons color={colors.background} name="sparkles" size={14} />
                  </View>
                ) : null}
                <View style={[styles.bubble, item.role === "user" ? styles.mine : styles.theirs]}>
                  <Text style={[styles.text, item.role === "user" && styles.textMine]}>
                    {item.text}
                  </Text>
                  {item.devices?.map((device) => (
                    <Pressable
                      key={device.id}
                      onPress={() =>
                        router.push({ pathname: "/(client)/product-detail", params: { id: device.id } })
                      }
                      style={styles.device}
                    >
                      <RemoteImage style={styles.deviceImage} uri={device.imageUrl} />
                      <View style={styles.flex}>
                        <Text numberOfLines={2} style={styles.deviceName}>
                          {device.name}
                        </Text>
                        <Text style={styles.deviceMeta}>
                          {[device.brand, device.price != null ? formatCurrency(device.price) : null]
                            .filter(Boolean)
                            .join(" · ")}
                        </Text>
                      </View>
                      <Ionicons color={colors.primary} name="chevron-forward" size={16} />
                    </Pressable>
                  ))}
                </View>
              </View>
            )}
          />
          <View style={styles.composer}>
            <TextInput
              multiline
              onChangeText={setText}
              placeholder="Hỏi CareVia AI..."
              placeholderTextColor={colors.mutedForeground}
              style={styles.input}
              value={text}
            />
            <Pressable
              disabled={!text.trim() || thinking}
              onPress={() => send()}
              style={[styles.send, (!text.trim() || thinking) && styles.disabled]}
            >
              <Ionicons color={colors.background} name="send" size={18} />
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.canvas },
  flex: { flex: 1 },
  header: {
    paddingHorizontal: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.background,
  },
  messages: { gap: spacing.md, padding: spacing.lg },
  row: { flexDirection: "row", alignItems: "flex-end", gap: spacing.sm },
  rowMine: { justifyContent: "flex-end" },
  avatar: {
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  bubble: { maxWidth: "82%", gap: spacing.sm, padding: spacing.md, borderRadius: radius.lg },
  mine: { borderBottomRightRadius: 4, backgroundColor: colors.primary },
  theirs: {
    borderWidth: 1,
    borderColor: colors.border,
    borderBottomLeftRadius: 4,
    backgroundColor: colors.background,
  },
  text: { color: colors.foreground, fontSize: 14, lineHeight: 21 },
  textMine: { color: colors.background },
  device: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.infoLight,
  },
  deviceImage: { width: 48, height: 48, borderRadius: radius.sm, backgroundColor: colors.muted },
  deviceName: { color: colors.staffPrimary, fontSize: 13, fontWeight: "800" },
  deviceMeta: { marginTop: 2, color: colors.danger, fontSize: 12, fontWeight: "700" },
  thinking: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingVertical: spacing.sm },
  thinkingText: { color: colors.mutedForeground, fontSize: 13 },
  suggestions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, paddingTop: spacing.sm },
  suggestion: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: radius.pill,
    backgroundColor: colors.background,
  },
  suggestionText: { color: colors.primary, fontSize: 12, fontWeight: "700" },
  composer: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: spacing.sm,
    padding: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
  input: {
    flex: 1,
    minHeight: 42,
    maxHeight: 110,
    paddingHorizontal: spacing.md,
    paddingTop: 11,
    paddingBottom: 11,
    borderRadius: radius.md,
    backgroundColor: colors.muted,
    color: colors.foreground,
    fontSize: 14,
  },
  send: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    backgroundColor: colors.primary,
  },
  disabled: { opacity: 0.5 },
})
