# Thiết kế Ứng dụng & Trải nghiệm Người dùng (App & UX Architecture) — EarFlow v1

> **Phạm vi tài liệu:** Bản thiết kế sản phẩm, luồng người dùng, kiến trúc kỹ thuật và đặc tả giao diện cho **EarFlow v1** — bao gồm bản **Web/PWA hiện tại** và lộ trình **Mobile App (Flutter iOS/Android)**.  
> **Định vị cốt lõi:** Nghe dịch song ngữ Anh ↔ Việt liên tục qua tai nghe, **miễn phí 0đ và hoạt động offline ngay khi mở**, không bắt buộc API Key, kèm **Chế độ nâng cao (BYO API)** cho người dùng có nhu cầu dịch sâu theo ngữ cảnh.

---

## 1. Kiến trúc Sản phẩm 2 Tầng (Two-Tier Product Architecture)

EarFlow được thiết kế theo triết lý **Zero-Friction Offline-First**: mọi người dùng phổ thông đều dùng được trọn vẹn tính năng cốt lõi ngay lập tức mà không gặp rào cản đăng ký, thẻ thanh toán hay cấu hình API.

| Khía cạnh | Tầng 1 · Mặc định (Miễn phí 0đ · Offline) | Tầng 2 · Chế độ nâng cao (Tùy chọn · BYO API) |
| --- | --- | --- |
| **Đối tượng** | Đại chúng, sinh viên, người học ngoại ngữ, người đi du lịch/họp không muốn cấu hình phức tạp | Người dùng chuyên sâu, kỹ sư, nhà nghiên cứu đã có sẵn API Key cá nhân |
| **Chi phí / Tài khoản** | **0đ**, không cần tài khoản, không cần API Key | Dùng trực tiếp hạn mức từ API Key cá nhân của người dùng |
| **Nhà cung cấp** | Chạy cục bộ 100% trên thiết bị (On-device) | `Google Gemini`, `Groq Cloud`, `OpenAI`, hoặc `Custom` (OpenAI-compatible) |
| **Khả năng offline** | Hoạt động hoàn toàn không cần Internet | Cần mạng; kích hoạt **Auto-fallback** lùi về Tầng 1 khi rớt mạng/lỗi |
| **Ngữ cảnh & Thuật ngữ** | Dịch nhanh chuẩn câu + phủ thuật ngữ từ kho từ vựng 2 lớp cục bộ | Hiểu ngữ cảnh sâu theo 3 phong cách (`Giao tiếp tự nhiên`, `Họp & Công việc`, `Bài giảng & Học thuật`) + tiêm `user_vocabulary` vào prompt |
| **Độ riêng tư** | Âm thanh và văn bản ở lại 100% trên thiết bị | Key lưu cục bộ (`localStorage` trên Web; `Keychain`/`Keystore` trên Mobile), gọi thẳng tới provider, **không đi qua server EarFlow** |

### Cơ chế Auto-Fallback không ngắt phiên
Khi Tầng 2 gặp một trong các sự cố: mất kết nối mạng, timeout (> 4 giây), lỗi xác thực (`401`/`403`) hoặc hết hạn mức (`429`), bộ điều phối dịch (Translation Orchestrator) lập tức:
1. Chuyển câu hiện tại sang **Tầng 1 (On-device)** để tiếp tục phát âm thanh không làm đứt mạch nghe.
2. Cập nhật nhãn pipeline sang `On-device (Fallback)` và hiển thị toast nhẹ nhắc người dùng kiểm tra kết nối/API Key.
3. Giữ nguyên phiên nghe liên tục; tự thử kết nối lại Tầng 2 ở câu tiếp theo khi mạng phục hồi (trừ lỗi sai Key `401` thì tạm ngưng gọi API cho đến khi người dùng cập nhật Key).

---

## 2. Sơ đồ Luồng Người dùng (User Flows)

### 2.1. Luồng 1: Mở app → Inline Banner gợi ý AI → 1 chạm `Activate translation`

Banner gợi ý AI là một **inline banner không chặn thao tác (non-blocking)** đặt trên đầu màn hình Live translate, tuyệt đối không dùng popup che nút kích hoạt chính.

