# Khung sản phẩm EarFlow

> Tài liệu kiến trúc ứng dụng & đặc tả UX chi tiết xem thêm tại `docs/app-design.md`.

## 1. Mục tiêu của bản đầu

EarFlow là ứng dụng nghe dịch song ngữ nhận âm thanh qua microphone, nhận dạng câu nói, dịch và phát lại bản dịch qua tai nghe.

Bản đầu tập trung vào cặp ngôn ngữ **English ↔ Vietnamese**. Mặc định ứng dụng tự nhận biết ngôn ngữ của từng đoạn nói và chọn ngôn ngữ đích còn lại, đồng thời hỗ trợ **khóa 1 chiều (`EN → VI` hoặc `VI → EN`)** để giảm tải CPU/RAM cho thiết bị cấu hình yếu và tránh nhận nhầm khi nghe bài giảng/video đơn ngữ.

Mô hình tiếp cận hai tầng để phổ cập miễn phí:

- **Chế độ mặc định (Miễn phí · Không cần API · Offline-first):** Dành cho mọi người dùng phổ thông. Tải về mở lên bấm `Activate translation` là dùng ngay bằng xử lý trên thiết bị (on-device), không cần tài khoản, không cần API key và vẫn dùng được khi mất mạng.
- **Chế độ nâng cao (Tùy chọn · BYO API):** Dành cho người dùng đã có API Key cá nhân (`Google Gemini`, `Groq`, `OpenAI` hoặc `Custom endpoint`) muốn tăng độ mượt, hiểu ngữ cảnh sâu, thành ngữ và thuật ngữ chuyên ngành.

## 2. Cách hoạt động sau khi điều chỉnh

### Trạng thái ban đầu

- Khi mở app, màn hình hiển thị nút `Activate translation` để người dùng phổ thông kích hoạt ngay mà không bị chặn.
- Nếu chưa kết nối AI nâng cao (và người dùng chưa chọn ẩn), màn hình hiển thị một thanh thông báo gợi ý nhẹ phía trên: **"Bạn có muốn kết nối AI để tăng khả năng không?"** kèm giải thích rằng bản mặc định đã hoạt động miễn phí không cần API.
- Thông báo gợi ý này **tự động ẩn hoàn toàn ngay khi đã kết nối AI**, đồng thời có lựa chọn `Để sau` (ẩn trong phiên hiện tại) và `Không hỏi lại` (lưu cục bộ để không làm phiền người không dùng API; vẫn mở lại được bất cứ lúc nào trong `Settings`).
- Người dùng có thể chuyển nguồn đầu vào giữa **`Mic thật`** (thu trực tiếp qua microphone) và **`Demo`** (chuỗi câu mô phỏng để trải nghiệm nhanh không cần mic).
- Người dùng có thể bấm nút chiều dịch để xoay vòng giữa **`EN ↔ VI` (auto detect)**, **`EN → VI`** và **`VI → EN`**.
- **Tự động cấp tất cả quyền thiết bị (Auto-Device-Permissions Bootstrap):**
  - Ngay khi mở app (không làm phiền bằng popup đột ngột): app tự gọi `navigator.storage.persist()` để bảo vệ bộ nhớ cục bộ, kiểm tra trạng thái quyền hiện có qua `navigator.permissions.query(...)` và lắng nghe sự kiện `devicechange` để cập nhật tức thì khi cắm/rút tai nghe hoặc micro thật.
  - Khi người dùng bấm `Activate translation` hoặc bấm nút 1 chạm **Cấp tất cả quyền (`#grantAllPermsBtn`)** trong `Settings → Device Permissions`: app tự động chạy `requestAllDevicePermissions()` trong cùng một cử chỉ người dùng gồm: **Microphone** (`getUserMedia`) + **`enumerateDevices()`** (quét thiết bị âm thanh thật, gắn nhãn `REAL DEVICE` / `BLUETOOTH` / `FALLBACK` trong hộp chọn Audio Route) + **mở khóa `AudioContext`** + **Screen Wake Lock** (giữ sáng màn hình khi đang nghe dịch) + **Notifications** + xác nhận **Persistent Storage**.
  - Nếu trình duyệt/thiết bị không hỗ trợ một quyền phụ hoặc người dùng từ chối: app **không lỗi, không chặn thao tác**, hiển thị đúng badge trạng thái (`Granted` / `Prompt` / `Denied` / `Unsupported`) và fallback mượt (VD: thiếu quyền Mic thì gợi ý chuyển nhanh sang `Demo`, không đọc được thiết bị thật thì giữ danh sách `FALLBACK`).
