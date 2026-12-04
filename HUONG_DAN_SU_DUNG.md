# Hướng dẫn Sử dụng Ứng dụng Mô phỏng Xếp Pallet 3D

## Tổng quan
Ứng dụng này giúp bạn mô phỏng và tối ưu hóa việc xếp thùng hàng lên pallet với nhiều chiến lược sắp xếp khác nhau. Giao diện 3D trực quan cho phép bạn xem trước kết quả trước khi áp dụng thực tế.

## Các Chức năng Chính

### 🎯 1. Lựa chọn Pallet
- **Pallet EUR (EPAL 1)**: 1200x800mm - Phổ biến nhất châu Âu
- **Pallet EUR 2 (EPAL 2)**: 1200x1000mm - Tiêu chuẩn công nghiệp
- **Pallet EUR 3 (EPAL 3)**: 1200x1200mm - Vuông, tối đa diện tích
- **Pallet US 48x40**: 1219x1016mm - Tiêu chuẩn Mỹ
- **Pallet Asian**: 1100x1100mm - Phổ biến châu Á

### 📦 2. Cấu hình Thùng hàng
Nhập các thông số:
- **Dài (mm)**: Chiều dài thùng
- **Rộng (mm)**: Chiều rộng thùng  
- **Cao (mm)**: Chiều cao thùng
- **Trọng lượng (kg)**: Trọng lượng mỗi thùng

### 🎲 3. Chiến lược Sắp xếp

#### **Lưới (Grid)**
- Sắp xếp theo hàng và cột đều đặn
- Tối ưu cho thùng hình chữ nhật
- Dễ dàng tính toán và áp dụng

#### **Xoay (Pinwheel - Giữa)**
- Xoay thùng theo hình cánh gió ở tâm pallet
- Tăng độ ổn định cho các lớp
- Phù hợp với thùng gần vuông

#### **Xoay (Pinwheel - Mép)**
- Xoay thùng ở 4 góc pallet
- Tận dụng không gian tối đa
- Tăng khả năng chịu tải

#### **Gạch (Brick)**
- Sắp xếp xen kẽ như gạch xây
- Tăng liên kết giữa các thùng
- Chống trượt hiệu quả

#### **Đan xen (Cross)**
- Xoay hướng thùng giữa các lớp
- Tăng độ bền cho cả chồng hàng
- Phù hợp vận chuyển xa

### 📊 4. Chỉ số Hiệu suất
- **Tổng số Thùng**: Số lượng thùng có thể xếp
- **Thùng mỗi Lớp**: Số thùng trên mỗi lớp
- **Số Lớp**: Tổng số lớp xếp được
- **Hiệu suất**: Tỷ lệ diện tích sử dụng (%)

## Hướng dẫn Sử dụng Chi tiết

### Bước 1: Chọn Pallet
1. Nhấp vào dropdown "Chọn loại Pallet"
2. Chọn loại pallet phù hợp với kho hàng của bạn

### Bước 2: Nhập Kích thước Thùng
1. Điền kích thước thực tế của thùng hàng
2. Nhập trọng lượng để tính toán tải trọng
3. Ứng dụng sẽ tự động cập nhật khi bạn thay đổi

### Bước 3: Chọn Chiến lược
1. Nhấp vào các nút chiến lược để xem so sánh
2. Mỗi chiến lược có màu sắc khác nhau trong 3D
3. Chọn chiến lược phù hợp nhất với nhu cầu

### Bước 4: Cài đặt Số lượng
1. Nhập số lượng thùng cần xếp
2. Ứng dụng sẽ tính số lớp tương ứng
3. Để trống để xếp tối đa một lớp

### Bước 5: Mô phỏng
1. Nhấn nút "🚀 Mô phỏng"
2. Xem kết quả 3D trực quan
3. Phóng to, xoay để xem chi tiết

## Điều khiển 3D
- **Chuột trái + Kéo**: Xoay góc nhìn
- **Chuột phải + Kéo**: Di chuyển cảnh
- **Lăn chuột**: Phóng to/thu nhỏ
- **Double click**: Reset camera

## Mẹo Tối ưu hóa

### 🎯 Chọn Chiến lược Phù hợp
- **Thùng vuông**: Dùng Pinwheel hoặc Cross
- **Thùng chữ nhật**: Dùng Grid hoặc Brick  
- **Vận chuyển xa**: Ưu tiên Cross để tăng độ bền
- **Lưu kho ngắn**: Dùng Grid để tối đa số lượng

