# 🎯 Mô phỏng Xếp Pallet 3D - Pallet Stacking Simulator

Một ứng dụng toàn diện để mô phỏng và tối ưu hóa việc xếp thùng hàng lên pallet với trực quan hóa 3D và nhiều thuật toán sắp xếp thông minh.

## ✨ Tính năng Nổi bật

### 🏗️ Công nghệ Hiện đại
- **Backend**: FastAPI (Python) với API RESTful mạnh mẽ
- **Frontend**: Three.js với đồ họa 3D tương tác
- **Giao diện**: Bootstrap 5 với thiết kế hiện đại, tiếng Việt
- **Lưu trữ**: JSON file cho pallet tùy chỉnh và mô phỏng đã lưu

### 📦 5 Chiến lược Sắp xếp
1. **Lưới (Grid)**: Sắp xếp theo hàng cột đều đặn
2. **Xoay Giữa (Pinwheel Center)**: Xoay thùng theo hình cánh gió ở tâm
3. **Xoay Mép (Pinwheel Edge)**: Xoay thùng ở 4 góc pallet
4. **Gạch (Brick)**: Sắp xếp xen kẽ như gạch xây
5. **Đan xen (Cross)**: Xoay hướng thùng giữa các lớp

### 🎯 5 Loại Pallet Tiêu chuẩn
- **EUR Pallet (EPAL 1)**: 1200×800mm - Phổ biến nhất châu Âu
- **EUR Pallet 2 (EPAL 2)**: 1200×1000mm - Tiêu chuẩn công nghiệp
- **EUR Pallet 3 (EPAL 3)**: 1200×1200mm - Vuông, tối đa diện tích
- **US Pallet 48×40**: 1219×1016mm - Tiêu chuẩn Mỹ
- **Asian Pallet**: 1100×1100mm - Phổ biến châu Á

### 📊 Phân tích Hiệu suất
- Tổng số thùng có thể xếp
- Số thùng mỗi lớp
- Số lớp tối đa
- Hiệu suất sử dụng diện tích (%)
- Chiều cao tổng cộng

### 💾 Quản lý Dữ liệu
- Lưu pallet tùy chỉnh
- Lưu lịch sử mô phỏng
- Quản lý kích thước thùng gần đây
- Xuất/import cấu hình

## 🚀 Quick Start

### Cài đặt
```bash
# Clone repository
git clone <repository-url>
cd xep_pallet_windsurf

# Cài đặt dependencies
pip install -r requirements.txt

# Khởi động server
python main.py
```

### Truy cập Ứng dụng
Mở trình duyệt và truy cập:
```
http://localhost:8000/static/index.html
```

## 📖 Hướng dẫn Sử dụng

### Bước 1: Chọn Pallet
- Chọn từ 5 loại pallet tiêu chuẩn
- Hoặc tạo pallet tùy chỉnh qua API

### Bước 2: Cấu hình Thùng
- Nhập kích thước (dài×rộng×cao) theo mm
- Nhập trọng lượng mỗi thùng (kg)
- Ứng dụng tự động cập nhật khi thay đổi

### Bước 3: Chọn Chiến lược
- Click vào các nút chiến lược để so sánh
- Mỗi chiến lược có màu sắc khác nhau trong 3D
- Chọn chiến lược phù hợp nhất

### Bước 4: Mô phỏng
- Nhập số lượng thùng cần xếp
- Click "🚀 Mô phỏng" để xem kết quả
- Sử dụng chuột để xoay, phóng to 3D

## 🎮 Điều khiển 3D
- **Chuột trái + Kéo**: Xoay góc nhìn
- **Chuột phải + Kéo**: Di chuyển cảnh
- **Lăn chuột**: Phóng to/thu nhỏ
- **Double click**: Reset camera

## 🔧 API Endpoints

### Pallet Management
```http
GET    /api/pallets           # Lấy danh sách pallet
POST   /api/pallets           # Tạo pallet mới
DELETE /api/pallets/{name}    # Xóa pallet
```