- App hiển thị khả năng hỗ trợ thực tế của thiết bị cho raw microphone, noise suppression, spatial audio và Bluetooth.

### Khi người dùng kích hoạt

- Người dùng chỉ bấm nút kích hoạt một lần.
- App bắt đầu một phiên dịch liên tục theo chiều dịch đang chọn (`EN ↔ VI` tự phát hiện, hoặc khóa 1 chiều `EN → VI` / `VI → EN`).
- Bản dịch được phát qua thiết bị đầu ra đã chọn.
- Nút kích hoạt chuyển thành trạng thái `Translation active` (không yêu cầu bấm lại cho từng câu), đồng thời hiển thị nút **`Dừng phiên`** tách biệt để người dùng chủ động kết thúc phiên khi cần.
- Danh sách gọn 3–5 câu gần nhất của phiên hiện tại hiển thị trực tiếp ngay bên dưới để tiện theo dõi nếu lỡ nghe sót.

### Khi nào dừng

- Phiên dịch tiếp tục khi có câu nói mới.
- Phiên dịch dừng khi người dùng bấm nút `Dừng phiên`, đóng app, hoặc khi hệ điều hành kết thúc audio session.
- Khi kết thúc phiên có nội dung, tóm tắt phiên và các câu đã dịch được lưu cục bộ vào mục `History` (có thể xem lại từng câu và xóa sạch bất cứ lúc nào).
- Nếu app hỗ trợ chạy nền, phiên dịch có thể tiếp tục trong nền khi người dùng đã cấp quyền và hệ điều hành cho phép.
- App cần hiển thị lý do khi hệ điều hành ngắt microphone, Bluetooth hoặc tiến trình nền.

## 3. Pipeline dịch liên tục (2 chế độ vận hành)

```text
Microphone (Mic thật) / Nguồn Demo
    ↓
Audio session, audio route & Echo Guard (khi Output = Phone speaker)
    ↓
Voice activity detection (Silero VAD on-device)
    ↓
Chia đoạn theo khoảng ngắt tự nhiên
    ↓
Speech-to-text (Streaming Zipformer EN/VI)
  └─ EN ↔ VI: bật Spoken LID · EN → VI / VI → EN: tắt LID để tiết kiệm CPU/pin
    ↓
┌───────────────────────────────────────────────────────────┐
│ Tầng 1 · Mặc định (Miễn phí trên máy, không cần API)     │
│ On-device MT (ML Kit / Apple Translation)                 │
│ + Kho từ vựng offline 2 lớp (base_dictionary + user)      │
├───────────────────────────────────────────────────────────┤
│ Tầng 2 · Chế độ nâng cao (BYO API: Gemini / Groq / OpenAI)│
│ Dịch theo ngữ cảnh, phong cách & ưu tiên từ vựng cá nhân  │
│ (Auto-fallback về Tầng 1 khi mất mạng hoặc lỗi/hết quota) │
└───────────────────────────────────────────────────────────┘
    ↓
Hàng đợi Text-to-speech (OS Native TTS / Piper TTS)
  └─ Tùy chỉnh tốc độ đọc (0.85x–1.5x) + Auto speed-up khi dồn câu
    ↓
Tai nghe hoặc loa điện thoại
```

Mỗi đoạn dịch nên có các trường sau:

```json
{
  "sourceText": "...",
  "sourceLanguage": "en",
  "translatedText": "...",
  "targetLanguage": "vi",
  "engine": "on-device",
  "confidence": 0.98,
  "latencyMs": 1800,
  "glossaryHits": [],
  "createdAt": "..."
}
```

## 4. Cách chia đoạn, hàng đợi TTS & tốc độ đọc

