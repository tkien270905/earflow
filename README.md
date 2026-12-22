# EarFlow · Offline EN ↔ VI Live Translator

**EarFlow** là ứng dụng web/PWA nghe–dịch song ngữ **English ↔ Vietnamese** theo thời gian thực, thiết kế theo hướng **miễn phí mặc định, chạy offline trên thiết bị (on-device)**, và chỉ dùng API AI đám mây khi người dùng chủ động kết nối khóa cá nhân (BYO API).

### Bản chạy thực tế & Cài đặt nhanh (`v1.2.0`)
- **Web / PWA:** https://earflow-vn.vercel.app
- **Cài 1 chạm trên iPhone / iPad:** https://earflow-vn.vercel.app/ios
- **Cài 1 chạm trên Android:** https://earflow-vn.vercel.app/android
- **Điểm mới `v1.2.0`:** Dịch nguyên câu miễn phí không cần API Key qua `/api/translate`, bộ dịch offline nhận diện cấu trúc ngữ pháp, giọng chào mừng tiếng Việt đầu phiên, liên kết AI 1 chạm qua OpenRouter OAuth PKCE (`S256`), hộp hướng dẫn cài đặt & thông báo cập nhật tức thì qua `version.json`.

Tài liệu đặc tả chi tiết: [khung.md](./khung.md) · [docs/app-design.md](./docs/app-design.md) · [data/vocab-sources.md](./data/vocab-sources.md)

---

## 1. Tính năng nổi bật

- **Nghe dịch liên tục 1 lần bấm:** Bấm `Activate translation` để bắt đầu phiên dịch liên tục (không phải bấm lại từng câu), hiển thị danh sách 3–5 câu gần nhất và nút **`Dừng phiên`** tách biệt.
- **Xoay vòng 3 chiều dịch:** Tự động nhận diện 2 chiều **`EN ↔ VI`**, hoặc khóa 1 chiều **`EN → VI`** / **`VI → EN`** để giảm tải CPU/pin và tránh nhận nhầm khi nghe bài giảng/video đơn ngữ.
- **2 nguồn đầu vào:** Chuyển đổi nhanh giữa **`Mic thật`** (thu trực tiếp qua microphone) và **`Demo`** (dữ liệu câu mô phỏng khi không có mic hoặc muốn thử nhanh).
- **3 chế độ nghe (preset):** `Conversation` (mặc định), `Lecture`, `Media`.
- **Hàng đợi TTS & `Auto speed-up`:** Chọn tốc độ đọc mặc định `0.85x`–`1.5x` trong `Settings`; khi bật `Auto speed-up` và hàng đợi dồn ≥ 2 câu, tốc độ tự tăng nhẹ (+15%–25%, trần `1.5x`) để đuổi kịp nhịp hội thoại.
- **Cài đặt như ứng dụng offline (PWA):** Kèm `manifest.webmanifest`, icon vector `icons/icon.svg` (`any maskable`) và Service Worker `sw.js` cache-first giúp mở lại tức thì ngay cả khi mất mạng.

---

## 2. Mô hình 2 tầng (Miễn phí + Chế độ nâng cao)

| Tầng | Cách vận hành | Yêu cầu mạng / API | Đặc điểm |
| --- | --- | --- | --- |
| **Tầng 1 · Mặc định (On-device · Miễn phí)** | Hoạt động ngay khi mở app bằng bộ dịch cục bộ + kho từ vựng offline 2 lớp | **Không cần tài khoản, không cần API Key, hoạt động offline** | Dành cho mọi người dùng phổ thông; âm thanh và văn bản xử lý trên máy |
| **Tầng 2 · Nâng cao (Tùy chọn · BYO API)** | Người dùng tự nhập API Key (`Google Gemini`, `Groq Cloud`, `OpenAI` hoặc `Custom API`) | Cần mạng & khóa API cá nhân | Dịch mượt theo ngữ cảnh, thành ngữ, thuật ngữ; hỗ trợ **`Auto-fallback`** tự lùi về Tầng 1 khi mất mạng, lỗi hoặc hết quota |

