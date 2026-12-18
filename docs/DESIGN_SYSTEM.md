# MeetSpace Admin Design System

Phạm vi: khu vực quản trị tại `FE/src/app/(admin)/admin/**` và component trong `FE/src/components/admin/**`.

Mọi trang Admin phải dùng quy chuẩn này. Styling được viết bằng Tailwind utility trực tiếp trong `className`; `globals.css` chỉ khai báo design token và quy tắc global cần thiết. Không tạo màu hoặc style riêng nếu đã có token hay component tương ứng.

## Nguyên tắc

- Minimalist, modern, clean và professional; ưu tiên độ rõ ràng, khoảng trắng và thứ bậc thông tin.
- Dùng component dùng chung trong `@/components/admin` trước khi tạo component mới.
- Gọi API Admin qua `adminApi` trong `@/lib/api`; không dựng số liệu giả.
- API backend là nguồn thực thi phân quyền. Frontend không thay thế kiểm soát quyền backend.
- Không thay đổi theme của dashboard họp khi điều chỉnh Design System Admin.

## Palette và token

Palette dưới đây là nền tảng của giao diện Admin. Có thể dùng thêm màu pastel theo ngữ nghĩa cho trạng thái đặc biệt như mô tả ở mục **Màu ngữ nghĩa**; không dùng màu tùy ý cho thành phần thông thường.

| Vai trò | Giá trị | CSS variable | Tailwind utility mẫu |
|---|---|---|---|
| White | `#FFFFFF` | `--admin-color-white` | `bg-admin-white`, `text-admin-white`, `border-admin-white` |
| Charcoal Black | `#171717` | `--admin-color-charcoal` | `bg-admin-charcoal`, `text-admin-charcoal`, `border-admin-charcoal` |
| Sage Green Pastel | `#DCE8DF` | `--admin-color-sage` | `bg-admin-sage`, `text-admin-sage` |
| Background | `#F7F8F7` | `--admin-color-background` | `bg-admin-background` |
| Secondary Text | `#737373` | `--admin-color-secondary-text` | `text-admin-secondary-text` |
| Border | `#E8EBE8` | `--admin-color-border` | `border-admin-border`, `divide-admin-border` |
| Accent Hover | `#B9CEBF` | `--admin-color-accent-hover` | `bg-admin-accent-hover`, `hover:border-admin-accent-hover` |
| Dark Accent | `#587563` | `--admin-color-dark-accent` | `bg-admin-dark-accent`, `text-admin-dark-accent`, `outline-admin-dark-accent` |

Các biến và Tailwind theme mapping được khai báo trong `FE/src/app/globals.css`. Không dùng mã hex trực tiếp trong component Admin. Opacity chỉ được dùng với màu trong palette, ví dụ `bg-admin-charcoal/40` cho lớp phủ.

### Màu ngữ nghĩa

- Thao tác phá hủy hoặc hạn chế truy cập (ví dụ Khóa tài khoản, Đăng xuất) có thể dùng điểm nhấn đỏ pastel khi hover: nền `red-100`, chữ `red-800`, viền `red-300`.
- Chỉ dùng màu này trên chính nút hoặc trạng thái liên quan; nền mặc định của giao diện vẫn theo palette Admin.
- Không dùng màu đỏ cho thông báo lỗi hoặc thành phần không liên quan đến thao tác phá hủy.

## Typography

- Font giao diện: Plus Jakarta Sans qua utility `font-admin`.
- Dùng font mono hiện có cho mã cuộc họp, ID và mã kỹ thuật.
- Tiêu đề trang: `text-2xl font-semibold tracking-tight`.
- Tiêu đề card: `text-base font-semibold`.
- Nội dung chính: `text-sm`; metadata và nhãn phụ: `text-xs`.
- Màu chữ chính là `text-admin-charcoal`; nội dung phụ là `text-admin-secondary-text`.

## Spacing và layout

Dùng thang spacing mặc định của Tailwind, theo bội số 4px. Ưu tiên `gap-2`, `gap-3`, `gap-4`, `gap-5`, `gap-6` và padding `p-4`, `p-5`, `p-6`.