- Dùng voice activity detection để biết khi nào người nói bắt đầu và kết thúc.
- Gửi audio theo các chunk nhỏ tới streaming ASR, cho phép tạo bản nháp trong lúc người nói còn đang nói.
- Chỉ đưa câu đã đủ ý vào translation và TTS; khi gặp khoảng ngắt tự nhiên thì chốt câu và phát bản dịch.
- Nếu câu quá dài, chia theo dấu câu hoặc khoảng thời gian tối đa.
- Giữ một hàng đợi TTS nhỏ để đoạn sau không chặn đoạn đang phát.
- **Tốc độ đọc TTS & Auto speed-up:** Người dùng chọn tốc độ mặc định (`0.85x` – `1.5x`) trong `Settings`. Khi bật `Auto speed-up`, nếu hàng đợi tồn từ 2 câu trở lên do người nói quá nhanh, app tự tăng nhẹ tốc độ phát (+15% đến +25%, tối đa 1.5x) để đuổi kịp nhịp hội thoại rồi trả về tốc độ gốc khi hàng đợi trống.

Mục tiêu bản đầu là độ trễ khoảng 1.5–3 giây sau khoảng ngắt của câu. App ưu tiên câu dịch tự nhiên và ổn định hơn việc đọc từng từ ngay lập tức.

## 5. Cấu hình microphone, tai nghe & Echo Guard

### Điều app có thể cố gắng thực hiện

- Chọn microphone đang được hệ điều hành định tuyến cho audio session.
- Yêu cầu chế độ microphone phù hợp cho nhận dạng giọng nói (`VOICE_RECOGNITION` / `UNPROCESSED` trên Android; `.playAndRecord` + `.allowBluetoothA2DP` trên iOS).
- Hỗ trợ tùy chọn `AudioPlaybackCapture` trên Android 10+ cho chế độ `Media`.
- Tắt các bộ lọc phần mềm do chính app tạo ra nếu chúng làm giảm độ rõ của giọng nói và hiển thị trạng thái thực tế của thiết bị sau khi áp dụng profile.

### Cơ chế Echo Guard khi phát loa ngoài (`Phone speaker`)

- Khi người dùng chọn đầu ra là **`Phone speaker`** thay vì tai nghe, app lập tức hiển thị **thanh cảnh báo màu ấm (Echo Guard)** giải thích nguy cơ micro thu ngược tiếng đọc bản dịch gây vọng lặp.
- App kích hoạt bảo vệ chống lặp vòng (**Half-duplex Gating**): tự động tạm dừng thu ASR trong lúc TTS đang phát qua loa ngoài, cộng thêm khoảng trễ bảo vệ (cooldown 250–400ms) sau khi phát xong, kết hợp ưu tiên bộ khử vọng AEC của hệ điều hành.
- Vẫn luôn khuyến nghị dùng tai nghe (Bluetooth, USB-C hoặc 3.5mm) để có trải nghiệm nghe dịch liên tục tốt nhất.

### Giới hạn cần ghi rõ & An toàn âm lượng

- Ứng dụng bên thứ ba không thể cam kết tắt được ANC, noise cancellation hoặc spatial audio của mọi mẫu tai nghe; nếu thiết bị không cho phép, app phải báo `Not supported by this device`.
- Bluetooth HFP và A2DP có giới hạn riêng về microphone và băng thông âm thanh; app cho người dùng chọn route khi hệ điều hành cho phép.
- Tăng âm lượng loa tai nghe không làm microphone thu được giọng nói tốt hơn. App **không ép âm lượng hệ thống lên mức tối đa**, dùng mức âm lượng người dùng chọn và đặt tên profile trong giao diện là `Capture profile`.

## 6. Kiến trúc Kho từ vựng Offline 2 lớp & Ôn tập

EarFlow **loại bỏ hoàn toàn phụ thuộc dữ liệu từ nguồn `Cambridge`** (không cào dữ liệu, không phụ thuộc mạng hay API trả phí bên thứ ba). Toàn bộ từ vựng vận hành theo mô hình **offline 2 lớp đóng gói sẵn**:

1. **Lớp 1 — `base_dictionary` (Đóng gói sẵn · Chỉ đọc):**
   - Đóng gói trực tiếp trong bản phát hành (**`data/vocab-pack.js`** ở bản Web/PWA và **`earflow-vocab.sqlite`** ở bản Mobile), **không cần tải lại từ Internet**.
   - Trên Mobile, file `earflow-vocab.sqlite` được sao chép sang thư mục lưu trữ bền vững của hệ điều hành (**`Documents` / `Application Support` trên iOS**, **`filesDir` trên Android**) — **tuyệt đối không đặt vào `Cache`** để tránh bị hệ điều hành tự xóa khi đầy bộ nhớ.
   - Chứa đầy đủ từ/cụm từ, phiên âm IPA, nghĩa tiếng Việt, câu ví dụ, cấp độ CEFR (`A1`–`C2`), chủ đề và nguồn mở hợp pháp (`EarFlow Core`, `CEFR Open`).
2. **Lớp 2 — `user_vocabulary` (Cá nhân · Đọc/Ghi cục bộ):**
   - Lưu mọi cụm từ bấm `Save phrase ＋` từ phiên live, từ người dùng tự nhập qua `+ Add word`, trạng thái sao (`Saved`), cờ đánh dấu cần ôn tập (`Needs review`) và tiến độ học.
   - Khi nâng cấp phiên bản app, `base_dictionary` được cập nhật độc lập mà không ghi đè dữ liệu cá nhân.
3. **Thao tác ôn tập & tính di động dữ liệu:**
   - **Nghe phát âm từng từ**, đánh dấu sao, đánh cờ cần ôn, xóa từ cá nhân trực tiếp trên từng dòng.
   - **Flashcard Review:** Chế độ lật thẻ ôn tập offline ngay trong mục `Vocabulary` (lọc theo `Needs review`, `Saved` hoặc `All`, hiển thị từ + IPA + ví dụ + nghĩa tiếng Việt).
   - **Xuất / Nhập file `.json` & `.csv`:** Cho phép sao lưu, chia sẻ hoặc chuyển kho từ vựng sang máy khác không cần tài khoản (file `.csv` kèm UTF-8 BOM để mở chuẩn tiếng Việt trong Excel/Anki).

## 7. Giao diện khung

### Màn hình Live translate

- Thanh thông báo gợi ý kết nối AI ở đầu màn hình (*"Bạn có muốn kết nối AI để tăng khả năng không?"*) — không chặn nút kích hoạt, tự động tắt sau khi kết nối AI hoặc khi người dùng chọn `Để sau` / `Không hỏi lại`.
- Thanh điều khiển hợp nhất: Audio Route (`Input → Output`), chuyển đổi nguồn **`Mic thật` / `Demo`**, chế độ nghe (`Conversation` / `Lecture` / `Media`), nút bấm chọn chiều dịch (**`EN ↔ VI` / `EN → VI` / `VI → EN`**), chip trạng thái engine (`Offline · Free` hoặc `✦ AI · <Provider>`), nút chính `Activate translation` và nút **`Dừng phiên`** khi đang chạy.
- Thanh cảnh báo **Echo Guard** màu ấm tự động hiển thị khi đầu ra là `Phone speaker`.
- 2 thẻ song song hiển thị bản gốc (ngôn ngữ nhận dạng + sóng âm) và bản dịch mới nhất (nút phát lại + `Save phrase ＋`).
- Danh sách **3–5 câu gần nhất** của phiên hiện tại.
- Bảng `Translation pipeline` (Listening → Recognizing → Translating → Playing back) và `Quick Glossary`.

### Màn hình Vocabulary

- Cụm hành động trên tiêu đề: **`Flashcard`**, **`Xuất file`**, **`Nhập file`**, **`＋ Add word`**.
- Thanh tìm kiếm tức thì + bộ lọc `All`, `Saved`, `Needs review`.
- Bảng từ vựng 4 cột (tự thích ứng dạng thẻ trên mobile `<= 760px`): Từ + IPA + ví dụ | Nghĩa tiếng Việt + badge CEFR/chủ đề | Nguồn | Cụm nút phát âm, đánh sao, cờ ôn tập, xóa từ cá nhân.
- Modal `+ Add word` và Modal `Flashcard Review`.