- **Banner gợi ý thông minh, tự tắt:** Khi chưa kết nối AI nâng cao, màn hình hiển thị thông báo nhẹ *"Bạn có muốn kết nối AI để tăng khả năng không?"* (không chặn nút kích hoạt). Banner **tự động ẩn hoàn toàn ngay khi kết nối AI**, đồng thời có nút **`Để sau`** (ẩn trong phiên) và **`Không hỏi lại`** (lưu cục bộ, vẫn mở lại được trong `Settings`).

---

## 3. Cấu trúc thư mục

```text
earflow/
├── index.html                  # Giao diện chính (Live, Vocabulary, History, Settings, Modals)
├── styles.css                  # Hệ thiết kế giao diện EarFlow (desktop & mobile <= 760px)
├── translator-engine.js        # Bộ máy dịch 2 tầng, nhận diện ngôn ngữ, glossary & BYO API
├── app.js                      # Luồng phiên dịch, Echo Guard, quyền thiết bị, TTS, Vocab & History
├── manifest.webmanifest        # Khai báo PWA (standalone, #116b51, icon SVG any maskable)
├── sw.js                       # Service Worker offline-first (earflow-pwa-v1)
├── icons/
│   └── icon.svg                # Icon vector 512x512 nền #116b51, sóng âm 3 thanh #e5f5e9
├── data/
│   ├── vocab-pack.json         # Gói 250 mục từ mở chuẩn hóa (v1.0.0, CC BY-SA 4.0)
│   ├── vocab-pack.js           # Bản nạp trực tiếp cho Web/PWA (hoạt động cả trên file://)
│   ├── earflow-vocab.sqlite    # Cơ sở dữ liệu SQLite 2 bảng sẵn sàng cho Mobile/offline
│   └── vocab-sources.md        # Nguồn gốc, giấy phép mở & lộ trình mở rộng 100.000+ từ
├── docs/
│   └── app-design.md           # Đặc tả kiến trúc ứng dụng & UX chi tiết
├── tools/
│   ├── build-vocab.js          # Đóng gói từ vựng + xuất SQLite + kiểm duyệt chặn nhãn "Cambridge"
│   └── stress-test-1000.js     # Bộ kiểm thử tải / stress / fuzz >1.000 tình huống (QA Pha B)
├── khung.md                    # Khung sản phẩm MVP & lộ trình Flutter Mobile
└── README.md                   # Tài liệu hướng dẫn này
```

---

## 4. Cách chạy & cài đặt PWA

### Cách 1: Mở trực tiếp `index.html` (xem nhanh)
Mở tệp `index.html` trực tiếp bằng trình duyệt hiện đại (Chrome, Edge, Safari, Firefox). Không cần cài thêm dependency — toàn bộ dữ liệu từ vựng đã nạp qua `data/vocab-pack.js`.

> Lưu ý: Khi mở qua giao thức `file://`, trình duyệt **không kích hoạt Service Worker** và một số quyền thiết bị (như `getUserMedia`, `Wake Lock`, cài PWA) có thể bị hạn chế.

### Cách 2: Chạy qua server tĩnh cục bộ & cài làm PWA
Service Worker và tính năng **Install App / Add to Home Screen** yêu cầu chạy qua `http://localhost` (hoặc `https://` khi triển khai thực tế):

```bash
cd earflow
npx serve .
# hoặc:
npx http-server -p 8080 -c-1
```

Sau khi mở địa chỉ localhost (ví dụ `http://localhost:3000` hoặc `http://localhost:8080`):
1. Trình duyệt tự đăng ký `sw.js` (`CACHE_NAME = 'earflow-pwa-v1'`) và lưu trước toàn bộ tài sản cốt lõi (HTML, CSS, JS, `data/vocab-pack.js`, `data/vocab-pack.json`, `manifest.webmanifest`, `icons/icon.svg`).
2. Các yêu cầu ngoài `GET` và API bên thứ ba (`generativelanguage.googleapis.com`, `api.groq.com`, `api.openai.com`, hoặc custom endpoint ngoài origin) **luôn đi thẳng mạng**, không bị Service Worker chặn hay cache.
3. Khi mất mạng hoàn toàn, app vẫn mở giao diện từ cache (fallback về `./index.html` cho navigation), tra cứu/ôn tập kho từ vựng và dịch ở chế độ Tầng 1.
4. Bấm biểu tượng **Cài đặt ứng dụng (Install)** trên thanh địa chỉ Chrome/Edge (hoặc **Add to Home Screen** trên iOS/Android) để dùng như ứng dụng độc lập (`display: standalone`).

