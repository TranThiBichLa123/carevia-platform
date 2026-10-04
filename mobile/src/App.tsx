import React, { useState } from "react"
import {
  Image,
  ImageSourcePropType,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native"

const colors = {
  background: "#ffffff",
  foreground: "#171717",
  primary: "#159fd8",
  staffPrimary: "#173e77",
  primaryLight: "#e8f4fb",
  muted: "#f5f5f5",
  mutedForeground: "#737373",
  border: "#e5e5e5",
}

type CareViaAuthScreensProps = {
  illustration: ImageSourcePropType
  onLogin?: () => void
  onSignUp?: () => void
  onForgotPassword?: () => void
}

type ScreenName = "welcome" | "login" | "signup"

function Brand() {
  return (
    <View style={styles.brand}>
      <View style={styles.brandMark}>
        <Text style={styles.brandMarkText}>CV</Text>
      </View>
      <Text style={styles.brandText}>
        Care<Text style={styles.brandTextDark}>Via</Text>
      </Text>
    </View>
  )
}

function Phone({ children }: { children: React.ReactNode }) {
  return <View style={styles.phone}>{children}</View>
}

function BackButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable hitSlop={10} onPress={onPress} style={styles.backButton}>
      <Text style={styles.backButtonText}>‹</Text>
    </Pressable>
  )
}

function PrimaryButton({
  children,
  onPress,
}: {
  children: React.ReactNode
  onPress?: () => void
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
    >
      <Text style={styles.primaryButtonText}>{children}</Text>
    </Pressable>
  )
}

function Field({
  placeholder,
  secure,
}: {
  placeholder: string
  secure?: boolean
}) {
  const [visible, setVisible] = useState(false)

  return (
    <View style={styles.field}>
      <TextInput
        autoCapitalize={placeholder === "Email" ? "none" : "words"}
        keyboardType={placeholder === "Email" ? "email-address" : "default"}
        placeholder={placeholder}
        placeholderTextColor={colors.mutedForeground}
        secureTextEntry={secure && !visible}
        style={styles.input}
      />
      {secure ? (
        <Pressable
          hitSlop={10}
          onPress={() => setVisible((current) => !current)}
        >
          <Text style={styles.fieldAction}>{visible ? "Ẩn" : "Hiện"}</Text>
        </Pressable>
      ) : null}
    </View>
  )
}