```mermaid
flowchart TD
    A["Mở EarFlow"] --> B{"Đã kết nối AI hoặc đã ẩn banner?"}
    B -- "Chưa kết nối và chưa ẩn" --> C["Hiện inline banner gợi ý AI"]
    B -- "Đã kết nối AI / Không hỏi lại / Để sau" --> D["Ẩn banner hoàn toàn"]
    C --> C1["Bấm Kết nối AI"]
    C --> C2["Bấm Để sau (ẩn trong phiên)"]
    C --> C3["Bấm Không hỏi lại (lưu cục bộ)"]
    C1 --> M["Mở Modal BYO API"]
    M --> M1{"Lưu API Key hợp lệ?"}
    M1 -- "Có" --> S["Bật Tầng 2 · Tự tắt banner · Chip chuyển ✦ AI"]
    M1 -- "Đóng modal" --> D2["Giữ Tầng 1 miễn phí"]
    C2 --> D
    C3 --> D
    D --> E["Bấm 1 chạm: Activate translation"]
    S --> E
    D2 --> E
    E --> F["Chuyển trạng thái Translation active + hiện nút Dừng phiên"]
    F --> G["Nghe · Nhận dạng · Dịch · Phát liên tục không cần bấm từng câu"]
    G --> H{"Người dùng bấm Dừng phiên hoặc đóng app?"}
    H -- "Có" --> I["Lưu tóm tắt phiên vào History · Quay về Standby"]
```

**Quy tắc UX quan trọng:**
- Sau khi kết nối AI thành công, `.ai-banner` **tự động biến mất ngay lập tức**, chip `.ai-chip` đổi sang `.connected` (`✦ AI · Gemini/Groq/OpenAI`), hộp `.service` ở sidebar và nhãn `Translating` trong pipeline đồng bộ ngay.
- Nếu người dùng chọn `Không hỏi lại`, trạng thái lưu vào `localStorage` (`earflow_ai_dismissed = 1`). Người dùng vẫn luôn mở lại được modal BYO API qua chip `Offline · Free` hoặc mục `Settings → Advanced AI mode (API)`.
- Khi phiên đang chạy, nút `Activate translation` khóa ở trạng thái `Translation active` (không biến thành nút bấm từng câu); người dùng muốn kết thúc chủ động sẽ dùng nút `.stop-btn` (`Dừng phiên`) viền coral tách biệt.

---

### 2.2. Luồng 2: Tự động cấp quyền thiết bị (Auto-Device-Permissions Bootstrap), Nguồn âm thanh, Chiều dịch & Echo Guard

Để người dùng phổ thông không phải vào nhiều màn hình xin từng quyền rời rạc (đồng thời tuân thủ chính sách bảo mật yêu cầu user gesture của trình duyệt và hệ điều hành), EarFlow áp dụng luồng **Auto-Device-Permissions Bootstrap 2 pha**:

```mermaid
flowchart TD
    Open["Mở EarFlow (Passive Bootstrap · Không popup)"] --> P1["storage.persist() · permissions.query() · đăng ký devicechange"]
    P1 --> Trigger{"Người dùng bấm Activate translation hoặc #grantAllPermsBtn"}
    Trigger --> Run["Chạy 1 chạm requestAllDevicePermissions()"]
    Run --> M1["1. Microphone (getUserMedia)"]
    Run --> M2["2. enumerateDevices() -> cập nhật #routeModal (REAL DEVICE / BLUETOOTH / FALLBACK)"]
    Run --> M3["3. Mở khóa AudioContext (resume)"]
    Run --> M4["4. Screen Wake Lock (giữ sáng màn hình khi đang nghe)"]
    Run --> M5["5. Notifications (thông báo trạng thái / mất kết nối)"]
    M1 & M2 & M3 & M4 & M5 --> Eval{"Kết quả từng quyền"}
    Eval -- "Được cấp (Granted)" --> UI1["Cập nhật badge .perm-granted · Kích hoạt phần cứng thật"]
    Eval -- "Từ chối / Thiếu API (Denied / Unsupported)" --> UI2["Cập nhật .perm-denied / .perm-unsupported · Fallback mượt (Demo / FALLBACK route)"]
```

**Chi tiết hành vi từng pha:**
- **Pha 1 — Passive Bootstrap khi mở app:**
  - Tự gọi `navigator.storage.persist()` để yêu cầu lưu trữ bền vững cho kho từ vựng 2 lớp & lịch sử.
  - Truy vấn trạng thái quyền sẵn có qua `navigator.permissions.query(...)` (Microphone, Notifications) để hiển thị ngay trên thẻ `#permissionsCard` trong `Settings` mà không bật popup làm phiền.
  - Lắng nghe sự kiện `navigator.mediaDevices.addEventListener('devicechange', ...)` để tự động làm mới danh sách tai nghe Bluetooth/USB-C/micro vừa cắm hoặc rút trong `#routeModal`.
