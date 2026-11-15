# CareVia Platform

CareVia là nền tảng **thương mại điện tử thiết bị chăm sóc da cá nhân** kết hợp **đặt lịch trải nghiệm thiết bị**, gồm 3 ứng dụng trong một monorepo:

- **Web** – Next.js (TypeScript) cho khách hàng, nhân viên thương hiệu (seller) và quản trị viên
- **Backend** – Spring Boot (Java 17) cung cấp REST API, WebSocket và tích hợp dịch vụ ngoài
- **Mobile** – React Native / Expo (TypeScript) dành cho khách hàng

Tính năng chính: tìm kiếm & lọc thiết bị, giỏ hàng, thanh toán **ZaloPay**, theo dõi đơn hàng & hoàn tiền, đặt lịch trải nghiệm theo khung giờ, đánh giá sản phẩm, voucher, thông báo, **chat thời gian thực** giữa khách hàng và thương hiệu, **chatbot AI (Gemini + RAG)**, gợi ý thiết bị bằng **Fuzzy TOPSIS**, cùng dashboard cho seller và admin.

---

## 📦 Cấu trúc repository

```
carevia-platform/
├── frontend/                 # Next.js app (TypeScript) – web cho Client / Staff / Admin
├── backend/                  # Spring Boot app (Java 17, Gradle Kotlin DSL)
└── mobile/                   # Expo app (React Native, TypeScript) – app cho Client
```

## 🧱 Kiến trúc tổng quan

```
 ┌──────────────┐   ┌──────────────┐
 │  Web Next.js │   │ Mobile Expo  │
 └──────┬───────┘   └──────┬───────┘
        │  REST /api/v1/** (JWT Bearer) · STOMP/SockJS /websocket
        ▼                  ▼
 ┌─────────────────────────────────────┐
 │        Backend Spring Boot :8081     │
 └──┬──────────┬──────────┬──────────┬─┘
    ▼          ▼          ▼          ▼
 PostgreSQL  MinIO /   ZaloPay    Gmail SMTP
             Cloudinary (sandbox)  Google Gemini
```

### Frontend (Next.js)

Frontend dùng **App Router**, tách route theo vai trò người dùng:

```
frontend/src/
├── app/                      # Routes (App Router)
│   ├── (public)/             # Trang công khai
│   ├── auth/                 # Đăng nhập, đăng ký, quên mật khẩu
│   ├── client/               # Khách hàng: thiết bị, giỏ hàng, đặt lịch, chat, tài khoản...
│   ├── staff/                # Seller: thiết bị, tồn kho, lịch, đơn hàng, voucher, chat...
│   └── admin/                # Quản trị: người dùng, thương hiệu, đánh giá, thống kê, audit log...
├── components/               # UI dùng chung (ui/, common/, chat/, pages/, providers/, skeleton/)
├── lib/                      # API client theo nghiệp vụ (*Api.ts), store, tiện ích
├── services/                 # API client (axios) cho auth, booking, chat
├── hooks/                    # Custom hooks
├── interfaces/ · types_enum/ # Kiểu dữ liệu & enum
└── config/ · constants/      # Cấu hình môi trường, hằng số
```

### Backend (Spring Boot)

Backend tổ chức theo **layered architecture** (Controller → Service → Repository):

```
backend/src/main/java/com/carevia/
├── controller/               # REST controllers theo nghiệp vụ
│                             # (auth, device, cart, order, booking, chat, ai, voucher, review, staff, ...)
├── service/                  # Business logic
│   ├── ai/                   # Chatbot: parser ý định, RAG, tool tra cứu đơn/lịch/voucher
│   ├── recommendation/       # Gợi ý thiết bị & lịch hẹn bằng Fuzzy TOPSIS
│   ├── storage/              # Upload ảnh (Cloudinary, MinIO)
│   └── event/ · helper/
├── core/
│   ├── domain/               # JPA entities
│   └── repository/           # Spring Data repositories
├── config/                   # security (JWT, CORS), init (WebSocket), gateway (ZaloPay, Cloudinary), ...
└── shared/                   # dto/, exception/, mapper/, constant/, annotation/, util/
```

