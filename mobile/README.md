<h1 align="center">Welcome to Carevia platform 👋</h1>
<p>
  <img alt="Version" src="https://img.shields.io/badge/version-1.0.0-blue.svg?cacheSeconds=2592000" />
</p>

> Carevia Mobile is the customer-facing mobile application of the Carevia platform, built with React Native, Expo, and TypeScript. It helps users discover personal skincare devices, book product experience sessions, and purchase products from participating brands.

## 🛠️ Cài đặt dự án

Di chuyển vào thư mục dự án di động và cài đặt các gói phụ thuộc:

```sh
cd mobile
npm install
```

## 🚀 Cách chạy ứng dụng

Khởi động máy chủ phát triển Expo (Metro Bundler):

```sh
npm run start
```

### 🔐 Tài khoản dùng thử (Demo Accounts)
* **Email:** `demo@carevia.vn`
* **Mật khẩu:** `Carevia@123`

---

## 💡 Mẹo phát triển & Sửa lỗi nhanh (Tips & Troubleshooting)

Mục này lưu trữ các giải pháp xử lý lỗi thường gặp trong quá trình làm đồ án để tra cứu nhanh khi cần:

### 1. Sửa lỗi đường dẫn ảo (Cannot find module '@/...')
Khi VS Code bị gạch chân đỏ ở các dòng import sử dụng `@/` hoặc `@assets/`, hãy thực hiện:
* Mở thanh lệnh: Nhấn `Ctrl + Shift + P` (Windows) hoặc `Cmd + Shift + P` (Mac).
* Tìm và chạy lệnh: **`TypeScript: Restart TS Server`**.

### 2. Sửa lỗi không tìm thấy ảnh / Lỗi bộ nhớ đệm (Unable to resolve module)
Khi bạn vừa copy hình ảnh mới vào thư mục nhưng Expo không nhận diện được hoặc báo lỗi sai đường dẫn tương đối, hãy tắt Terminal cũ và khởi động lại bằng lệnh **xóa cache**:
```sh
npx expo start -c
```

### 3. Quy tắc import tài nguyên (Assets) từ cấu hình `tsconfig.json`
* **Sử dụng `@/`:** Trỏ trực tiếp vào bên trong thư mục mã nguồn chính (`./src/*`).
  * *Ví dụ:* `import { colors } from "@/constants/theme"`
* **Sử dụng `@assets/`:** Trỏ trực tiếp vào thư mục tài nguyên nằm ngoài gốc dự án (`./assets/*`).
  * *Ví dụ:* `source={require("@assets/images/leftsignin.png")}`
* **Lưu ý bảo mật:** Tuyệt đối không import ảnh trực tiếp từ thư mục của dự án `frontend` (Web). Bắt buộc phải sao chép file ảnh đó bỏ vào thư mục `assets` của dự án `mobile`.

### 4. Cách chạy độc lập trên điện thoại để mang đi bảo vệ đồ án
Nếu muốn mở app demo mà không cần bật máy tính hoặc chạy server:
* **Sử dụng Expo Publish (Nhanh nhất):** Chạy lệnh `npx expo publish` để đẩy code lên đám mây Expo, sau đó mở ứng dụng Expo Go trên điện thoại để chạy.
* **Build file APK độc lập (Tối ưu nhất cho Android):** Cấu hình EAS CLI và đóng gói thành file cài đặt độc lập bằng lệnh:
  ```sh
  eas build --platform android --profile preview
  ```

---

## 👤 Tác giả

* **Trần Thị Bích La**
* LinkedIn: [@Tran Thi Bich La](https://linkedin.com)

## ⭐️ Đóng góp

Hãy tặng dự án một ngôi sao ⭐️ nếu nó giúp ích cho bạn trong buổi bảo vệ đồ án!

***
_This README was updated with ❤️ for Carevia Platform Development_