- **Pha 2 — Active 1-Tap Bootstrap (`requestAllDevicePermissions()`):**
  - Tự động chạy khi bấm `Activate translation` (nếu chưa cấp đủ) hoặc khi bấm nút 1 chạm **`#grantAllPermsBtn`** trong `Settings → Device Permissions (#permissionsCard)`.
  - Yêu cầu tuần tự an toàn trong cùng cử chỉ bấm: **Microphone** → **`enumerateDevices()`** (lấy tên thiết bị thật, gắn nhãn `.device-tag` là `REAL DEVICE` / `BLUETOOTH` / `FALLBACK`) → **AudioContext unlock** (tránh bị chặn Autoplay TTS) → **Screen Wake Lock** (chống tắt màn hình giữa phiên, tự xin lại khi quay lại tab) → **Notifications** → **Persistent Storage**.
  - **Fallback mượt tuyệt đối:** Mọi quyền phụ (Wake Lock, Notifications, `storage.persist`) đều bọc `try/catch` kiểm tra feature detection; thiếu API sẽ gắn nhãn `.perm-unsupported` và tiếp tục chạy bình thường. Nếu người dùng từ chối Microphone (`.perm-denied`), app không treo mà báo rõ cách bật lại và cho phép chuyển ngay sang chế độ `Demo`.
  - **Tương đương trên Mobile Flutter:** Gom xin quyền 1 chạm bằng `permission_handler` (Microphone, `BLUETOOTH_CONNECT` Android 12+, Notifications) + `wakelock_plus`, lưu `earflow-vocab.sqlite` trong `Documents`/`filesDir`.

```mermaid
flowchart LR
    subgraph Input["1. Chọn nguồn đầu vào"]
        I1["Mic thật (Live Microphone)"]
        I2["Demo (Chuỗi câu mô phỏng)"]
    end

    subgraph Dir["2. Chọn chiều dịch (.direction-btn)"]
        D1["EN ↔ VI (Auto detect)"]
        D2["EN → VI (Khóa 1 chiều · Tiết kiệm CPU)"]
        D3["VI → EN (Khóa 1 chiều · Tiết kiệm CPU)"]
    end

    subgraph Route["3. Chọn đầu ra âm thanh (#routeModal)"]
        R1["AirPods / Tai nghe Bluetooth"]
        R2["Tai nghe có dây (USB-C / 3.5mm)"]
        R3["Phone speaker (Loa ngoài)"]
    end

    Input --> Dir --> Route
    R1 --> P1["Chạy song công (Full-duplex) mượt"]
    R2 --> P1
    R3 --> EG["Kích hoạt Echo Guard"]
    EG --> EG1["Hiện thanh cảnh báo ấm (.echo-banner)"]
    EG --> EG2["Tạm mute thu ASR khi TTS đang đọc + Cooldown 300ms"]
```

**Chi tiết từng điều khiển:**
1. **Chuyển nguồn âm thanh (`.input-mode-switch`):**
   - `Mic thật`: Xin quyền micro; trên Web dùng `SpeechRecognition` / `webkitSpeechRecognition`, trên Mobile dùng luồng `AudioRecord` / `AVAudioSession` vào `sherpa_onnx`. Nếu thiết bị/trình duyệt không hỗ trợ hoặc bị từ chối quyền, báo rõ lý do bằng toast/banner và gợi ý chuyển sang `Demo` để kiểm tra giao diện.
   - `Demo`: Phát tuần tự các câu song ngữ Anh/Việt chuẩn để người dùng xem luồng dịch, thử tốc độ giọng TTS, hoặc so sánh bản dịch Offline vs BYO API mà không cần mở micro.
2. **Nút chọn chiều dịch (`.direction-btn`):**
   - Bấm 1 chạm xoay vòng giữa 3 trạng thái: `EN ↔ VI (auto detect)` → `EN → VI (1 chiều)` → `VI → EN (1 chiều)`.
   - **Tối ưu máy yếu:** Khi chọn chế độ 1 chiều (`EN → VI` hoặc `VI → EN`), hệ thống tắt bộ nhận dạng ngôn ngữ (Spoken LID) và chỉ nạp 1 bộ giải mã ASR tương ứng, giúp giảm 30–45% tải CPU/RAM, hạ độ trễ và tránh nhận nhầm ngôn ngữ khi nghe bài giảng/video đơn ngữ.
3. **Echo Guard (Chống lặp âm khi dùng `Phone speaker`):**
   - Khi người dùng đổi Output thành `Phone speaker`, giao diện lập tức hiển thị thanh cảnh báo ấm `.echo-banner`: thông báo nguy cơ micro thu ngược giọng đọc TTS gây vọng lặp và khuyến nghị cắm/kết nối tai nghe.
   - Về mặt tín hiệu: kích hoạt chế độ **Half-duplex Gating** — tự động tạm dừng nhận ASR trong suốt thời gian TTS phát âm, cộng thêm cửa sổ bảo vệ **Echo Cooldown (250–400ms)** sau khi TTS kết thúc trước khi mở lại cổng thu, kết hợp bật Acoustic Echo Cancellation (AEC) của hệ điều hành nếu hỗ trợ.

---

### 2.3. Luồng 3: Kho từ vựng 2 lớp (`base_dictionary` + `user_vocabulary`) & Ôn tập