```
backend/src/main/resources/
├── application.yml           # Cấu hình chính (đọc biến từ backend/.env)
├── schema.sql
├── db/seed*.sql              # Dữ liệu mẫu
└── templates/                # Email template (Thymeleaf) & i18n
```

### Mobile (Expo)

```
mobile/src/
├── app/                      # Routes (expo-router) – chỉ re-export màn hình từ features/
│   ├── (auth)/               # Welcome, đăng nhập, đăng ký, quên mật khẩu
│   └── (client)/             # (tabs)/ + các màn hình chi tiết
├── features/<domain>/        # Màn hình & component theo nghiệp vụ
│                             # (auth, home, devices, booking, cart, checkout, orders, chat, profile, ...)
├── services/api/             # Axios client (tự refresh token), DTO types, API theo nghiệp vụ
├── components/               # UI dùng chung (layout/, ui/)
├── hooks/ · lib/             # useApi, store (zustand), định dạng, thanh toán
└── config/ · constants/      # Địa chỉ API, theme
```

## 🛠 Tech Stack

### Frontend
- Next.js 16 (App Router), React 19, TypeScript
- Tailwind CSS 4
- TanStack Query, Zustand, Axios
- STOMP over SockJS (chat thời gian thực)

### Backend
- Spring Boot 3.3, Java 17, Gradle Wrapper (`./gradlew`)
- Spring Security + JWT (access/refresh token), Spring Data JPA, Validation
- WebSocket (STOMP), Spring Mail + Thymeleaf
- springdoc-openapi (Swagger UI)

### Mobile
- Expo SDK 57, React Native 0.86, expo-router
- Zustand, Axios, AsyncStorage

### Hạ tầng & dịch vụ ngoài
- **PostgreSQL 15** (chạy bằng Docker Compose, kèm pgAdmin)
- **MinIO** / **Cloudinary** – lưu trữ ảnh
- **ZaloPay** (sandbox) – thanh toán
- **Gmail SMTP** – email xác minh, quên mật khẩu
- **Google Gemini** – chatbot AI

## ⚙️ Yêu cầu

### Bắt buộc
- **Node.js** 18+ và **npm** 9+
- **Java** 17 (`JAVA_HOME` trỏ tới JDK 17)
- **Docker** & Docker Compose (để chạy PostgreSQL, MinIO) – hoặc PostgreSQL 14+ cài sẵn

### Tuỳ chọn
- IntelliJ IDEA / VS Code
- Postman / Insomnia
- Expo Go (Android/iOS) hoặc Android Emulator để chạy mobile

## 🚀 Bắt đầu

### 1) Clone repo

```sh
git clone <REPO_URL>
cd carevia-platform
```

### 2) Tạo file môi trường