### 📏 Tối ưu Kích thước
- Đảm bảo thùng không lớn hơn pallet
- Thử xoay chiều dài/rộng để tối ưu
- Cân nhắc thay đổi kích thước thùng nếu hiệu suất thấp

### 🔢 Tính toán Hiệu suất
- Hiệu suất > 80%: Tốt
- Hiệu suất 60-80%: Khả dụng
- Hiệu suất < 60%: Cần xem lại kích thước

## Lưu và Tải lại

### Lưu Cấu hình
1. Sau khi mô phỏng, ứng dụng tự động lưu
2. Có thể truy cập lại các cấu hình đã dùng
3. Lịch sử các kích thước thùng gần đây

### Tải lại Cấu hình
1. Chọn từ danh sách thùng gần đây
2. Hoặc nhập lại kích thước thủ công
3. Ứng dụng sẽ khôi phục chiến lược tối ưu

## Ví dụ Thực tế

### Ví dụ 1: Thùng hàng điện tử
- **Pallet**: EUR (1200x800mm)
- **Thùng**: 350x250x180mm, 3kg
- **Chiến lược**: Brick
- **Kết quả**: 8 thùng/lớp, 2 lớp, hiệu suất 91%

### Ví dụ 2: Hàng điện tử
- **Pallet**: US (1219x1016mm)  
- **Thùng**: 450x350x250mm, 8kg
- **Chiến lược**: Cross
- **Kết quả**: 6 thùng/lớp, 3 lớp, hiệu suất 85%

### Ví dụ 3: Tính toán pallet với 100 thùng
- **Thùng**: 300×200×150mm, 2kg
- **Giới hạn**: Chiều cao 1800mm, Cân nặng 1000kg
- **Tổng thùng**: 100

**Bảng kết quả tính toán pallet:**

| Loại Pallet | Kích thước | Thùng/lớp | Thùng/Pallet | Số Pallet Cần | Thùng pallet cuối | Hiệu suất | Chi phí |
|-------------|------------|-----------|--------------|---------------|-------------------|-----------|----------|
| EUR3 (1200×1200) | 1200×1200 | 24 | 288 | 1 | 100 | 80% | ✅ TIẾT KIỆM NHẤT |
| EUR2 (1200×1000) | 1200×1000 | 20 | 240 | 1 | 100 | 80% | 💰 TIẾT KIỆM |
| US (1219×1016) | 1219×1016 | 20 | 240 | 1 | 100 | 78% | ⚠️ KHẢ DỤNG |
| EUR1 (1200×800) | 1200×800 | 16 | 192 | 1 | 100 | 75% | ❌ TỐN KÉM |
| Asian (1100×1100) | 1100×1100 | 15 | 180 | 1 | 100 | 74% | ❌ TỐN KÉM |

**📝 Chú ý:**
- **Cột "Thùng/lớp"**: Có thể chỉnh sửa trực tiếp để tính lại số pallet
- **Sắp xếp**: Tự động ưu tiên pallet cần ít số lượng nhất
- **Giới hạn bởi**: Chiều cao (📏), Cân nặng (⚖️), hoặc Diện tích (📐)

### Ví dụ 4: Hàng dệt may
- **Pallet**: Asian (1100x1100mm)
- **Thùng**: 400x400x300mm, 5kg  
- **Chiến lược**: Pinwheel-center
- **Kết quả**: 4 thùng/lớp, 4 lớp, hiệu suất 88%

## Câu hỏi Thường gặp

**Q: Tại sao thùng không xếp được lên pallet?**
A: Kiểm tra xem kích thước thùng có lớn hơn pallet không. Thử xoay chiều dài/rộng.

**Q: Chiến lược nào tốt nhất?**
A: Phụ thuộc vào hình dáng thùng và mục đích sử dụng. Grid cho tối đa số lượng, Cross cho độ bền.

**Q: Làm thế nào để tăng hiệu suất?**
A: Thay đổi kích thước thùng, thử các chiến lược khác nhau, hoặc chọn loại pallet phù hợp hơn.

**Q: Có thể xuất kết quả không?**
A: Hiện tại ứng dụng hiển thị trực quan. Có thể chụp màn hình để lưu lại kết quả.

## Liên hệ Hỗ trợ
Nếu gặp vấn đề hoặc có góp ý, vui lòng liên hệ đội ngũ phát triển để được hỗ trợ kịp thời.