---

## 5. Kho từ vựng offline 250 mục & SQLite 2 bảng

EarFlow **loại bỏ hoàn toàn phụ thuộc nguồn `Cambridge`**. Toàn bộ gói từ vựng hiện hành (`v1.0.0`, **250 mục từ** phủ 5 chủ đề `core`, `work`, `academic`, `idiom`, `travel`) được tổng hợp từ **5 nguồn mở tương thích CC BY-SA 4.0**:

- **NGSL Core** (`newgeneralservicelist.org`) — từ vựng tiếng Anh cốt lõi
- **BSL Business** — từ vựng công sở & quản trị
- **NAWL Academic** — từ vựng học thuật & bài giảng
- **Wiktionary / FreeDict** (bao gồm nền tảng lịch sử Kaikki / FVDP)
- **EarFlow Idioms** — thành ngữ & cụm giao tiếp song ngữ

### Kiến trúc 2 bảng trong `data/earflow-vocab.sqlite`
1. **`base_dictionary` (chỉ đọc):** Lưu từ, nghĩa tiếng Việt, IPA, từ loại (`pos`), cấp độ CEFR (`A1`–`C2`), chủ đề, câu ví dụ song ngữ, `source` và `license`. Khi nâng cấp app, bảng này được cập nhật độc lập.
2. **`user_vocabulary` (đọc/ghi cá nhân):** Lưu từ tự thêm qua `+ Add word`, cụm từ lưu nhanh từ phiên live (`Save phrase ＋`), trạng thái `saved`, cờ `needs_review` và nguồn `'My Glossary'`. **Không bao giờ bị ghi đè khi nâng cấp từ điển nền** và luôn được ưu tiên tra cứu trước `base_dictionary`.

### Tính năng học & di động dữ liệu
- Tìm kiếm tức thì, lọc `All` / `Saved` / `Needs review`, nghe phát âm từng từ, đánh sao, đánh cờ cần ôn và xóa từ cá nhân.
- **Flashcard Review:** Ôn tập lật thẻ offline ngay trong mục `Vocabulary`.
- **Xuất / Nhập `.json` & `.csv`:** Sao lưu và chuyển sổ từ cá nhân không cần tài khoản (file `.csv` có UTF-8 BOM để mở chuẩn tiếng Việt trong Excel/Anki).
- Trên bản Mobile (Flutter), `earflow-vocab.sqlite` sẽ được đặt trong thư mục bền vững (`Documents` / `Application Support` / `filesDir`, **không đặt vào `Cache`**) và có lộ trình mở rộng lên **100.000+ mục từ** với `FTS5` (xem chi tiết tại [data/vocab-sources.md](./data/vocab-sources.md)).

---

## 6. Tự động cấp quyền thiết bị & Echo Guard

### Auto-Device-Permissions Bootstrap
- **Khi vừa mở app** (không làm phiền bằng popup đột ngột): tự gọi `navigator.storage.persist()`, truy vấn trạng thái hiện có qua `navigator.permissions.query(...)`, và lắng nghe sự kiện `devicechange` để cập nhật ngay khi cắm/rút tai nghe hoặc micro thật.
- **Khi bấm `Activate translation` hoặc nút 1 chạm `Cấp tất cả quyền` (`#grantAllPermsBtn`) trong `Settings → Device Permissions`:** chạy `requestAllDevicePermissions()` trong cùng một cử chỉ người dùng cho:
  1. **Microphone** (`getUserMedia`)
  2. **Audio Devices** (`enumerateDevices()` — gắn nhãn thực tế `REAL DEVICE` / `BLUETOOTH` / `FALLBACK`)
  3. **AudioContext** (mở khóa phát âm thanh)
  4. **Screen Wake Lock** (giữ sáng màn hình khi đang dịch)
  5. **Notifications**
  6. **Persistent Storage** (bảo vệ bộ nhớ cục bộ)