### Màn hình History

- Thanh công cụ tổng hợp số phiên đã lưu và nút **`Xóa toàn bộ lịch sử`** (có xác nhận vì quyền riêng tư).
- Danh sách phiên có thể bấm mở rộng để xem chi tiết từng câu gốc/bản dịch trong phiên, nghe lại hoặc lưu sang Vocabulary.

### Màn hình Settings & Modal Chế độ nâng cao (BYO API)

- **Advanced AI mode (API):** Chọn nhà cung cấp (`Google Gemini`, `Groq Cloud`, `OpenAI`, `Custom API`), nhập API Key cá nhân (ẩn/hiện), chọn phong cách ngữ cảnh, bật/tắt `Auto-fallback` và ngắt kết nối về mặc định.
- **Device Permissions (`#permissionsCard`):** Nút 1 chạm `Cấp tất cả quyền` (`#grantAllPermsBtn`) kích hoạt `requestAllDevicePermissions()`, kèm lưới trạng thái trực quan từng quyền (Microphone, Audio Devices, AudioContext, Screen Wake Lock, Notifications, Persistent Storage) với 4 mức badge (`Granted`, `Prompt`, `Denied`, `Unsupported`).
- **Tốc độ đọc TTS (`0.85x` – `1.5x`)** và tùy chọn **`Auto speed-up`** khi hàng đợi câu bị dồn.
- Audio device, Language pair, Continuous translation, Capture profile, Output volume và **Privacy** (xóa lịch sử, xóa dữ liệu cá nhân cục bộ).

## 8. Trạng thái cần xử lý

| Trạng thái | Hiển thị | Hành động của app |
| --- | --- | --- |
| Chưa kích hoạt | Activate translation | Chờ quyền và audio route |
| Đang khởi tạo | Preparing audio | Kiểm tra microphone, route và dịch vụ |
| Đang nghe | Listening continuously | Nhận audio liên tục (hiện nút `Dừng phiên`) |
| Đang nhận dạng | Recognizing | Tạo transcript tạm thời |
| Đang dịch | Translating | Dịch theo chiều đã chọn (2 chiều hoặc 1 chiều tiết kiệm CPU) |
| Đang phát | Playing back | Phát TTS qua output route (tự tăng tốc nếu dồn hàng đợi) |
| Loa ngoài (Echo Guard) | Echo Guard active | Hiện thanh cảnh báo ấm, tạm mute thu ASR lúc TTS đọc + cooldown |
| Không có / từ chối Mic | Mic unavailable | Báo rõ lý do và đề xuất chuyển nhanh sang chế độ `Demo` |
| Mất Bluetooth | Reconnecting | Thử kết nối lại và báo người dùng |
| Mất mạng | Offline mode | Chế độ mặc định vẫn dịch bình thường; AI nâng cao có Auto-fallback tự chuyển về on-device |
| Lỗi API / Hết hạn mức | Fallback to On-device | Tự động lùi về bộ dịch miễn phí trên máy không ngắt phiên và nhắc kiểm tra API Key |
| Không hỗ trợ hiệu ứng | Device limitation | Báo rõ hiệu ứng nào không thể tắt |
| Bị hệ điều hành dừng | Audio session ended | Hiển thị lý do và nút kích hoạt lại |

## 9. Quy tắc dữ liệu và riêng tư

- Không lưu file audio mặc định.
- Toàn bộ kho từ vựng 2 lớp (`base_dictionary` + `user_vocabulary`) lưu hoàn toàn cục bộ trên thiết bị, không cần tài khoản và không tải lại từ mạng.
- Ở chế độ mặc định (On-device), âm thanh và nội dung dịch được xử lý cục bộ 100% trên thiết bị.
- Với Chế độ nâng cao (BYO API): API Key chỉ lưu cục bộ trong vùng nhớ bảo mật (`iOS Keychain` / `Android EncryptedSharedPreferences`, hoặc `localStorage` trong bản prototype web), tuyệt đối không gửi key về máy chủ trung gian của EarFlow.
- Không sử dụng dữ liệu `Cambridge` hay cào trang web thương mại; mọi nguồn từ vựng mặc định đều là nguồn mở hợp pháp có ghi rõ `source` và cấp độ.
- Người dùng toàn quyền **xóa sạch lịch sử phiên**, xóa từ vựng cá nhân, xóa API Key, hoặc xuất/nhập dữ liệu cá nhân ra file `.json`/`.csv`.
- Hiển thị rõ khi chế độ AI đám mây đang bật và văn bản đang được gửi tới nhà cung cấp AI mà người dùng tự chọn.

