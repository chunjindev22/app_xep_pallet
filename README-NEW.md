# Mô phỏng xếp thùng 3D trên Pallet

Ứng dụng web mô phỏng và tối ưu hóa việc xếp thùng hàng lên pallet với visualization 3D.

## Tính năng

- ✅ Mô phỏng 3D real-time với Three.js
- ✅ 4 thuật toán xếp hàng: Grid, Pinwheel, Brick, Cross-Stack
- ✅ So sánh hiệu suất các thuật toán
- ✅ Tính toán số pallet cần thiết
- ✅ Hỗ trợ 5 loại pallet chuẩn (EUR, US, Asian)
- ✅ Lưu trữ local với LocalStorage
- ✅ 100% JavaScript - không cần backend

## Cài đặt

### Yêu cầu
- Python 3.x (đã có sẵn trên hầu hết hệ thống)

### Chạy ứng dụng

**Cách 1: Sử dụng file .bat (Windows)**
```bash
start.bat
```

**Cách 2: Chạy trực tiếp**
```bash
python server.py
```

**Cách 3: Sử dụng Python built-in server**
```bash
python -m http.server 8000
```

Sau đó mở trình duyệt tại: **http://localhost:8000**

## Cấu trúc dự án

```
├── index.html              # Trang chính
├── styles.css              # CSS styling
├── server.py               # HTTP server đơn giản (Python)
├── start.bat               # Script khởi động (Windows)
├── js/
│   ├── app.js              # Main app component
│   ├── constants.js        # Định nghĩa pallet và strategies
│   ├── packing-algorithms.js  # Thuật toán xếp hàng
│   ├── scene-manager.js    # Quản lý Three.js scene
│   ├── storage.js          # LocalStorage manager
│   ├── utils.js            # Helper functions
│   └── owl-components.js   # OWL UI components
└── data/                   # (Không còn sử dụng - dữ liệu lưu trong LocalStorage)
```

## Công nghệ sử dụng

- **OWL Framework**: Reactive UI components
- **Three.js**: 3D visualization
- **LocalStorage**: Lưu trữ dữ liệu client-side
- **Vanilla JavaScript**: ES6 modules
- **Python HTTP Server**: Static file serving

## Thuật toán xếp hàng

1. **Grid**: Xếp lưới đơn giản, tối ưu diện tích
2. **Pinwheel**: Xếp xoay tròn, tăng độ ổn định
3. **Brick**: Xếp kiểu gạch, chống trượt
4. **Cross-Stack**: Xếp đan xen giữa các lớp

## Lưu trữ dữ liệu

Tất cả dữ liệu được lưu trong LocalStorage của trình duyệt:
- Custom pallets
- Saved simulations
- Recent box dimensions

## Không cần cài đặt gì thêm!

Ứng dụng chạy hoàn toàn trên trình duyệt, chỉ cần Python để serve static files.

## Tác giả

Refactored to pure JavaScript architecture - 2024