EarFlow loại bỏ hoàn toàn phụ thuộc dữ liệu từ `Cambridge` (tránh rủi ro bản quyền và phụ thuộc mạng). Thay vào đó, kho từ vựng hoạt động **100% offline theo kiến trúc 2 lớp**:

```mermaid
flowchart TD
    subgraph Storage["Kho từ vựng 2 lớp (Offline 100%)"]
        L1["Lớp 1: base_dictionary (Đóng gói sẵn · Read-only · vocab-pack.js / earflow-vocab.sqlite)"]
        L2["Lớp 2: user_vocabulary (Cá nhân · Read/Write · localStorage / SQLite Documents-filesDir)"]
    end

    L1 --> M["Bộ hợp nhất theo khóa từ chuẩn hóa (user_vocabulary ưu tiên ghi đè)"]
    L2 --> M

    M --> V["Màn hình Vocabulary (Tìm kiếm · Lọc All / Saved / Needs review)"]
    V --> A1["Nghe phát âm (.speak-word-btn)"]
    V --> A2["Gắn sao Saved (.star-btn)"]
    V --> A3["Đánh cờ ôn tập (.review-btn)"]
    V --> A4["Xóa từ cá nhân (.delete-word-btn)"]

    Live["Màn hình Live: Save phrase ＋"] --> L2
    Add["Nút ＋ Add word (.word-modal)"] --> L2
    V --> FC["Flashcard Review (.flashcard-modal · Lật thẻ · Đã nhớ / Cần ôn lại)"]
    L2 <--> IO["Xuất / Nhập file .json & .csv (Sao lưu & chuyển máy không cần tài khoản)"]
```

**Cấu trúc trường dữ liệu chuẩn của một mục từ (Vocabulary Entry):**
```json
{
  "id": "core_clear_direction",
  "term": "clear direction",
  "ipa": "/klɪər daɪˈrek.ʃən/",
  "meaningVi": "định hướng rõ ràng",
  "example": "When you start a new project, the first thing you need is a clear direction.",
  "cefr": "B1",
  "category": "Work",
  "source": "EarFlow Core",
  "layer": "base",
  "starred": true,
  "needsReview": false,
  "updatedAt": "2026-12-22T04:00:00Z"
}
```
- **Nguồn hợp pháp rõ ràng (`source`):** `EarFlow Core` (biên soạn & đóng gói sẵn trong app), `CEFR Open` (từ vựng chuẩn mở), `Saved` (lưu trực tiếp từ câu live), `Custom` (người dùng tự thêm hoặc nhập từ file).
- **Quy tắc xuất/nhập file:**
  - `.json`: xuất nguyên trạng `user_vocabulary` (kèm cờ `starred`, `needsReview`, `ipa`, `example`, `cefr`, `category`) để khôi phục 100% khi đổi thiết bị.
  - `.csv`: xuất kèm tiền tố UTF-8 BOM (`\uFEFF`) để mở trực tiếp trong Microsoft Excel / Google Sheets / Anki mà không lỗi dấu tiếng Việt. Khi nhập file, hợp nhất thông minh (upsert theo `term`), không làm mất các từ hiện có.
- **Ôn tập Flashcard (`.flashcard-modal`):**
  - Tự động ưu tiên nhóm `Needs review` → `Saved` → `All` (cho phép chọn bộ thẻ).
  - Mặt trước: Từ tiếng Anh (`.flashcard-term`), phiên âm IPA, nút nghe phát âm, nhãn CEFR & chủ đề (`.flashcard-meta`).
  - Chạm vào thẻ (`.flashcard-box`) hoặc bấm `Lật thẻ`: hiện nghĩa tiếng Việt (`.flashcard-meaning`) và câu ví dụ (`.flashcard-example`).
  - Nút đánh giá (`.flashcard-controls`): `Cần ôn lại` (giữ/bật cờ `flagged`) · `Đã nhớ` (gỡ cờ `flagged`, chuyển thẻ tiếp theo).

---

### 2.4. Luồng 4: `History` (Nhật ký phiên & Quyền riêng tư) và `Settings` (TTS & Privacy)

#### Luồng Live Feed & History
- **Trong khi đang nghe (Live):** Dưới 2 thẻ dịch chính hiển thị `.live-transcript-feed` gọn nhẹ (3–5 câu gần nhất của phiên hiện tại), mỗi mục (`.feed-item`) ghi rõ mốc giờ, chiều dịch, engine (`.feed-meta`), câu gốc và bản dịch để người dùng liếc nhanh nếu lỡ nghe sót 1 câu.
- **Sau khi dừng phiên / mở tab `History`:**
  - Mỗi phiên được gom thành một `.history-item` có tiêu đề phiên, ngày giờ, thời lượng, chiều dịch, số câu.
  - Bấm vào `.history-item-head` để bung/thu danh sách từng câu (`.history-phrases` → `.history-phrase-row`) cho phép xem lại bản gốc + bản dịch, nghe lại TTS hoặc bấm lưu vào Vocabulary.
  - Thanh công cụ `.history-toolbar` ở đầu trang hiển thị tổng số phiên lưu cục bộ và nút `.danger-btn` (`Xóa toàn bộ lịch sử`) có bước xác nhận để bảo vệ tuyệt đối quyền riêng tư.