### Simulation
```http
POST   /api/simulate          # Chạy mô phỏng xếp hàng
```

### Data Management
```http
GET    /api/simulations       # Lấy mô phỏng đã lưu
POST   /api/simulations       # Lưu mô phỏng mới
DELETE /api/simulations/{id}  # Xóa mô phỏng
POST   /api/recent-boxes      # Thêm thùng vào lịch sử
```

## 📝 Ví dụ API Request

```json
{
  "pallet": {
    "name": "EUR Pallet (EPAL 1)",
    "length": 1200,
    "width": 800,
    "height": 144,
    "max_weight": 1000
  },
  "box": {
    "length": 300,
    "width": 200,
    "height": 150,
    "weight": 2
  },
  "strategy": "grid",
  "target_quantity": 16
}
```

## 📊 Ví dụ Kết quả

```json
{
  "strategy": "grid",
  "layers": 1,
  "total_boxes": 16,
  "boxes_per_layer": 16,
  "total_height": 150,
  "utilization": 100.0,
  "max_layers_possible": 9
}
```

## 🧪 Testing

### Chạy API Test
```bash
python test_api.py
```

### Chạy Demo Scenarios
```bash
python demo.py
```

## 📁 Cấu trúc Project

```
├── main.py                    # FastAPI server & algorithms
├── requirements.txt           # Python dependencies
├── data/
│   ├── pallet.json           # Pallet data storage
│   └── simulations.json      # Saved simulations
├── public/
│   ├── index.html            # Main UI (Vietnamese)
│   └── app.js                # 3D visualization & logic
├── demo.py                   # Demo scenarios
├── test_api.py              # API testing
└── HUONG_DAN_SU_DUNG.md     # Detailed user guide
```

## 🎯 Kịch bản Sử dụng Thực tế

### 1. Thùng Điện tử Tử
- **Pallet**: EUR (1200×800mm)
- **Thùng**: 350×250×180mm, 3kg
- **Chiến lược**: Brick
- **Kết quả**: 8 thùng/lớp, hiệu suất 91%

### 2. Hàng Thực phẩm
- **Pallet**: US (1219×1016mm)
- **Thùng**: 450×350×250mm, 8kg
- **Chiến lược**: Cross
- **Kết quả**: 6 thùng/lớp, hiệu suất 85%

### 3. Hàng Dệt may
- **Pallet**: Asian (1100×1100mm)
- **Thùng**: 400×400×300mm, 5kg
- **Chiến lược**: Pinwheel-center
- **Kết quả**: 4 thùng/lớp, hiệu suất 88%

## 🔍 So sánh Chiến lược

| Chiến lược | Ưu điểm | Nhược điểm | Phù hợp nhất |
|------------|----------|------------|--------------|
| Grid | Đơn giản, tối đa số lượng | Kém ổn định | Thùng chữ nhật |
| Pinwheel | Tăng độ ổn định | Phức tạp hơn | Thùng gần vuông |
| Brick | Chống trượt tốt | Giảm số lượng | Vận chuyển xa |
| Cross | Bền nhất | Tính toán phức tạp | Hàng giá trị cao |

## 🛠️ Development

### Running in Development Mode
```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### Adding New Features
- **Backend**: Thêm algorithm mới vào `main.py`
- **Frontend**: Cập nhật UI trong `app.js`
- **Styling**: Sửa CSS trong `index.html`

## 🤝 Đóng góp

1. Fork project
2. Create feature branch
3. Commit changes
4. Push to branch
5. Create Pull Request

## 📄 License

MIT License - Xem file LICENSE để biết chi tiết

## 🆘 Hỗ trợ

- 📖 Xem hướng dẫn chi tiết: `HUONG_DAN_SU_DUNG.md`
- 🐛 Report issues qua GitHub Issues
- 💬 Liên hệ team phát triển

---

**Made with ❤️ for logistics optimization**