- Khoảng cách trong nhóm điều khiển: 8–12px.
- Khoảng cách giữa các nhóm: 16–24px.
- Padding card: 20px trên màn hình nhỏ, 24px từ breakpoint `sm`.
- Nội dung trang có chiều rộng giới hạn, thường dùng `max-w-7xl` hoặc hẹp hơn cho trang chi tiết.
- Bảng có thể cuộn ngang trên màn hình nhỏ; không ép cột đến mức khó đọc.

## Radius và shadow

- Điều khiển dùng `rounded-admin-control` (8px).
- Card và khung bảng dùng `rounded-admin-card` (12px).
- Badge dùng `rounded-full`.
- Card dùng `shadow-admin-card`; input/select dùng `shadow-admin-control`.
- Shadow phải nhẹ. Không thêm shadow đậm hoặc màu shadow ngoài charcoal với alpha thấp.

## Component dùng chung

Import từ `@/components/admin`:

- `AdminButton`: `primary`, `secondary`, `outline`, `ghost`, `destructive`; dùng size `sm`, `default`, `lg`, `icon`.
- `AdminInput` và `AdminSelect`: cùng chiều cao, border, focus ring và disabled state.
- `AdminCard` cùng `AdminCardHeader`, `AdminCardTitle`, `AdminCardDescription`, `AdminCardContent`.
- `AdminTableContainer` và các phần tử `AdminTable*`: hỗ trợ cuộn ngang và border thống nhất.
- `AdminBadge`: dùng `sage`, `neutral`, `dark` để phân biệt trạng thái, không tạo thêm màu trạng thái.

Tái sử dụng các component này thay vì viết lại class cho cùng một vai trò. Có thể truyền `className` để xử lý bố cục đặc thù, nhưng không đổi palette hoặc trạng thái chuẩn.

## Trạng thái tương tác

- Hover: dùng `admin-accent-hover` hoặc nền `admin-sage`; nút thao tác phá hủy có thể dùng màu ngữ nghĩa đã quy định ở trên.
- Active: thể hiện rõ mục điều hướng hiện tại bằng nền `admin-sage` và chữ `admin-charcoal`; nút phản hồi bằng chuyển động/độ tương phản nhẹ.
- Focus: mọi điều khiển tương tác phải có `focus-visible` rõ, ưu tiên outline/ring `admin-dark-accent`.
- Disabled: giảm opacity, không nhận pointer event và dùng nền/chữ disabled trong palette.
- Loading: dùng skeleton với `admin-sage`, `admin-border` hoặc `admin-background`; hiển thị trạng thái tải bằng văn bản khi cần.
- Error: trình bày thông báo dễ hiểu bằng nền trắng, border chuẩn và chữ secondary; không tự thêm màu đỏ.
- Destructive: dùng variant `destructive`, xác nhận trước thao tác và kiểm tra quyền/nghiệp vụ ở backend.

## Sidebar, navbar và responsive

- Sidebar desktop rộng khoảng 256px, nền `admin-white`, phân tách bằng `admin-border`.
- Mục điều hướng active dùng nền sage pastel; hover dùng background Admin.
- Navbar nền trắng, cao 64px, có đường viền dưới thống nhất.
- Tablet/mobile dùng drawer có nút đóng, backdrop và điều khiển bàn phím; nội dung phải vừa viewport.
- Dùng breakpoint Tailwind (`sm`, `md`, `lg`, `xl`) để chuyển cột, toolbar và bảng.
- Nút và vùng chạm nên cao tối thiểu 40px; icon cần nhãn truy cập phù hợp.

## Quy ước triển khai

1. Ưu tiên component dùng chung và utility token; style bố cục ngay trong `className`.
2. Không dùng inline style cho màu sắc. Chỉ dùng inline style khi giá trị thực sự động và không thể biểu đạt bằng utility tĩnh, ví dụ độ rộng thanh tiến độ dựa trên dữ liệu.
3. Không thêm gradient, màu cảnh báo tùy ý, hoặc theme tối riêng cho Admin.
4. Các trang danh sách cần trạng thái loading, error, empty, phân trang và layout mobile phù hợp.
5. Các thao tác thay đổi dữ liệu cần xác nhận phù hợp; frontend không được bỏ qua ràng buộc bảo vệ ở backend.