- Hiển thị badge trực quan 4 trạng thái: **`Granted` / `Prompt` / `Denied` / `Unsupported`**. Nếu trình duyệt không hỗ trợ hoặc người dùng từ chối quyền phụ, app **không lỗi, không chặn luồng** và fallback mượt (ví dụ thiếu quyền Mic sẽ gợi ý chuyển nhanh sang `Demo`).

### Cơ chế Echo Guard (khi phát qua loa ngoài)
- Khi đầu ra là **`Phone speaker`**, app lập tức hiển thị **thanh cảnh báo màu ấm (Echo Guard)** cảnh báo nguy cơ micro thu ngược tiếng đọc bản dịch gây vọng lặp.
- Bật **Half-duplex Gating**: tạm ngừng thu ASR trong lúc TTS đang phát qua loa ngoài, cộng thêm cooldown bảo vệ `250–400ms` sau khi đọc xong, kết hợp ưu tiên bộ khử vọng AEC của hệ điều hành.
- Vẫn khuyến nghị dùng tai nghe (Bluetooth, USB-C hoặc 3.5mm) để nghe dịch liên tục tốt nhất. EarFlow **không ép âm lượng hệ thống lên tối đa** và ghi rõ giới hạn khi thiết bị không cho phép tắt ANC/noise suppression/spatial audio.

---

## 7. Công cụ build & kiểm thử (Node.js)

Dự án chỉ dùng **Node.js**, không yêu cầu Python hay bước biên dịch frontend:

```bash
# Đóng gói lại gói từ vựng (JSON, JS, SQLite) & kiểm duyệt chặn nhãn "Cambridge"
node tools/build-vocab.js

# Kiểm tra cú pháp Service Worker
node --check sw.js

# Chạy bộ kiểm thử stress/fuzz >1.000 tình huống (QA Pha B)
node tools/stress-test-1000.js
```

---

## 8. Quyền riêng tư & Dữ liệu

- Mặc định **không lưu file audio**.
- Chế độ mặc định xử lý **100% cục bộ** trên thiết bị, không cần tài khoản.
- Với chế độ nâng cao (BYO API), API Key chỉ lưu cục bộ (`localStorage` trên web prototype; `Keychain` / `EncryptedSharedPreferences` trên bản Mobile) và gọi trực tiếp tới nhà cung cấp người dùng chọn — **không đi qua máy chủ trung gian của EarFlow**.
- Người dùng toàn quyền xem lại, xuất sao lưu, xóa sạch lịch sử phiên (`History`), xóa từ vựng cá nhân hoặc ngắt kết nối/xóa API Key bất cứ lúc nào.

---

## 9. Lộ trình Mobile App (Flutter)

1. Khởi tạo dự án **Flutter** (iOS & Android) + quản lý phiên dịch và hàng đợi TTS.
2. Tích hợp **`sherpa_onnx`** (`Silero VAD` + `Streaming Zipformer EN/VI` int8 + `Spoken LID` bật/tắt theo chiều dịch).
3. Tích hợp dịch offline native (**`google_mlkit_translation`** / Apple **`Translation`**) + BYO API kèm Auto-fallback.
4. Tích hợp TTS hệ điều hành (`AVSpeechSynthesizer` / `Android TextToSpeech`) và tùy chọn **`Piper TTS`**.
5. Cấu hình Native Audio Session (`AVAudioSession`, `AudioRecord`, `AudioPlaybackCapture` cho chế độ `Media`, Foreground Service).
6. Nhúng `earflow-vocab.sqlite` vào thư mục bền vững với schema 2 bảng + `FTS5`, sẵn sàng mở rộng lên 100.000+ mục từ.
