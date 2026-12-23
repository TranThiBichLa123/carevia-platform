import { Ionicons } from "@expo/vector-icons"
import { router, useFocusEffect, useLocalSearchParams } from "expo-router"
import { useCallback, useRef, useState } from "react"
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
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
import StatusChip from "@/components/ui/StatusChip"
import { EmptyBlock, ErrorState, LoadingState } from "@/components/ui/StateViews"
import { colors, radius, spacing } from "@/constants/theme"
import {
  formatCurrency,
  formatDateTime,
  orderStatusMeta,
  voucherLabel,
} from "@/lib/format"
import { getErrorMessage } from "@/services/api/client"
import { chatApi } from "@/services/api/engagement.api"
import type { ChatMessage, OrderCard } from "@/services/api/types"

const POLL_MS = 4000

type Params = {
  id: string
  title?: string
  shareDeviceId?: string
  shareDeviceName?: string
}

export default function ConversationScreen() {
  const params = useLocalSearchParams<Params>()
  const conversationId = Number(params.id)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [text, setText] = useState("")
  const [sending, setSending] = useState(false)
  const [shareDevice, setShareDevice] = useState(
    params.shareDeviceId ? { id: Number(params.shareDeviceId), name: params.shareDeviceName } : null,
  )
  const [orderPicker, setOrderPicker] = useState(false)
  const [orders, setOrders] = useState<OrderCard[] | null>(null)
  const listRef = useRef<FlatList<ChatMessage>>(null)

  const load = useCallback(async () => {
    try {
      const next = await chatApi.messages(conversationId)
      setMessages((current) =>
        current.length === next.length && current.at(-1)?.id === next.at(-1)?.id ? current : next,
      )
      setError(null)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [conversationId])

  useFocusEffect(
    useCallback(() => {
      void load()
      const timer = setInterval(() => void load(), POLL_MS)
      return () => clearInterval(timer)
    }, [load]),
  )

  function append(message: ChatMessage) {
    setMessages((current) =>
      current.some((item) => item.id === message.id) ? current : [...current, message],
    )
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 50)
  }

  async function sendText() {
    const content = text.trim()
    if (!content || sending) return
    setSending(true)
    try {
      append(await chatApi.sendText(conversationId, content))
      setText("")
    } catch (err) {
      Alert.alert("Không gửi được tin nhắn", getErrorMessage(err))
    } finally {
      setSending(false)
    }
  }

  async function sendProduct() {
    if (!shareDevice) return
    setSending(true)
    try {
      append(
        await chatApi.sendProducts(conversationId, [shareDevice.id], "Mình muốn hỏi về sản phẩm này"),
      )
      setShareDevice(null)
    } catch (err) {
      Alert.alert("Không gửi được sản phẩm", getErrorMessage(err))
    } finally {
      setSending(false)
    }
  }

  async function openOrderPicker() {
    setOrderPicker(true)
    if (orders) return
    try {
      setOrders(await chatApi.orders(conversationId))
    } catch (err) {
      setOrderPicker(false)
      Alert.alert("Không tải được đơn hàng", getErrorMessage(err))
    }
  }

  async function sendOrder(order: OrderCard) {
    setOrderPicker(false)
    setSending(true)
    try {
      append(await chatApi.sendOrder(conversationId, order.orderId, `Hỏi về đơn #${order.orderCode}`))
    } catch (err) {
      Alert.alert("Không gửi được đơn hàng", getErrorMessage(err))
    } finally {
      setSending(false)
    }
  }

  const visible = messages.filter((message) => message.type !== "JOIN" && message.type !== "LEAVE")

  return (
    <SafeAreaView edges={["top", "bottom"]} style={styles.safeArea}>
      <View style={styles.header}>
        <ScreenHeader back subtitle="Thường phản hồi trong vài phút" title={params.title ?? "Tin nhắn"} />
      </View>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.flex}
      >
        {loading ? (
          <LoadingState />
        ) : error && !messages.length ? (
          <ErrorState message={error} onRetry={load} />
        ) : (
          <FlatList
            ListEmptyComponent={
              <EmptyBlock
                description="Gửi câu hỏi đầu tiên, thương hiệu sẽ phản hồi bạn sớm."
                icon="chatbubble-ellipses-outline"
                title="Bắt đầu trò chuyện"
              />
            }
            contentContainerStyle={styles.messages}
            data={visible}
            keyExtractor={(item) => String(item.id)}
            onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
            ref={listRef}
            renderItem={({ item }) => <Bubble message={item} />}
          />
        )}

        {shareDevice ? (
          <View style={styles.share}>
            <Ionicons color={colors.primary} name="cube-outline" size={20} />
            <Text numberOfLines={1} style={styles.shareText}>
              {shareDevice.name ?? "Sản phẩm đang xem"}
            </Text>
            <Pressable disabled={sending} onPress={sendProduct} style={styles.shareButton}>
              <Text style={styles.shareButtonText}>Gửi</Text>
            </Pressable>
            <Pressable hitSlop={8} onPress={() => setShareDevice(null)}>
              <Ionicons color={colors.mutedForeground} name="close" size={18} />
            </Pressable>
          </View>
        ) : null}

        <View style={styles.composer}>
          <Pressable
            accessibilityLabel="Gửi đơn hàng"
            onPress={openOrderPicker}
            style={styles.attach}
          >
            <Ionicons color={colors.primary} name="receipt-outline" size={21} />
          </Pressable>
          <TextInput
            multiline
            onChangeText={setText}
            placeholder="Nhập tin nhắn..."
            placeholderTextColor={colors.mutedForeground}
            style={styles.input}
            value={text}
          />
          <Pressable
            disabled={!text.trim() || sending}
            onPress={sendText}
            style={[styles.send, (!text.trim() || sending) && styles.disabled]}
          >
            {sending ? (
              <ActivityIndicator color={colors.background} size="small" />
            ) : (
              <Ionicons color={colors.background} name="send" size={18} />
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      <Modal
        animationType="slide"
        onRequestClose={() => setOrderPicker(false)}
        transparent
        visible={orderPicker}
      >
        <Pressable onPress={() => setOrderPicker(false)} style={styles.backdrop}>
          <Pressable style={styles.sheet}>
            <Text style={styles.sheetTitle}>Chọn đơn hàng muốn hỏi</Text>
            {!orders ? (
              <ActivityIndicator color={colors.primary} style={styles.sheetLoader} />
            ) : !orders.length ? (
              <Text style={styles.sheetEmpty}>
                Bạn chưa có đơn hàng nào chứa sản phẩm của thương hiệu này.
              </Text>
            ) : (
              orders.map((order) => (
                <Pressable key={order.orderId} onPress={() => sendOrder(order)} style={styles.orderOption}>
                  <OrderCardView order={order} />
                </Pressable>
              ))
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  )
}

function Bubble({ message }: { message: ChatMessage }) {
  const mine = message.sender === "CLIENT"
  return (
    <View style={[styles.bubbleRow, mine && styles.bubbleRowMine]}>
      <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleTheirs]}>
        {message.products?.map((product) => (
          <Pressable
            key={product.deviceId}
            onPress={() =>
              router.push({ pathname: "/(client)/product-detail", params: { id: product.deviceId } })
            }
            style={styles.card}
          >
            <RemoteImage style={styles.cardImage} uri={product.image} />
            <View style={styles.flex}>
              <Text numberOfLines={2} style={styles.cardTitle}>
                {product.name}
              </Text>
              <Text style={styles.cardPrice}>{formatCurrency(product.price)}</Text>
            </View>
          </Pressable>
        ))}
        {message.order ? (
          <Pressable
            onPress={() =>
              router.push({
                pathname: "/(client)/order-detail",
                params: { id: message.order?.orderId },
              })
            }
            style={styles.card}
          >
            <OrderCardView order={message.order} />
          </Pressable>
        ) : null}
        {message.voucher ? (
          <View style={[styles.card, styles.voucherCard]}>
            <Ionicons color={colors.success} name="pricetag" size={22} />
            <View style={styles.flex}>
              <Text style={styles.voucherCode}>{message.voucher.code}</Text>
              <Text style={styles.cardMeta}>{voucherLabel(message.voucher)}</Text>
              {message.voucher.minOrderValue ? (
                <Text style={styles.cardMeta}>
                  Đơn từ {formatCurrency(message.voucher.minOrderValue)}
                </Text>
              ) : null}
              <Text style={styles.cardMeta}>
                {message.voucher.valid === false
                  ? "Đã hết hiệu lực"
                  : "Nhập mã ở bước thanh toán để sử dụng"}
              </Text>
            </View>
          </View>
        ) : null}
        {message.attachments?.map((attachment) =>
          attachment.type === "IMAGE" ? (
            <RemoteImage key={attachment.id} style={styles.attachment} uri={attachment.url} />
          ) : null,
        )}
        {message.content ? (
          <Text style={[styles.text, mine && styles.textMine]}>{message.content}</Text>
        ) : null}
        <Text style={[styles.time, mine && styles.timeMine]}>
          {formatDateTime(message.createdAt).split(" · ")[1]}
        </Text>
      </View>
    </View>
  )
}

function OrderCardView({ order }: { order: OrderCard }) {
  const meta = orderStatusMeta[order.status] ?? { label: order.status, tone: "neutral" as const }
  return (
    <View style={styles.flex}>
      <View style={styles.orderTop}>
        <Text style={styles.cardTitle}>#{order.orderCode}</Text>
        <StatusChip label={meta.label} tone={meta.tone} />
      </View>
      <Text numberOfLines={1} style={styles.cardMeta}>
        {order.firstItemName}
        {order.totalItems && order.totalItems > 1 ? ` +${order.totalItems - 1} sản phẩm` : ""}
      </Text>
      <Text style={styles.cardPrice}>{formatCurrency(order.totalAmount)}</Text>
    </View>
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
  messages: { flexGrow: 1, gap: spacing.sm, padding: spacing.lg },
  bubbleRow: { flexDirection: "row" },
  bubbleRowMine: { justifyContent: "flex-end" },
  bubble: { maxWidth: "82%", gap: spacing.sm, padding: spacing.md, borderRadius: radius.lg },
  bubbleMine: { borderBottomRightRadius: 4, backgroundColor: colors.primary },
  bubbleTheirs: {
    borderWidth: 1,
    borderColor: colors.border,
    borderBottomLeftRadius: 4,
    backgroundColor: colors.background,
  },
  text: { color: colors.foreground, fontSize: 14, lineHeight: 20 },
  textMine: { color: colors.background },
  time: { alignSelf: "flex-end", color: colors.mutedForeground, fontSize: 10 },
  timeMine: { color: colors.primaryLight },
  card: {
    width: 230,
    flexDirection: "row",
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.background,
  },
  cardImage: { width: 56, height: 56, borderRadius: radius.sm, backgroundColor: colors.muted },
  cardTitle: { color: colors.staffPrimary, fontSize: 13, fontWeight: "800" },
  cardMeta: { marginTop: 2, color: colors.mutedForeground, fontSize: 11 },
  cardPrice: { marginTop: 3, color: colors.danger, fontSize: 13, fontWeight: "900" },
  orderTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  voucherCard: { alignItems: "center", backgroundColor: colors.successLight },
  voucherCode: { color: colors.success, fontSize: 15, fontWeight: "900" },
  attachment: { width: 200, height: 200, borderRadius: radius.md },
  share: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: radius.md,
    backgroundColor: colors.infoLight,
  },
  shareText: { flex: 1, color: colors.staffPrimary, fontSize: 13, fontWeight: "700" },
  shareButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.sm,
    backgroundColor: colors.primary,
  },
  shareButtonText: { color: colors.background, fontSize: 12, fontWeight: "800" },
  composer: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: spacing.sm,
    padding: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
  attach: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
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
  backdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(15,23,43,0.45)" },
  sheet: {
    maxHeight: "70%",
    gap: spacing.md,
    padding: spacing.xxl,
    paddingBottom: 36,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    backgroundColor: colors.background,
  },
  sheetTitle: { color: colors.staffPrimary, fontSize: 17, fontWeight: "900" },
  sheetLoader: { marginVertical: spacing.xl },
  sheetEmpty: { color: colors.mutedForeground, fontSize: 13, lineHeight: 19 },
  orderOption: {
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
  },
})
