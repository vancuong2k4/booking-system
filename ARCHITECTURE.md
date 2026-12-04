# TÀI LIỆU KIẾN TRÚC HỆ THỐNG (SYSTEM ARCHITECTURE)
**Dự án:** Booking System - Nền tảng Đặt lịch hẹn dành cho Tiệm tóc, Spa & Phòng khám nhỏ  
**Repository:** [https://github.com/vancuong2k4/booking-system](https://github.com/vancuong2k4/booking-system)  
**Phiên bản:** 1.0.0  

---

## 1. TỔNG QUAN HỆ THỐNG & TECH STACK

### 1.1 Mục tiêu hệ thống
Hệ thống giải quyết bài toán đặt lịch dịch vụ theo thời gian thực cho các mô hình dịch vụ theo khung giờ (Tiệm tóc, Salon, Spa làm đẹp, Phòng khám tư nhân nhỏ). Hệ thống cung cấp:
- **Giao diện Khách hàng (Client Portal):** Đặt lịch hẹn mượt mà không cần tài khoản, tự do chọn nhiều dịch vụ, thợ ưu thích (hoặc xếp thợ tự động) và chọn khung giờ trống chuẩn xác.
- **Giao diện Quản trị (Admin / Receptionist Dashboard):** Quản lý ca làm việc, lịch hẹn theo dạng Lưới (Calendar Grid Timeline), tạo nhanh lịch cho khách vãng lai (Walk-in), đổi trạng thái và theo dõi hiệu suất doanh thu.

### 1.2 Công nghệ sử dụng (Tech Stack)
- **Framework:** Next.js 16 (App Router) + TypeScript + React 19
- **Styling & Components:** Tailwind CSS v4 + Lucide Icons + shadcn/ui design patterns (`clsx`, `tailwind-merge`)
- **Database & ORM:** PostgreSQL / SQLite (Dev) + Prisma ORM
- **Validation & Form:** Zod + React Hook Form + `@hookform/resolvers`
- **Date/Time Engine:** `date-fns` (xử lý múi giờ, định dạng, khoảng thời gian chuẩn xác)
- **Package Manager:** `pnpm`

---

## 2. CẤU TRÚC THƯ MỤC DỰ ÁN (PROJECT DIRECTORY STRUCTURE)

```
Booking System/
├── prisma/
│   ├── schema.prisma             # Định nghĩa Prisma Schema 7 models cốt lõi
│   ├── seed.ts                   # Dữ liệu mẫu (1 shop, 5 services, 3 staff, 7 days schedules, demo bookings)
│   └── dev.db                    # SQLite database cho môi trường development
├── src/
│   ├── app/                      # Next.js App Router
│   │   ├── api/                  # Backend REST Endpoints
│   │   │   ├── availability/     # GET: Tính toán slot trống theo ngày & dịch vụ
│   │   │   │   └── route.ts
│   │   │   ├── bookings/         # POST: Đặt lịch (Client), GET: Tra cứu lịch hẹn
│   │   │   │   ├── route.ts
│   │   │   │   └── [id]/route.ts
│   │   │   └── admin/            # Admin APIs
│   │   │       ├── bookings/     # GET lịch theo ngày/nhân viên, POST walk-in
│   │   │       │   ├── route.ts
│   │   │       │   └── [id]/status/route.ts
│   │   │       ├── services/     # CRUD Dịch vụ
│   │   │       │   └── route.ts
│   │   │       ├── staff/        # CRUD Nhân viên
│   │   │       │   └── route.ts
│   │   │       ├── schedules/    # Quản lý ca làm việc & nghỉ phép
│   │   │       │   └── route.ts
│   │   │       └── stats/        # Báo cáo thống kê
│   │   │           └── route.ts
│   │   ├── (client)/             # Client Flow
│   │   │   ├── page.tsx          # Step-by-Step Booking Wizard
│   │   │   └── booking-success/  # Trang thông báo thành công & mã tra cứu
│   │   │       └── page.tsx
│   │   ├── admin/                # Admin Portal
│   │   │   ├── layout.tsx        # Navigation & Sidebar Admin
│   │   │   ├── page.tsx          # Calendar Grid View (Lịch biểu theo cột nhân viên)
│   │   │   ├── services/         # Quản lý danh mục dịch vụ
│   │   │   │   └── page.tsx
│   │   │   ├── staff/            # Quản lý nhân sự & ca trực
│   │   │   │   └── page.tsx
│   │   │   └── stats/            # Dashboard số liệu doanh thu & tỷ lệ
│   │   │       └── page.tsx
│   │   ├── layout.tsx            # Root Layout
│   │   ├── globals.css           # Global Tailwind CSS tokens
│   │   └── not-found.tsx
│   ├── components/               # Tái sử dụng UI components
│   │   ├── ui/                   # Button, Card, Dialog, Badge, Input, Select...
│   │   ├── booking/              # Client Booking Wizard Components (Step 1 -> 4)
│   │   └── admin/                # Admin Calendar Grid, WalkInModal, BookingDetailModal
│   ├── lib/                      # Core Logic & Utilities
│   │   ├── prisma.ts             # Prisma Client Singleton Instance
│   │   ├── availability.ts       # Thuật toán cốt lõi tính Slot trống (Slot Engine)
│   │   ├── validations.ts        # Zod Schemas cho Booking, Service, Staff
│   │   └── utils.ts              # cn helper, format tiền tệ VND, date helper
│   └── types/                    # TypeScript interfaces & types mở rộng
├── ARCHITECTURE.md               # Lưu trữ tài liệu kiến trúc & quy tắc nghiệp vụ
├── TASKS.md                      # Trạng thái tiến độ thực thi từng Task
├── package.json
├── pnpm-workspace.yaml
└── tsconfig.json
```

---

## 3. CƠ SỞ DỮ LIỆU & PRISMA SCHEMA SPECIFICATION

### 3.1 Mô hình Quan hệ Thực thể (ERD)

```mermaid
erDiagram
    Business ||--o{ Service : offers
    Business ||--o{ Staff : employs
    Business ||--o{ Booking : manages
    Staff ||--o{ StaffSchedule : has
    Staff ||--o{ StaffTimeOff : requests
    Staff ||--o{ Booking : assigned_to
    Booking ||--|{ BookingService : contains
    Service ||--o{ BookingService : included_in

    Business {
        string id PK
        string name
        string openTime "08:30"
        string closeTime "20:00"
        int slotInterval "15 or 30 mins"
    }

    Service {
        string id PK
        string businessId FK
        string name
        float price
        int durationMins
        int bufferMins
        boolean isActive
    }

    Staff {
        string id PK
        string businessId FK
        string name
        string phone
        string role
        string avatar
        boolean isActive
    }

    StaffSchedule {
        string id PK
        string staffId FK
        int dayOfWeek "0=CN, 1=T2... 6=T7"
        string startTime "08:30"
        string endTime "18:00"
        string breakStart "12:00"
        string breakEnd "13:00"
        boolean isWorkingDay
    }

    StaffTimeOff {
        string id PK
        string staffId FK
        datetime startDateTime
        datetime endDateTime
        string reason
    }

    Booking {
        string id PK
        string businessId FK
        string staffId FK
        string customerName
        string customerPhone
        string customerNote
        datetime startTime
        datetime endTime
        int totalDurationMins
        float totalPrice
        enum status "PENDING | CONFIRMED | CHECKED_IN | COMPLETED | CANCELLED | NO_SHOW"
        datetime createdAt
    }

    BookingService {
        string id PK
        string bookingId FK
        string serviceId FK
        float priceAtBooking
        int durationAtBooking
    }
```

### 3.2 Vòng đời trạng thái Booking (Booking Status Lifecycle)
```mermaid
stateDiagram-v2
    [*] --> PENDING : Khách gửi yêu cầu
    PENDING --> CONFIRMED : Tự động duyệt / Lễ tân xác nhận
    CONFIRMED --> CHECKED_IN : Khách có mặt tại quầy
    CHECKED_IN --> COMPLETED : Hoàn thành dịch vụ & thanh toán
    PENDING --> CANCELLED : Khách hủy / Quá hạn
    CONFIRMED --> CANCELLED : Khách báo bận hủy
    CONFIRMED --> NO_SHOW : Khách không đến
```

---

## 4. QUY TẮC NGHIỆP VỤ CỐT LÕI (CORE BUSINESS RULES)

### 4.1 Quy tắc chiếm dụng thời gian (Occupancy Rule)
- Với một đơn đặt lịch gồm tập hợp các dịch vụ $S = \{s_1, s_2, ..., s_k\}$:
  $$\text{totalDuration} = \sum_{i=1}^k s_i.\text{durationMins}$$
  $$\text{totalBuffer} = \sum_{i=1}^k s_i.\text{bufferMins}$$
  $$\text{SlotOccupied} = \text{totalDuration} + \text{totalBuffer}$$
- `endTime` lưu trong bảng `Booking` = `startTime` + `totalDuration` (Khách làm dịch vụ đến thời điểm này).
- Thời điểm nhân viên có thể nhận ca tiếp theo = `startTime` + `SlotOccupied` (đã tính thời gian dọn dẹp, nghỉ giữa ca).

### 4.2 Thuật toán tính Khung giờ trống (Availability Algorithm)
Một khung giờ ứng viên $[Start_A, End_A]$ của nhân viên $E$ vào ngày $D$ được xem là **HỢP LỆ (Available)** khi thỏa mãn tất cả 4 điều kiện sau:
1. **Giờ mở cửa:** $Start_A \ge Business.\text{openTime}$ VÀ $End_A \le Business.\text{closeTime}$.
2. **Ca làm việc:** 
   - Nhân viên có lịch làm việc vào thứ đó (`isWorkingDay = true`).
   - $Start_A \ge Schedule.\text{startTime}$ VÀ $End_A \le Schedule.\text{endTime}$.
   - **Không chạm giờ nghỉ trưa:** KHÔNG ĐƯỢC có giao cắt giữa $[Start_A, End_A]$ và $[\text{breakStart}, \text{breakEnd}]$.
3. **Nghỉ phép:** Không giao cắt với bất kỳ bản ghi `StaffTimeOff` nào của nhân viên trong ngày.
4. **Không xung đột lịch hẹn (No Overlap):**
   - Với mọi Booking hiện có của nhân viên đang ở trạng thái active (`PENDING`, `CONFIRMED`, `CHECKED_IN`) có khoảng chiếm dụng $[Start_B, End_B]$:
   - **Điều kiện không xung đột:** $\text{NOT}(Start_A < End_B \text{ AND } End_A > Start_B)$.

### 4.3 Chống đặt trùng & Race Condition (Concurrency Locking)
- Khách hàng bấm đặt lịch đồng thời: Backend thực thi logic tạo Booking bên trong một **Database Transaction** (`prisma.$transaction`).
- Bên trong transaction:
  1. Khóa và đọc lại các Booking active của Staff trong ngày đó.
  2. Tái kiểm tra điều kiện khả dụng của slot $[Start, End]$.
  3. Nếu slot vẫn còn trống: Tạo `Booking` + `BookingService` records.
  4. Nếu slot đã bị chiếm bởi request khác trước 1 mili-giây: Rollback transaction và ném lỗi HTTP 409 Conflict *"Khung giờ này vừa có khách khác đặt trước, vui lòng chọn khung giờ khác!"*.

---

## 5. DANH SÁCH API ENDPOINTS

| Phương thức | Đường dẫn | Quyền | Mô tả |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/availability` | Public | Lấy danh sách khung giờ trống theo `date`, `serviceIds`, `staffId?` |
| `POST` | `/api/bookings` | Public | Đặt lịch mới (Transaction lock, auto-assign thợ rảnh nếu không chọn) |
| `GET` | `/api/bookings/:id` | Public | Tra cứu chi tiết lịch hẹn theo ID hoặc SĐT |
| `PATCH` | `/api/bookings/:id/cancel` | Public/Admin | Hủy lịch hẹn |
| `GET` | `/api/admin/bookings` | Admin | Lấy danh sách lịch theo ngày & nhân viên (cho Calendar View) |
| `PATCH` | `/api/admin/bookings/:id/status`| Admin | Chuyển trạng thái: `CONFIRMED`, `CHECKED_IN`, `COMPLETED`, `NO_SHOW` |
| `POST` | `/api/admin/bookings/walk-in` | Admin | Thêm nhanh khách vãng lai trực tiếp tại quầy |
| `GET/POST`| `/api/admin/services` | Admin | Lấy danh mục dịch vụ / Thêm dịch vụ mới |
| `PUT/DELETE`| `/api/admin/services/:id` | Admin | Cập nhật / Tắt kích hoạt dịch vụ |
| `GET/POST`| `/api/admin/staff` | Admin | Lấy danh sách / Thêm nhân viên |
| `GET/PUT` | `/api/admin/schedules` | Admin | Cập nhật ca làm việc 7 ngày của nhân viên |
| `GET/POST/DELETE` | `/api/admin/time-off` | Admin | Quản lý khung giờ nghỉ phép đột xuất của nhân viên |
| `GET` | `/api/admin/stats` | Admin | Lấy chỉ số tổng quan: Doanh thu, số lượt, tỷ lệ hủy |

---

## 6. KIẾN TRÚC CLIENT BOOKING FLOW (WIZARD 4 BƯỚC)

- **Step 1 (Chọn Dịch vụ - `StepServices.tsx`):**
  - Hỗ trợ chọn đơn hoặc đa dịch vụ cùng lúc.
  - Tự động cộng dồn tổng chi phí (VND) và tổng thời lượng làm dịch vụ + buffer time thời gian thực.
  - Hiển thị badge phân loại, thời lượng và giá tiền chuẩn xác.

- **Step 2 (Chọn Chuyên viên - `StepStaff.tsx`):**
  - Lựa chọn thợ chuyên biệt hoặc kích hoạt chế độ thông minh "Tự động sắp xếp nhân viên rảnh".
  - Hiển thị avatar chuyên viên, vai trò (Senior Stylist, Color Master, ...) và trạng thái trực.

- **Step 3 (Chọn Ngày & Giờ trống - `StepDateTime.tsx`):**
  - Thanh cuộn chọn 14 ngày kế tiếp linh hoạt, đánh dấu thứ & ngày.
  - Tự động gọi API `/api/availability` theo `date`, `serviceIds`, `staffId` đã chọn.
  - Phân nhóm khung giờ trực quan: Buổi sáng (< 12:00), Buổi chiều (12:00 - 17:00), Buổi tối (>= 17:00).
  - Tự động tính toán số lượng thợ rảnh tại mỗi slot khi chọn chế độ Auto-assign.

- **Step 4 (Thông tin & Xác nhận - `StepConfirmation.tsx`):**
  - Form thu thập Họ tên, Số điện thoại (chuẩn regex Việt Nam 10 chữ số), Ghi chú yêu cầu đặc biệt.
  - Tích hợp `react-hook-form` kết hợp bộ kiểm duyệt `zod` schema phía Client.
  - Bảng tổng kết chi tiết (Recap): Danh sách dịch vụ, thời gian, kỹ thuật viên, tổng tiền.
  - Gửi request an toàn đến `POST /api/bookings` và điều hướng mượt mà sang màn hình xác nhận.

- **Thanh tóm tắt nổi (Sticky Footer Bar - `BookingSummary.tsx`):**
  - Cố định ở đáy màn hình trên mọi kích cỡ thiết bị (Mobile & Desktop).
  - Hiển thị tóm tắt nhanh số dịch vụ, tổng thời lượng, tổng chi phí và nút chuyển bước (Next / Back).

---

## 7. KIẾN TRÚC TRANG XÁC NHẬN, TRA CỨU & HỦY LỊCH (`/booking-success`)

- **Xác nhận đặt lịch (Booking Confirmation View):**
  - Hiển thị mã đặt lịch rút gọn (8 ký tự in hoa) kèm nút sao chép mã đầy đủ vào Clipboard.
  - Thẻ thông tin trực quan: Họ tên & SĐT khách, Ngày giờ chi tiết (định dạng tiếng Việt), Chuyên viên thực hiện, Bảng kê từng dịch vụ với thời lượng & đơn giá, Tổng thanh toán.
  - Huy hiệu trạng thái động đồng bộ theo mã màu hệ thống (`CONFIRMED`, `PENDING`, `CHECKED_IN`, `COMPLETED`, `CANCELLED`, `NO_SHOW`).

- **Quy tắc bảo mật & Hủy lịch (Customer Cancellation Rules):**
  - Chỉ cho phép khách hàng hủy lịch khi trạng thái là `PENDING` hoặc `CONFIRMED`.
  - Bắt buộc nhập Số điện thoại trùng khớp với số đã đăng ký khi đặt lịch để chống việc người khác biết mã lịch và hủy trái phép.
  - Chuyển trạng thái sang `CANCELLED` ngay lập tức, giải phóng slot của nhân viên.

- **Tra cứu lịch hẹn theo Số điện thoại (Phone Booking Lookup):**
  - Khách hàng có thể tra cứu toàn bộ lịch sử hẹn chỉ bằng số điện thoại 10 số.
  - Hiển thị danh sách thẻ kết quả gồm mã lịch, ngày giờ hẹn, danh sách dịch vụ và trạng thái hiện tại.
  - Bấm vào bất kỳ lịch nào để xem chi tiết và thao tác hủy trực tiếp.

---

## 8. KIẾN TRÚC TRANG QUẢN TRỊ LỊCH BIỂU DẠNG LƯỚI (`/admin` - CALENDAR GRID VIEW)

- **Admin Layout (`src/app/admin/layout.tsx`):**
  - Thanh điều hướng chuyên nghiệp dành cho Lễ tân / Quản trị viên: Lịch biểu (Calendar Grid), Dịch vụ (Services), Nhân sự (Staff), Thống kê (Stats).
  - Nút chuyển nhanh sang Giao diện Đặt lịch Khách hàng (Client Portal).

- **Thẻ chỉ số KPI thời gian thực (`CalendarMetrics.tsx`):**
  - Tổng lịch hẹn trong ngày, Đã xác nhận (`CONFIRMED`), Đang phục vụ (`CHECKED_IN`), Đã hoàn thành (`COMPLETED`).
  - Doanh thu thực tế (các ca `COMPLETED`) và Doanh thu dự kiến trong ngày.
  - Số lượng hủy ca / vắng mặt (`CANCELLED` + `NO_SHOW`).

- **Thanh điều khiển & Bộ lọc Lịch biểu (`CalendarHeader.tsx`):**
  - Điều hướng ngày thông minh: Nút "Hôm nay", Lùi ngày (<), Tiến ngày (>), Input chọn ngày nhanh.
  - Lọc theo từng Chuyên viên hoặc xem toàn bộ salon.
  - Lọc theo Trạng thái lịch hẹn kèm ký hiệu màu sắc chuẩn hóa.
  - Nút làm mới dữ liệu tức thì (Real-time Sync).

- **Lưới Lịch biểu Timeline tương tác (`CalendarGrid.tsx`):**
  - **Trục hoành (Cột):** Cột thời gian bên trái + Cột riêng biệt cho từng Chuyên viên (kèm Avatar, Tên, Chức vụ, Giờ làm việc trong ngày).
  - **Trục tung (Hàng):** Mốc thời gian 30 phút/hàng từ giờ mở cửa (`08:30`) đến giờ đóng cửa (`20:00`).
  - **Khối lịch hẹn (Booking Blocks):**
    - Vị trí và chiều cao tính toán chính xác theo phút (`top = delta_minutes * px_per_min`, `height = duration_minutes * px_per_min`).
    - Màu sắc phân biệt trực quan theo trạng thái: Xanh ngọc (`CONFIRMED`), Xanh da trời (`CHECKED_IN`), Vàng hổ phách (`PENDING`), Xám (`COMPLETED`), Đỏ (`CANCELLED`), Cam (`NO_SHOW`).
    - Hiển thị Tên khách, SĐT, danh sách dịch vụ, thời gian bắt đầu - kết thúc, tổng tiền.
  - **Dải nhận diện Giờ nghỉ trưa (Lunch Break Strip):** Tự động render vùng sọc hổ phách biểu thị giờ nghỉ trưa của thợ (VD: `12:00 - 13:00`).
  - **Nhân viên nghỉ ca (Off-day Overlay):** Hiển thị màn che xám khi thợ không có ca làm việc vào ngày được chọn.
  - **Chỉ báo Thời gian thực (Current Time Red Line):** Vạch ngang đỏ tự động hiển thị mốc giờ hiện tại khi đang xem ngày hôm nay.
  - **Modal xem nhanh lịch hẹn:** Bấm vào bất kỳ khối booking nào để xem chi tiết đầy đủ của đơn đặt lịch.

---

## 9. VẬN HÀNH TẠI QUẦY: WALK-IN MODAL & CHI TIẾT LỊCH HẸN (TASK 4.2)

- **Modal Thêm lịch nhanh Khách vãng lai (`WalkInModal.tsx`):**
  - Tạo trực tiếp tại quầy lễ tân với nút nổi bật trên `CalendarHeader`.
  - Hỗ trợ chọn nhanh Chuyên viên, chọn nhiều dịch vụ, giờ bắt đầu linh hoạt.
  - Tự động cộng dồn thời lượng dịch vụ + buffer nghỉ và tính tổng tiền VND thời gian thực.
  - Đơn tạo thành công sẽ tự động nhận trạng thái `CHECKED_IN` để vào làm ngay.
  - Chống trùng lịch (Concurrency Check): Ngăn chặn tạo ca nếu chuyên viên đang trong ca phục vụ khác hoặc giờ nghỉ.

- **Modal Chi tiết & Quản lý Lịch hẹn (`BookingDetailModal.tsx`):**
  - Hiển thị đầy đủ thông tin: Mã lịch (#XXXXXXXX), Khách hàng (Tên, SĐT kèm liên kết gọi điện nhanh `tel:`), Chuyên viên, Danh sách dịch vụ và Tổng chi phí.
  - **Chuyển đổi trạng thái 1-click (Quick Status Actions):**
    - `PENDING` -> `CONFIRMED` (Xác nhận lịch)
    - `CONFIRMED` / `PENDING` -> `CHECKED_IN` (Khách đã đến)
    - `CHECKED_IN` -> `COMPLETED` (Hoàn thành ca & thu tiền)
    - `CONFIRMED` -> `NO_SHOW` (Khách vắng mặt)
    - Cho phép Hủy lịch (`CANCELLED`) từ các trạng thái chưa hoàn thành.
  - **Chế độ Chỉnh sửa linh hoạt (Edit Mode - Đổi giờ / Đổi thợ):**
    - Đổi sang Chuyên viên khác từ danh mục nhân sự.
    - Đổi ngày hẹn và giờ bắt đầu mới; tự động tính lại giờ kết thúc.
    - Chạy kiểm tra Overlap bên trong Transaction để bảo đảm chuyên viên mới hoàn toàn rảnh trong khung giờ mới trước khi lưu.

---

## 10. QUẢN LÝ DỊCH VỤ, NHÂN SỰ & CA LÀM VIỆC (TASK 4.3)

- **Trang Quản lý Dịch vụ (`/admin/services`):**
  - Thống kê nhanh: Tổng dịch vụ, Đang phục vụ, Tạm ngưng, Đơn giá trung bình.
  - Tìm kiếm theo tên/mô tả và lọc nhanh theo trạng thái (`Tất cả` / `Đang mở` / `Tạm ngưng`).
  - Modal Thêm/Sửa dịch vụ (`ServiceFormModal.tsx`): Hỗ trợ chỉnh giá (VND), thời lượng thực hiện (`durationMins`), thời gian đệm dọn dẹp (`bufferMins`) kèm xem trước tổng thời gian chiếm dụng (`Slot Occupancy`).
  - Nút chuyển nhanh trạng thái Bật/Tắt dịch vụ và cơ chế xóa an toàn (tự động Soft-Deactivate nếu đã phát sinh lịch đặt lịch).

- **Trang Quản lý Nhân sự & Ca làm việc (`/admin/staff`):**
  - **Cột trái (Staff Directory):** Danh sách nhân sự với Avatar, Tên, Chức vụ, SĐT, số ngày làm/tuần, kèm Modal thêm/sửa hồ sơ (`StaffFormModal.tsx`).
  - **Cột phải (`StaffScheduleEditor.tsx`):**
    - **Tab 1 — Ca làm việc cố định 7 ngày:** Cấu hình từng ngày (`Thứ Hai` -> `Chủ Nhật`) gồm trạng thái `Làm việc/Nghỉ`, giờ vào ca - tan ca (`startTime`/`endTime`), giờ nghỉ trưa (`breakStart`/`breakEnd`), kèm nút tiện ích *"Áp dụng giờ Thứ Hai cho cả tuần"*.
    - **Tab 2 — Nghỉ phép đột xuất (`StaffTimeOff`):** Đăng ký và quản lý các khung giờ nghỉ phép đột xuất theo ngày/giờ để Availability Engine tự động khóa slot tương ứng.

- **Điều hướng Quản trị (`AdminNav.tsx`):**
  - Hỗ trợ highlight tab đang truy cập theo `usePathname()` trên Desktop và thanh cuộn ngang tiện lợi trên Mobile.

---

## 11. DASHBOARD TỔNG QUAN & THỐNG KÊ HIỆU SUẤT (TASK 5.1)

- **Backend Aggregation Engine (`src/lib/stats-service.ts` & `GET /api/admin/stats`):**
  - Hỗ trợ phân tích linh hoạt theo khung thời gian: `today`, `week`, `month`, `all`.
  - Tính toán song song **Doanh thu trong ngày** và **Doanh thu trong tuần** cho bảng so sánh nhanh.
  - Tổng hợp các chỉ số cốt lõi: Tổng doanh thu thực (`COMPLETED`), Doanh thu dự kiến, Giá trị trung bình mỗi ca (AOV), Tỷ lệ hoàn thành, Tỷ lệ hủy (`CANCELLED`) và Tỷ lệ vắng mặt (`NO_SHOW`).
  - Sinh chuỗi dữ liệu biểu đồ cột 7 ngày (`dailyChart`), bảng xếp hạng hiệu suất từng nhân viên (`staffPerformance`) và Top dịch vụ phổ biến (`topServices`).

- **Giao diện Dashboard (`/admin/stats`):**
  - **`StatsOverviewCards.tsx`:** Hai thẻ nổi bật so sánh Doanh thu Ngày & Tuần + 4 thẻ KPI chi tiết theo kỳ lọc.
  - **`RevenueChart.tsx`:** Biểu đồ cột tương tác 7 ngày (so sánh Thực thu vs Dự kiến kèm Tooltip hover chi tiết từng ngày) và thanh phân bổ cơ cấu trạng thái lịch hẹn.
  - **`StaffPerformanceTable.tsx`:** Bảng xếp hạng nhân viên (Huy chương Top 1-3, Số ca hoàn thành, Tổng giờ phục vụ, Thanh tiến độ tỷ lệ hoàn thành, Số ca hủy/vắng, Doanh thu & % tỷ trọng) kèm danh sách Top Dịch vụ được đặt nhiều nhất.

---

## 12. TOAST NOTIFICATIONS & TỐI ƯU MOBILE RESPONSIVE (TASK 5.2)

- **Hệ thống Thông báo Toàn cục (`src/components/ui/ToastProvider.tsx`):**
  - Tích hợp React Context + Toast Viewport ở góc trên cùng (Top-right Desktop / Top Full-width Mobile) để không che khuất thanh Sticky Footer trên Mobile.
  - Hỗ trợ 4 trạng thái trực quan: `success`, `error`, `warning`, `info` với tự động ẩn và nút đóng chủ động.
  - Phủ sóng toàn bộ hành động người dùng: Đặt lịch & bắt lỗi xung đột 409, Sao chép mã lịch, Tra cứu/Hủy lịch, Walk-in, Chuyển trạng thái, Đổi thợ/đổi giờ, CRUD Dịch vụ, Lưu Ca làm việc 7 ngày và Nghỉ phép.

- **Tối ưu Trải nghiệm Mobile & UI/UX:**
  - **Trang chủ Khách hàng (`BookingWizard.tsx` & `StepDateTime.tsx`):** Bổ sung nút truy cập nhanh `"Tra cứu lịch"` ngay trên Header; tối ưu padding đáy chống che lấp nút; thêm lớp `.no-scrollbar` cho thanh cuộn ngang.
  - **Calendar Grid (`CalendarGrid.tsx`):** Cố định cột mốc giờ bên trái (`sticky left-0`) khi vuốt ngang qua các cột nhân viên trên màn hình điện thoại.
  - **Bảng dữ liệu Admin (`services/page.tsx` & `StaffPerformanceTable.tsx`):** Tự động chuyển sang giao diện thẻ (Mobile Cards `md:hidden`) thay cho bảng ngang chật hẹp trên điện thoại.
  - **Trang 404 tùy biến (`src/app/not-found.tsx`):** Điều hướng thân thiện về Đặt lịch hoặc Tra cứu lịch.