Tạo `backend/.env` và `frontend/.env` theo mục [🔑 Biến môi trường](#-biến-môi-trường).

### 3) Chạy hạ tầng (PostgreSQL, pgAdmin, MinIO)

```sh
cd backend
docker compose up -d postgres pgadmin minio
```

| Dịch vụ | Địa chỉ |
|---|---|
| PostgreSQL | `localhost:${DB_PORT}` |
| pgAdmin | http://localhost:5050 |
| MinIO Console | `http://localhost:${MINIO_UI_PORT}` |

### ▶️ Chạy Backend

```sh
cd backend
./gradlew bootRun          # Windows: gradlew.bat bootRun
```

Backend chạy tại: **http://localhost:8081**
Swagger UI: **http://localhost:8081/swagger-ui/index.html**

> Lần chạy đầu, Hibernate (`ddl-auto: update`) tự tạo bảng. Sau đó nạp dữ liệu mẫu từ
> `backend/src/main/resources/db/seed.sql` (các file `seed_demo_extension.sql`, `seed_fix.sql` là dữ liệu bổ sung)
> bằng pgAdmin hoặc `psql`.

Chạy backend bằng Docker (tuỳ chọn):

```sh
cd backend
docker compose up -d --build
```

Build & test:

```sh
./gradlew build
./gradlew test
```

### ▶️ Chạy Frontend

```sh
cd frontend
npm install
npm run dev
```

Frontend chạy tại: **http://localhost:3000**

Build production:

```sh
npm run build
npm run start
```

### ▶️ Chạy Mobile

```sh
cd mobile
npm install
npm run start
```

- Quét QR bằng **Expo Go**. Điện thoại và máy tính phải **cùng mạng Wi-Fi** – app tự gọi backend theo IP máy đang chạy Metro.
- Backend đã dùng cổng `8081` nên Expo sẽ hỏi chuyển Metro sang cổng khác → chọn **Yes**.
- Xem thêm: [mobile/README.md](mobile/README.md).

## 🔑 Biến môi trường

### Backend – `backend/.env`

`application.yml` tự đọc file này (`spring.config.import: optional:file:.env`). Docker Compose cũng dùng chung file này.

```properties
# Database
DB_NAME=carevia
DB_USER=carevia_user
DB_PASSWORD=<mật-khẩu>
DB_PORT=5432
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/carevia?options=-c%20timezone=UTC
SPRING_DATASOURCE_USERNAME=carevia_user
SPRING_DATASOURCE_PASSWORD=<mật-khẩu>

# JWT (thời hạn tính bằng giây)
JWT_SECRET=<chuỗi-bí-mật-đủ-dài>
JWT_ACCESS_TOKEN_EXPIRATION=3600
JWT_REFRESH_TOKEN_EXPIRATION=2592000

# Email (Gmail App Password)
MAIL_USERNAME=<email>
MAIL_PASSWORD=<app-password>

# MinIO
MINIO_ROOT_USER=<user>
MINIO_ROOT_PASSWORD=<password>
MINIO_PORT=9000
MINIO_UI_PORT=9001
MINIO_ENDPOINT=http://localhost:9000
MINIO_ACCESS_KEY=<user>
MINIO_SECRET_KEY=<password>
MINIO_BUCKET_NAME=carevia-products

# Cloudinary
CLOUDINARY_CLOUD_NAME=<cloud-name>
CLOUDINARY_API_KEY=<api-key>
CLOUDINARY_API_SECRET=<api-secret>

# ZaloPay sandbox
ZALOPAY_APP_ID=<app-id>
ZALOPAY_KEY1=<key1>
ZALOPAY_KEY2=<key2>
ZALOPAY_ENDPOINT=https://sb-openapi.zalopay.vn
ZALOPAY_CALLBACK_URL=http://localhost:8081/api/v1/payments/zalopay/callback

# AI
GEMINI_API_KEY=<api-key>

# Docker Compose
APP_PORT=8081
```

### Frontend – `frontend/.env`

```properties
NEXT_PUBLIC_APP_NAME=Carevia-Platform
NEXT_PUBLIC_API_BASE_URL=http://localhost:8081/api/v1
NEXT_PUBLIC_API_URL=http://localhost:8081
NEXT_PUBLIC_API_TIMEOUT=10000
NEXT_PUBLIC_AUTH_TOKEN_KEY=carevia_access_token
NEXT_PUBLIC_REFRESH_TOKEN_KEY=carevia_refresh_token
```

### Mobile – `mobile/.env` (tuỳ chọn)

```properties
# Bỏ trống để app tự dùng IP máy chạy Metro
EXPO_PUBLIC_API_URL=http://192.168.1.10:8081
```

> ⚠️ Không commit file `.env` – đã được khai báo trong `.gitignore`.

## 👥 Vai trò & chức năng

| Vai trò | Nền tảng | Chức năng chính |
|---|---|---|
| **Client** (khách hàng) | Web, Mobile | Tìm & lọc thiết bị, yêu thích, giỏ hàng, thanh toán ZaloPay, theo dõi đơn & hoàn tiền, đặt lịch trải nghiệm, đánh giá, chat với thương hiệu, chatbot AI, gợi ý thiết bị |
| **Staff** (seller thương hiệu) | Web | Dashboard, quản lý thiết bị & tồn kho, phiên trải nghiệm, xác nhận/check-in lịch hẹn, xử lý đơn hàng, voucher, trả lời đánh giá, chat với khách (mẫu trả lời nhanh, gửi sản phẩm/đơn/voucher) |
| **Admin** | Web | Quản lý tài khoản & duyệt seller, thương hiệu, kiểm duyệt đánh giá, thống kê, audit log, cài đặt hệ thống |

### Tài khoản mẫu (theo `seed.sql`)

| Vai trò | Email | Mật khẩu |
|---|---|---|
| Admin | `admin@carevia.vn` | `Admin@123` |
| Staff | `staff.lan@carevia.vn` | `Staff@123` |
| Client | `anh.nguyen@gmail.com` · `bich.tran@gmail.com` · `cuong.le@gmail.com` | `password123` |

## 🧩 Module nghiệp vụ

### API Backend (`/api/v1`)

| Module | Endpoint gốc |
|---|---|
| Xác thực | `/auth` (đăng ký, đăng nhập, refresh, quên/đổi mật khẩu), `/accounts/me` |
| Thiết bị & đánh giá | `/devices`, `/devices/{id}/reviews` |
| Giỏ hàng & yêu thích | `/cart`, `/wishlist` |
| Đơn hàng & thanh toán | `/orders`, `/payments/zalopay`, `/refunds` |
| Đặt lịch | `/bookings`, `/bookings/sessions` |
| Voucher | `/vouchers` |
| Thông báo | `/notifications` |
| Chat | `/chat` (REST) · `/websocket` (STOMP/SockJS) |
| AI & gợi ý | `/ai/chat`, `/recommendations` |
| Seller | `/staff` |
| Quản trị | `/admin/accounts`, `/admin/reviews`, `/admin/audit-logs`, `/admin/system-settings` |

Chi tiết request/response xem tại Swagger UI.

## 📌 Quy ước phát triển

### Backend
- Controller chỉ nhận request và gọi Service; logic nghiệp vụ đặt trong `service/`.
- Entity ở `core/domain`, repository ở `core/repository`.
- Request/Response DTO ở `shared/dto/request|response/<domain>` – không trả entity trực tiếp.
- Lỗi nghiệp vụ ném exception trong `shared/exception`; `ApiExceptionHandler` chuyển thành JSON `{ status, error, message }`.

### Frontend
- Route theo vai trò trong `app/client`, `app/staff`, `app/admin`.
- Gọi API qua `lib/*Api.ts` hoặc `services/` – không gọi `fetch` rải rác trong component.
- Component dùng chung đặt trong `components/ui` hoặc `components/common`.

### Mobile
- File trong `src/app/` chỉ re-export màn hình từ `src/features/<domain>/screens`.
- Gọi API qua `src/services/api/*`; trạng thái phiên đăng nhập dùng `useSession` (`src/lib/store.ts`).
- Màu sắc, khoảng cách lấy từ `src/constants/theme.ts`.

### Commit
Theo [Conventional Commits](https://www.conventionalcommits.org/):

```
feat(chat): add canned reply management
fix(config): specify properties format for .env import
```

## 🧪 Checklist trước khi push

**Frontend**
```sh
cd frontend
npm run lint
npm run build
```

**Backend**
```sh
cd backend
./gradlew clean test build
```

**Mobile**
```sh
cd mobile
npx tsc --noEmit
```

## 🤝 Đóng góp

1. Tạo nhánh: `git checkout -b feature/<ten-tinh-nang>`
2. Commit: `git commit -m "feat(<scope>): ..."`
3. Push và mở Pull Request vào `main`.

## 📜 License

Private – đồ án môn học (UIT).