function SocialLogin() {
  return (
    <View style={styles.socialRow}>
      {["G", "f", "Apple"].map((item) => (
        <Pressable
          key={item}
          style={({ pressed }) => [
            styles.socialButton,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.socialText}>{item}</Text>
        </Pressable>
      ))}
    </View>
  )
}

function Divider() {
  return (
    <View style={styles.dividerRow}>
      <View style={styles.divider} />
      <Text style={styles.dividerText}>Hoặc tiếp tục với</Text>
      <View style={styles.divider} />
    </View>
  )
}

function WelcomeScreen({
  illustration,
  onLogin,
  onSignUp,
}: Pick<CareViaAuthScreensProps, "illustration" | "onLogin" | "onSignUp">) {
  return (
    <Phone>
      <View style={styles.illustrationWrap}>
        <View style={styles.welcomeBubbleOne} />
        <View style={styles.welcomeBubbleTwo} />
        <Image
          resizeMode="contain"
          source={illustration}
          style={styles.illustration}
        />
      </View>
      <View style={styles.welcomeContent}>
        <Brand />
        <Text style={styles.welcomeTitle}>
          Sức khỏe của bạn,{"\n"}
          <Text style={styles.accentText}>ưu tiên của chúng tôi</Text>
        </Text>
        <Text style={styles.description}>
          Kết nối cùng CareVia để được chăm sóc sức khỏe thuận tiện, an tâm mỗi
          ngày.
        </Text>
        <View style={styles.segment}>
          <Pressable
            onPress={onLogin}
            style={[styles.segmentButton, styles.segmentButtonActive]}
          >
            <Text style={styles.segmentTextActive}>Đăng nhập</Text>
          </Pressable>
          <Pressable onPress={onSignUp} style={styles.segmentButton}>
            <Text style={styles.segmentText}>Đăng ký</Text>
          </Pressable>
        </View>
      </View>
    </Phone>
  )
}

function LoginScreen({
  onBack,
  onForgotPassword,
  onLogin,
  onSignUp,
}: Pick<CareViaAuthScreensProps, "onForgotPassword" | "onLogin" | "onSignUp"> & {
  onBack: () => void
}) {
  return (
    <Phone>
      <BackButton onPress={onBack} />
      <View style={styles.formScreen}>
        <Brand />
        <View style={styles.headingGroup}>
          <Text style={styles.heading}>
            Đăng nhập <Text style={styles.accentText}>CareVia</Text>
          </Text>
          <Text style={styles.description}>
            Chào mừng bạn trở lại. Chúng tôi đã nhớ bạn!
          </Text>
        </View>
        <View style={styles.form}>
          <Field placeholder="Email" />
          <Field placeholder="Mật khẩu" secure />
          <Pressable onPress={onForgotPassword}>
            <Text style={styles.forgot}>Quên mật khẩu?</Text>
          </Pressable>
          <PrimaryButton onPress={onLogin}>Đăng nhập</PrimaryButton>
        </View>
        <Pressable onPress={onSignUp}>
          <Text style={styles.switchText}>
            Chưa có tài khoản?{" "}
            <Text style={styles.switchLink}>Đăng ký ngay</Text>
          </Text>
        </Pressable>
        <View style={styles.socialSection}>
          <Divider />
          <SocialLogin />
        </View>
      </View>
    </Phone>
  )
}

function SignUpScreen({
  onBack,
  onLogin,
  onSignUp,
}: Pick<CareViaAuthScreensProps, "onLogin" | "onSignUp"> & {
  onBack: () => void
}) {
  return (
    <Phone>
      <BackButton onPress={onBack} />
      <View style={styles.formScreen}>
        <Brand />
        <View style={styles.signupHeadingGroup}>
          <Text style={styles.heading}>
            Tạo <Text style={styles.accentText}>tài khoản</Text>
          </Text>
          <Text style={styles.description}>
            Đăng ký để bắt đầu hành trình chăm sóc sức khỏe cùng CareVia.
          </Text>
        </View>
        <View style={styles.compactForm}>
          <Field placeholder="Họ và tên" />
          <Field placeholder="Email" />
          <Field placeholder="Mật khẩu" secure />
          <Field placeholder="Xác nhận mật khẩu" secure />
          <PrimaryButton onPress={onSignUp}>Tạo tài khoản</PrimaryButton>
        </View>
        <Pressable onPress={onLogin}>
          <Text style={styles.switchText}>
            Đã có tài khoản? <Text style={styles.switchLink}>Đăng nhập</Text>
          </Text>
        </Pressable>
        <View style={styles.socialSection}>
          <Divider />
          <SocialLogin />
        </View>
      </View>
    </Phone>
  )
}

export default function CareViaAuthScreens(props: CareViaAuthScreensProps) {
  const [screen, setScreen] = useState<ScreenName>("welcome")

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.screenContainer}>
        {screen === "welcome" ? (
          <WelcomeScreen
            illustration={props.illustration}
            onLogin={() => setScreen("login")}
            onSignUp={() => setScreen("signup")}
          />
        ) : null}
        {screen === "login" ? (
          <LoginScreen
            onBack={() => setScreen("welcome")}
            onForgotPassword={props.onForgotPassword}
            onLogin={props.onLogin}
            onSignUp={() => setScreen("signup")}
          />
        ) : null}
        {screen === "signup" ? (
          <SignUpScreen
            onBack={() => setScreen("welcome")}
            onLogin={() => setScreen("login")}
            onSignUp={props.onSignUp}
          />
        ) : null}
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.primaryLight },
  screenContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  phone: {
    width: 320,
    height: 640,
    overflow: "hidden",
    borderRadius: 36,
    backgroundColor: colors.background,
    shadowColor: colors.staffPrimary,
    shadowOpacity: 0.14,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 12 },
    elevation: 8,
  },
  brand: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  brandMark: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 11,
    backgroundColor: colors.primary,
  },
  brandMarkText: { color: colors.background, fontSize: 11, fontWeight: "800" },
  brandText: { color: colors.primary, fontSize: 21, fontWeight: "800" },
  brandTextDark: { color: colors.staffPrimary },
  backButton: {
    position: "absolute",
    zIndex: 2,
    left: 20,
    top: 30,
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 18,
    backgroundColor: colors.primaryLight,
  },
  backButtonText: {
    marginTop: -3,
    color: colors.staffPrimary,
    fontSize: 31,
    lineHeight: 34,
    fontWeight: "500",
  },
  illustrationWrap: {
    height: 286,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    backgroundColor: colors.primaryLight,
  },
  illustration: { width: 290, height: 260 },
  welcomeBubbleOne: {
    position: "absolute",
    right: -40,
    top: -55,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: "rgba(21,159,216,0.14)",
  },
  welcomeBubbleTwo: {
    position: "absolute",
    left: -45,
    bottom: -65,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: "rgba(23,62,119,0.07)",
  },
  welcomeContent: {
    flex: 1,
    paddingHorizontal: 28,
    paddingTop: 26,
    paddingBottom: 26,
  },
  welcomeTitle: {
    marginTop: 25,
    color: colors.staffPrimary,
    fontSize: 23,
    lineHeight: 31,
    fontWeight: "800",
    textAlign: "center",
  },
  accentText: { color: colors.primary },
  description: {
    marginTop: 9,
    color: colors.mutedForeground,
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
  },
  segment: {
    marginTop: "auto",
    flexDirection: "row",
    padding: 4,
    borderRadius: 13,
    backgroundColor: colors.primaryLight,
  },
  segmentButton: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 10,
  },
  segmentButtonActive: { backgroundColor: colors.primary },
  segmentText: { color: colors.staffPrimary, fontSize: 13, fontWeight: "700" },
  segmentTextActive: {
    color: colors.background,
    fontSize: 13,
    fontWeight: "700",
  },
  formScreen: {
    flex: 1,
    paddingHorizontal: 28,
    paddingTop: 38,
    paddingBottom: 27,
  },
  headingGroup: { marginTop: 35 },
  signupHeadingGroup: { marginTop: 23 },
  heading: {
    color: colors.staffPrimary,
    fontSize: 23,
    fontWeight: "800",
    textAlign: "center",
  },
  form: { marginTop: 30, gap: 14 },
  compactForm: { marginTop: 21, gap: 11 },
  field: {
    height: 49,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 15,
  },
  input: {
    flex: 1,
    color: colors.foreground,
    fontSize: 14,
    paddingVertical: 0,
  },
  fieldAction: { color: colors.primary, fontSize: 11, fontWeight: "700" },
  forgot: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: "700",
    textAlign: "right",
  },
  primaryButton: {
    height: 49,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  primaryButtonText: {
    color: colors.background,
    fontSize: 14,
    fontWeight: "800",
  },
  pressed: { opacity: 0.78 },
  switchText: {
    marginTop: 18,
    color: colors.mutedForeground,
    fontSize: 12,
    textAlign: "center",
  },
  switchLink: { color: colors.primary, fontWeight: "800" },
  socialSection: { marginTop: "auto", gap: 14 },
  dividerRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  divider: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },
  dividerText: { color: colors.primary, fontSize: 11, fontWeight: "700" },
  socialRow: { flexDirection: "row", justifyContent: "center", gap: 12 },
  socialButton: {
    minWidth: 42,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 9,
    borderRadius: 9,
    backgroundColor: colors.muted,
  },
  socialText: { color: colors.staffPrimary, fontSize: 13, fontWeight: "800" },
})