#### Luồng Settings (TTS, Auto speed-up & Privacy)
- **Tốc độ đọc TTS (`.speed-pills`):** Các mức chọn nhanh `0.85x`, `1.0x` (mặc định), `1.15x`, `1.3x`, `1.5x` áp dụng ngay cho câu tiếp theo.
- **Auto speed-up (Tự động tăng tốc khi hàng đợi dồn):**
  - Khi người nói nói liên tục khiến hàng đợi phát TTS còn `>= 2` câu chưa đọc, hệ thống tự động cộng thêm tốc độ đọc (`+0.15x` khi tồn 2 câu, `+0.25x` khi tồn >= 3 câu, trần an toàn `1.5x`) để kịp bắt nhịp hội thoại mà không cắt ngang câu đang đọc; tự động trả về tốc độ gốc khi hàng đợi trống.
- **Capture profile & Output volume:** Hiển thị trung thực trạng thái thiết bị (`Not supported by this device` nếu OS/firmware khóa ANC/Spatial Audio); tuyệt đối không ép âm lượng hệ thống lên 100%.
- **Device Permissions (`#permissionsCard`):** Hiển thị lưới trạng thái tất cả quyền phần cứng/trình duyệt (`.perm-list` → `.perm-item` + `.perm-badge`) và nút 1 chạm `#grantAllPermsBtn` chạy `requestAllDevicePermissions()` để cấp/kiểm tra lại toàn bộ quyền thiết bị.
- **Privacy & Dữ liệu cục bộ:** Không ghi âm file audio mặc định; cung cấp các nút `.danger-btn` tách bạch để xóa lịch sử phiên, xóa dữ liệu từ vựng cá nhân, xóa API Key, hoặc đặt lại toàn bộ dữ liệu cục bộ.

---

## 3. Kiến trúc Kỹ thuật Mobile App (Flutter Production Roadmap)

```mermaid
flowchart TB
    UI["Flutter UI Layer (Live · Vocabulary · Flashcard · History · Settings)"]
    Ctrl["Session & Audio Controller (Riverpod / Bloc · State Machine · TTS Queue · Echo Guard)"]

    subgraph Native["Native Platform Channels (Swift / Kotlin)"]
        iOS["iOS: AVAudioSession (.playAndRecord + .allowBluetoothA2DP · Interruption & Route Observers)"]
        And["Android: AudioRecord (VOICE_RECOGNITION / UNPROCESSED) · AudioPlaybackCapture · Foreground Service"]
    end

    subgraph OnDevice["On-Device AI Engine (Tầng 1 · 100% Offline)"]
        Sherpa["sherpa_onnx (FFI / Native Isolate · Silero VAD + Streaming Zipformer EN/VI int8 + Spoken LID)"]
        MT["On-Device Translation (Android: google_mlkit_translation · iOS: Apple Translation / ML Kit)"]
        TTS["On-Device TTS (OS Native TTS · Tùy chọn Piper TTS ONNX Neural)"]
    end

    subgraph Cloud["BYO API Engine (Tầng 2 · Tùy chọn)"]
        LLM["Gemini / Groq / OpenAI / Custom HTTPS Client (Direct-to-provider · Auto-fallback về On-Device)"]
    end

    subgraph Persist["Persistent Local Storage (Bền vững — Không dùng Cache)"]
        DB["earflow-vocab.sqlite (SQLite + FTS5 · iOS Documents/AppSupport · Android filesDir)"]
        Sec["Secure Storage (iOS Keychain / Android EncryptedSharedPreferences)"]
    end

    UI <--> Ctrl
    Ctrl <--> Native
    Native --> Sherpa
    Sherpa --> Ctrl
    Ctrl --> MT
    Ctrl -. "Khi bật BYO API" .-> LLM
    Ctrl --> TTS
    TTS --> Native
    Ctrl <--> DB
    LLM <--> Sec
```

### 3.1. Chi tiết từng phân hệ Mobile (Flutter)