## 10. Tiêu chí nghiệm thu khung MVP

- Mở app thấy thông báo gợi ý kết nối AI không chặn thao tác chính và nút kích hoạt rõ ràng.
- Khi kết nối AI thành công, thông báo gợi ý tự động tắt; khi chọn `Không hỏi lại`, người dùng phổ thông không bị hỏi lặp lại nhưng vẫn bật lại được trong `Settings`.
- Bấm `Activate translation` một lần chuyển sang dịch liên tục, hiển thị nút `Dừng phiên` tách biệt (không phải bấm lại cho từng câu) và cập nhật danh sách 3–5 câu gần nhất.
- Chuyển được giữa `Mic thật` và `Demo`; đổi được chiều dịch `EN ↔ VI`, `EN → VI`, `VI → EN`.
- Khi chọn đầu ra `Phone speaker`, hiển thị thanh cảnh báo Echo Guard.
- Cơ chế Tự động cấp tất cả quyền thiết bị chạy mượt khi bấm `Activate translation` hoặc `#grantAllPermsBtn`, cập nhật danh sách thiết bị thật (`REAL DEVICE` / `BLUETOOTH` / `FALLBACK`) khi `devicechange`, và fallback an toàn khi thiếu quyền hoặc thiếu API.
- Kho từ vựng offline 2 lớp hoạt động không cần mạng, không còn nhãn `Cambridge`; hỗ trợ tìm kiếm, lọc, lưu câu từ phiên live, `+ Add word`, nghe phát âm, đánh sao, đánh cờ ôn tập, `Flashcard Review` và `Xuất/Nhập .json & .csv`.
- Mục `History` cho xem lại từng câu trong phiên và có nút xóa sạch lịch sử.
- Mục `Settings` cho chỉnh tốc độ TTS, bật/tắt `Auto speed-up`, xem giới hạn thiết bị và cảnh báo an toàn âm lượng.
- Giao diện hiển thị gọn đẹp, không vỡ chữ hay mất nút hành động trên màn hình điện thoại (`<= 760px`).

## 11. Lộ trình xây dựng Mobile App (Flutter)

1. Khởi tạo dự án **Flutter** (iOS & Android) cùng lớp quản lý trạng thái phiên dịch và hàng đợi TTS.
2. Tích hợp **`sherpa_onnx`** (`Silero VAD` + `Streaming Zipformer EN/VI` int8 + `Spoken LID` có thể tắt ở chế độ 1 chiều).
3. Tích hợp dịch offline native (**`google_mlkit_translation`** trên Android, Apple **`Translation`** trên iOS) + kết nối BYO API trực tiếp kèm Auto-fallback.
4. Tích hợp TTS native hệ điều hành (`AVSpeechSynthesizer` / `Android TextToSpeech`) và tùy chọn tải giọng **`Piper TTS`**.
5. Làm Native Audio Session: **`AVAudioSession`** (`.playAndRecord` + `.allowBluetoothA2DP`) trên iOS; **`AudioRecord`** (`VOICE_RECOGNITION`/`UNPROCESSED`), **`AudioPlaybackCapture`** (chế độ Media) và Foreground Service trên Android.
6. Đóng gói sẵn **`earflow-vocab.sqlite`** vào thư mục bền vững (`Documents` / `Application Support` / `filesDir`, không dùng `Cache`) với schema 2 lớp + FTS5.
7. Kiểm thử thực tế trên tai nghe Bluetooth, USB-C, 3.5mm, loa ngoài (Echo Guard) và đo độ trễ, RAM, pin trên máy cấu hình thấp.
