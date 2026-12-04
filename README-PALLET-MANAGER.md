# 📦 Hướng dẫn Quản lý Pallet

## Khởi động Server

### Cách 1: Sử dụng FastAPI (Khuyến nghị)
```bash
# Chạy file batch
start-api-server.bat

# Hoặc chạy trực tiếp
python server-api.py
```

### Cách 2: Cài đặt thủ công
```bash
# Cài đặt dependencies
pip install fastapi uvicorn

# Chạy server
python server-api.py
```

## Truy cập

- **Trang chính**: http://localhost:8000/
- **Quản lý Pallet**: http://localhost:8000/pallet-manager.html

## Tính năng

### 1. Xem danh sách Pallet
- Hiển thị tất cả pallet chuẩn và tùy chỉnh
- Thông tin: Tên, Dài, Rộng, Cao, Tải trọng

### 2. Thêm Pallet mới
- Nhập thông tin pallet
- Lưu vào `data/pallet.json`
- Tự động cập nhật danh sách

### 3. Chỉnh sửa Pallet
- Click nút "✏️ Sửa"
- Thay đổi thông tin
- Click "💾 Lưu" để lưu thay đổi

### 4. Xóa Pallet
- Chỉ xóa được pallet tùy chỉnh
- Click nút "🗑️ Xóa"
- Xác nhận để xóa

## Cấu trúc dữ liệu

File `data/pallet.json`:
```json
{
  "standard_pallets": [
    {
      "name": "EUR Pallet (EPAL 1)",
      "length": 1200,
      "width": 800,
      "height": 144,
      "max_weight": 1000
    }
  ],
  "custom_pallets": [
    {
      "name": "Custom Pallet 1",
      "length": 1000,
      "width": 1000,
      "height": 150,
      "max_weight": 1200
    }
  ]
}
```

## Lưu ý

- Pallet chuẩn có thể chỉnh sửa nhưng không thể xóa
- Pallet tùy chỉnh có thể chỉnh sửa và xóa
- Dữ liệu được lưu tự động vào file JSON
- Cần khởi động lại trang mô phỏng để thấy pallet mới