1. **Streaming ASR, VAD & LID với `sherpa_onnx`:**
   - Chạy trong Dart Isolate riêng gọi native C++/ONNX Runtime nhằm giữ khung hình UI ổn định 60fps.
   - **Silero VAD (`silero_vad.onnx`, int8 ~1.8 MB):** Cắt bỏ khoảng im lặng, kích hoạt nhận dạng tức thì khi phát hiện giọng nói, tự điều chỉnh ngưỡng im lặng kết câu theo mode (`Conversation`: 550ms, `Lecture`: 850ms, `Media`: 650ms).
   - **Streaming Zipformer EN & VI (int8 quantized, ~40–65 MB/gói):** Mô hình Transducer streaming cho phép hiển thị bản nháp theo thời gian thực và chốt câu ngay tại endpoint mà không phải chờ cả đoạn dài 10 giây.
   - **Spoken LID (Language Identification):** Chạy trên 1.0–1.5 giây đầu của mỗi utterance khi đang ở chế độ `EN ↔ VI`. Khi người dùng chuyển sang `EN → VI` hoặc `VI → EN`, bỏ qua hoàn toàn Spoken LID và chỉ tải duy nhất 1 model Zipformer để tiết kiệm RAM (~120 MB → ~65 MB) và pin cho máy đời cũ.

2. **Dịch máy Offline (`google_mlkit_translation` / Apple `Translation`) + Glossary Overlay:**
   - **Android:** Dùng `google_mlkit_translation` (tải sẵn hoặc tải 1 lần cặp EN-VI ~30 MB, sau đó dịch cục bộ < 120ms/câu).
   - **iOS:** Ưu tiên Apple `Translation` framework (iOS 17.4+/18+, hoàn toàn native) và dự phòng `google_mlkit_translation` cho máy iOS thấp hơn.
   - **Glossary Injection / Overlay:** Truy vấn FTS5 trên `earflow-vocab.sqlite` phát hiện các cụm từ trong `user_vocabulary` và `base_dictionary` xuất hiện ở câu gốc để bảo toàn đúng thuật ngữ chuyên ngành và hiển thị ngay trong bảng `Quick Glossary`.

3. **Tổng hợp giọng nói (TTS) & Hàng đợi thông minh:**
   - **Mặc định:** OS Native TTS (`AVSpeechSynthesizer` trên iOS, `android.speech.tts.TextToSpeech` trên Android) — độ trễ khởi phát < 150ms, không tốn dung lượng cài app.
   - **Tùy chọn chất lượng cao:** Tích hợp **Piper TTS** (ONNX VITS nhẹ ~15–25 MB/giọng) cho người dùng muốn giọng tiếng Việt/Anh đồng nhất, tự nhiên hơn trên máy Android không có bộ giọng hệ thống tốt.
   - **Auto speed-up & Echo Guard:** Hàng đợi FIFO giữ tối đa 4 câu; tăng dần tốc độ đọc khi backlog >= 2 câu; gửi tín hiệu mute tạm tới luồng VAD/ASR khi đầu ra là loa ngoài.

4. **Native Audio Session & Routing (iOS & Android):**
   - **iOS (`AVAudioSession`):**
     - Category `.playAndRecord` với mode `.voiceChat` hoặc `.measurement` (khi người dùng chọn `Capture profile: Try raw mic`).
     - Options: `.allowBluetoothA2DP` (giữ chất lượng âm thanh ra cao trên AirPods/tai nghe Bluetooth trong khi dùng micro điện thoại để thu rõ hơn, tránh ép HFP 8kHz/16kHz làm rè cả thu lẫn phát), kèm `.allowBluetooth` khi người dùng chọn đích danh mic tai nghe.
     - Lắng nghe `AVAudioSession.routeChangeNotification` và `interruptionNotification` (cuộc gọi đến, Siri) để hiển thị rõ trạng thái `Reconnecting` / `Audio session ended`.
   - **Android (`AudioRecord` & `AudioPlaybackCapture`):**
     - Dùng `AudioRecord` với `MediaRecorder.AudioSource.VOICE_RECOGNITION` (mặc định) hoặc `UNPROCESSED` nếu thiết bị báo hỗ trợ (`PROPERTY_SUPPORT_AUDIO_SOURCE_UNPROCESSED`).
     - Hỗ trợ tùy chọn `AudioPlaybackCapture` (Android 10+ qua `MediaProjection`) riêng cho chế độ `Media` giúp dịch trực tiếp âm thanh từ YouTube/Podcast đang phát trên máy.
     - Đăng ký `AudioDeviceCallback` để phát hiện tức thì Bluetooth / USB-C / 3.5mm và chạy Foreground Service (`FOREGROUND_SERVICE_TYPE_MICROPHONE`) kèm thông báo trạng thái rõ ràng khi chạy nền.

