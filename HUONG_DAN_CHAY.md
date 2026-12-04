# 🚀 HƯỚNG DẪN CHẠY ỨNG DỤNG

## ⚠️ QUAN TRỌNG

Đảm bảo bạn đang truy cập đúng URL:

```
http://localhost:8000/
```

**KHÔNG PHẢI:**
- ~~http://localhost:8000/public/~~
- ~~http://localhost:8000/public/index.html~~

## Các bước chạy

### Bước 1: Khởi động server

**Cách 1 - Dùng file .bat (Đơn giản nhất):**
```bash
start.bat
```

**Cách 2 - Chạy trực tiếp:**
```bash
python server.py
```

**Cách 3 - Python built-in server:**
```bash
python -m http.server 8000
```

### Bước 2: Mở trình duyệt

Truy cập: **http://localhost:8000/**

## ❌ Lỗi thường gặp

### Lỗi: 404 Not Found cho /static/...

**Nguyên nhân:** Bạn đang mở file HTML cũ trong thư mục `public/`

**Giải pháp:** 
1. Đóng tất cả tab trình duyệt
2. Mở lại: http://localhost:8000/ (không có /public/)

### Lỗi: Module not found

**Nguyên nhân:** Trình duyệt không hỗ trợ ES6 modules hoặc đang mở file trực tiếp (file://)

**Giải pháp:** 
- Phải chạy qua HTTP server (python server.py)
- Không được mở file HTML trực tiếp bằng cách double-click

## 📁 Cấu trúc file mới

```
/                       ← ROOT (Đây là nơi chứa file chính)
├── index.html          ← File HTML chính (MỚI)
├── styles.css          ← CSS chính
├── server.py           ← HTTP server
├── start.bat           ← Script khởi động
└── js/                 ← Thư mục JavaScript
    ├── app.js
    ├── constants.js
    ├── packing-algorithms.js
    ├── scene-manager.js
    ├── storage.js
    ├── utils.js
    └── owl-components.js

/public/                ← Thư mục CŨ (không dùng nữa)
```

## ✅ Kiểm tra

Sau khi mở http://localhost:8000/, bạn sẽ thấy:
- Tiêu đề: "📦 Mô phỏng Xếp Pallet 3D"
- Panel điều khiển bên trái
- Khung 3D visualization bên phải
- Không có lỗi 404 trong Console

## 🆘 Vẫn gặp lỗi?

1. Xóa cache trình duyệt (Ctrl + Shift + Delete)
2. Mở Console (F12) và kiểm tra lỗi
3. Đảm bảo đang ở đúng thư mục khi chạy server
4. Kiểm tra port 8000 chưa bị chiếm bởi ứng dụng khác