5. **Chiến lược lưu trữ `earflow-vocab.sqlite` bền vững (KHÔNG đặt vào Cache):**
   - File `earflow-vocab.sqlite` chứa sẵn `base_dictionary` được đóng gói trực tiếp trong `assets/db/` của bản cài đặt — **không cần tải lại từ mạng**.
   - Khi khởi chạy lần đầu, app sao chép cơ sở dữ liệu vào thư mục bền vững của hệ điều hành:
     - **iOS:** `Application Support/earflow-vocab.sqlite` (hoặc `Documents/`), gắn cờ không bị dọn dẹp tạm thời.
     - **Android:** `context.filesDir/earflow-vocab.sqlite` (tương đương `getApplicationDocumentsDirectory()` trong Flutter `path_provider`).
   - **Cấm tuyệt đối đặt vào `Cache` (`getTemporaryDirectory()` / `cacheDir`):** Cả iOS và Android đều tự động xóa dữ liệu trong Cache khi thiết bị sắp đầy dung lượng, gây mất trắng từ vựng và lịch sử cá nhân của người dùng.
   - **Cơ chế nâng cấp an toàn:** Tách bảng `base_dictionary` (có cột `pack_version`) và bảng `user_vocabulary` + `sessions` + `session_phrases`. Khi cập nhật app có bộ từ vựng mới, chỉ nâng cấp bảng `base_dictionary` trong transaction, giữ nguyên 100% bảng cá nhân.

### 3.2. Ngân sách Độ trễ Mục tiêu (End-to-End Latency Budget)

| Giai đoạn | Mục tiêu (Máy tầm trung) | Ghi chú tối ưu |
| --- | --- | --- |
| Silero VAD phát hiện hết câu | `550 – 800 ms` | Có thể rút xuống 500ms ở mode `Conversation` |
| Streaming Zipformer chốt câu | `150 – 300 ms` | Đã giải mã cuốn chiếu trong lúc đang nói |
| Spoken LID (chỉ khi `EN ↔ VI`) | `100 – 180 ms` | `0 ms` khi khóa 1 chiều (`EN → VI` / `VI → EN`) |
| On-device MT + Glossary Overlay | `80 – 180 ms` | Nếu dùng BYO API (Groq/Gemini Flash): `350 – 900 ms` |
| TTS First-Audio Byte | `120 – 220 ms` | OS Native TTS phát theo từng mệnh đề |
| **Tổng độ trễ sau khoảng ngắt** | **`1.0 – 1.7 giây`** | Đạt và vượt mục tiêu khung 1.5–3 giây |

---

## 4. Design Tokens & Component Spec (Khớp `styles.css`)

### 4.1. Thẩm mỹ chủ đạo (Editorial Light-Green Aesthetic)
EarFlow mang phong cách biên tập sáng, thanh lịch, dễ đọc lâu dài mà không gây mỏi mắt: nền giấy ấm (`#f8f7f2`), thẻ trắng ngà (`#fffefa`), điểm nhấn xanh rừng sâu (`#116b51`), kết hợp sắc đỏ san hô (`#ff6b52`) và hổ phách ấm cho các tín hiệu dừng/cảnh báo.

### 4.2. Color Tokens

| Token / Nhóm | Giá trị | Vai trò sử dụng |
| --- | --- | --- |
| `--paper` | `#f8f7f2` | Nền trang chính, thanh topbar, nền modal |
| `--paper2` | `#efeee8` | Nền nút đóng, thẻ badge chủ đề, rãnh pill |
| `--card` | `#fffefa` | Nền thẻ nội dung, bảng từ vựng, nút phụ |
| `--ink` | `#191b1a` | Chữ tiêu đề và văn bản chính |
| `--muted` | `#767b75` | Chữ phụ, mô tả, metadata, nhãn trạng thái chờ |
| `--line` | `#deded7` | Đường viền tinh tế 1px cho card, bảng, input |
| `--green` | `#116b51` | Màu thương hiệu, CTA chính, bản dịch, trạng thái ổn định |
| `--green2` | `#cfe7db` | Nền nhãn `PROTOTYPE`, trạng thái active nhẹ |
| Translated tint | `#eff7f0` / `#cee3d3` | Nền thẻ bản dịch, banner gợi ý AI, thẻ Flashcard đã lật |
| `--coral` | `#ff6b52` | Chấm live dot trên thanh điều hướng |
| Danger / Stop | Viền `#e6b5ac` · Nền `#fff6f4` · Chữ `#a33b28` | `.stop-btn`, `.danger-btn`, hover xóa từ |
| Echo Guard Warm | Viền `#ecd4a8` · Nền `#fdf6ea` · Chữ `#7a4e16` | `.echo-banner` cảnh báo khi chọn loa ngoài |
| Star / Review | Vàng `#d99416` (`#fef7e6`) · Cam `#b85214` (`#fdf0e2`) | `.star-btn.starred`, `.review-btn.flagged` |

### 4.3. Typography, Radius & Elevation
- **Display & Headings:** `'Space Grotesk'` (600–700, tracking âm `-0.5px` đến `-2.3px` tạo cảm giác tạp chí hiện đại).
- **Body & UI Controls:** `'DM Sans'` (400–700, kích thước `11px`–`14px`, line-height `1.45`–`1.6`).
- **Technical Metadata, Badges, IPA, Timers, Speeds:** `'DM Mono'` (400–500, uppercase tracking `0.09em`–`0.12em`).
- **Bo góc:** Card & Panel `16px`, Modal `18px`, Controls & Input `10px–12px`, Mini icon `8px`, Badge/Pill `99px`.
- **Đổ bóng:** `--shadow: 0 12px 34px rgba(35, 45, 37, .06)`.
- **Breakpoints:**
  - Desktop: `> 1050px` (sidebar trái 220px, lưới 2 cột).
  - Tablet: `<= 1050px` (sidebar 180px, `.lower-grid` về 1 cột).
  - Mobile: `<= 760px` (sidebar chuyển thành thanh tab cuộn ngang trên đầu, `.controls` xếp dọc dễ bấm bằng 1 tay, `.vocab-row` chuyển sang bố cục thẻ 3 hàng không ẩn cột hành động, `.settings-grid` về 1 cột).

### 4.4. Component Contract (Ánh xạ lớp CSS — Contract B)

| Nhóm tính năng | Các class CSS chuẩn trong `styles.css` | Mô tả hành vi & bố cục |
| --- | --- | --- |
| **Điều khiển Live & Cảnh báo** | `.input-mode-switch`, `.input-mode-btn`, `.input-mode-btn.active` | Thanh chuyển đổi `Mic thật` / `Demo` kiểu segmented control |
| | `.direction-btn` | Nút đổi chiều dịch (`EN ↔ VI` / `EN → VI` / `VI → EN`), hỗ trợ hover mượt |
| | `.stop-btn` | Nút dừng phiên viền coral nhẹ `#e6b5ac`, chữ `#a33b28` |
| | `.echo-banner` | Thanh cảnh báo màu ấm hiện khi chọn `Phone speaker` |
| | `.live-transcript-feed`, `.feed-item`, `.feed-meta` | Danh sách gọn 3–5 câu gần nhất của phiên hiện tại |
| **Kho từ vựng nâng cấp** | `.vocab-actions` | Cụm nút bên phải tiêu đề Vocabulary (Flashcard, Xuất, Nhập, `+ Add word`) |
| | `.vocab-row`, `.vocab-main`, `.vocab-ipa`, `.vocab-example` | Bố cục 4 cột trên desktop; xếp thẻ sạch trên mobile `<= 760px` không vỡ chữ |
| | `.vocab-badges`, `.cefr-badge`, `.cat-badge` | Nhãn trình độ CEFR và nhóm chủ đề dưới nghĩa tiếng Việt |
| | `.vocab-row-actions`, `.icon-mini`, `.star-btn`, `.star-btn.starred`, `.review-btn`, `.review-btn.flagged`, `.speak-word-btn`, `.delete-word-btn` | Bộ nút hành động nhỏ gọn cho từng từ (nghe, sao, cờ ôn tập, xóa) |
| | `.empty-state` | Trạng thái rỗng gọn gàng khi không tìm thấy từ hoặc danh sách trống |
| **Modal Thêm từ & Flashcard** | `.word-modal` | Dùng chung `.modal`, tối ưu nhập từ mới (Từ, IPA, Nghĩa, Ví dụ, CEFR, Chủ đề) |
| | `.flashcard-modal`, `.flashcard-box`, `.flashcard-meta`, `.flashcard-term`, `.flashcard-meaning`, `.flashcard-example`, `.flashcard-controls` | Trải nghiệm thẻ ôn tập lật 2 mặt offline với tiến độ và đánh giá |
| **Lịch sử & Cài đặt** | `.history-toolbar`, `.history-item`, `.history-item-head`, `.history-phrases`, `.history-phrase-row` | Danh sách phiên có thể mở rộng xem từng câu và nút xóa toàn bộ lịch sử |
| | `.speed-pills`, `.speed-pill`, `.speed-pill.active` | Chọn nhanh tốc độ phát TTS (`0.85x`–`1.5x`) trong Settings |
| | `.danger-btn` | Nút hành động phá hủy an toàn (xóa lịch sử, xóa dữ liệu cục bộ) |
| **Quyền thiết bị & Audio Route thật** | `.perm-card`, `.perm-list`, `.perm-item` | Thẻ `#permissionsCard` trong Settings (dùng cùng `.settings-wide`, lưới 3 cột desktop / 2 cột tablet / 1 cột mobile) |
| | `.perm-badge`, `.perm-granted`, `.perm-prompt`, `.perm-denied`, `.perm-unsupported` | Nhãn trạng thái 4 màu rõ ràng cho từng quyền thiết bị |
| | `.device-tag` | Nhãn nhỏ `REAL DEVICE` / `BLUETOOTH` / `FALLBACK` trong `#routeModal` |
