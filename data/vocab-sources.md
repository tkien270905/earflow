# EarFlow Open Vocabulary Sources, Licensing & SQLite Architecture

Tài liệu này ghi nhận kết quả thẩm định nguồn từ vựng mở uy tín, cơ sở pháp lý cho việc loại bỏ hoàn toàn nhãn `'Cambridge'`, kiến trúc tách 2 bảng SQLite để bảo toàn dữ liệu cá nhân khi nâng cấp ứng dụng, và lộ trình mở rộng lên **100.000+ mục từ** cho bản Mobile offline.

---

## 1. Danh mục nguồn từ vựng mở đã xác minh

Mọi mục từ trong gói dữ liệu EarFlow (`data/vocab-pack.json`, `data/vocab-pack.js`, `data/earflow-vocab.sqlite`) đều gắn rõ trường `source` và `license`, tuân thủ chuỗi giấy phép mở tương thích **CC BY-SA 4.0**.

| ID | Tên nguồn hiển thị (`source`) | Tác giả / Dự án gốc | Phạm vi & Quy mô gốc | Giấy phép chính thức | Yêu cầu ghi công (Attribution) |
| --- | --- | --- | --- | --- | --- |
| `ngsl` | **NGSL Core** | *New General Service List* (v1.2) — Dr. Charles Browne, Dr. Brent Culligan & Joseph Phillips (`newgeneralservicelist.org`) | ~2.809 từ cốt lõi, bao phủ ~92% văn bản tiếng Anh thông dụng hằng ngày | **CC BY-SA 4.0** | Ghi công Browne, Culligan & Phillips; giữ giấy phép chia sẻ tương tự |
| `bsl` | **BSL Business** | *Business Service List* (v1.2) — Browne, Culligan & Phillips (`newgeneralservicelist.org`) | ~1.700–1.754 từ chuyên dụng môi trường doanh nghiệp, họp hành & quản trị | **CC BY-SA 4.0** | Ghi công Browne, Culligan & Phillips; giữ giấy phép chia sẻ tương tự |
| `nawl` | **NAWL Academic** | *New Academic Word List* (v1.2) — Browne, Culligan & Phillips (`newgeneralservicelist.org`) | ~963 từ học thuật tần suất cao không trùng với NGSL, phục vụ bài giảng & nghiên cứu | **CC BY-SA 4.0** | Ghi công Browne, Culligan & Phillips; giữ giấy phép chia sẻ tương tự |
| `wiktionary` | **Wiktionary / FreeDict** | Cộng đồng Wiktionary (`en`/`vi`), kho trích xuất JSON có cấu trúc **Kaikki.org** (Tatu Ylönen), dự án **FreeDict** (`freedict.org`, định dạng TEI XML / `dictd`), và nền tảng lịch sử **Hồ Ngọc Đức / FVDP** | Hàng trăm nghìn mục từ song ngữ Anh–Việt, phiên âm IPA và từ loại | **CC BY-SA 4.0** (Wiktionary & Kaikki; FreeDict dùng GPL/CC BY-SA; bản gốc FVDP dùng GPL v2+) | Ghi công cộng đồng Wiktionary / Kaikki.org; tách bạch tuân thủ giấy phép khi nhập dữ liệu GPL |
| `earflow` | **EarFlow Idioms** | Biên soạn riêng cho EarFlow (thành ngữ, cụm động từ, câu giao tiếp công sở & du lịch thực chiến) | Các cụm từ nói tự nhiên xuất hiện thường xuyên trong luồng nghe–dịch song ngữ | **CC BY-SA 4.0** (tác phẩm gốc mở CC BY-SA 4.0 / CC0) | Ghi công dự án EarFlow; phân phối đồng bộ theo gói từ vựng CC BY-SA 4.0 |

### Lưu ý chi tiết về chuỗi giấy phép Wiktionary / Kaikki / FreeDict / Hồ Ngọc Đức
1. **Hồ Ngọc Đức & Free Vietnamese Dictionary Project (FVDP):** Khởi xướng từ cuối thập niên 1990 và phát hành bộ từ điển Anh–Việt / Việt–Anh kinh điển theo giấy phép **GNU GPL (v2 trở lên)**.
2. **Hội nhập vào Wiktionary tiếng Việt:** TS. Hồ Ngọc Đức đã cấp phép đặc biệt để dữ liệu FVDP được đưa vào làm hạt nhân cho Wiktionary tiếng Việt theo điều khoản tương thích; toàn bộ nội dung Wiktionary hiện được phát hành dưới **CC BY-SA** (cấp phiên bản 4.0, song song GFDL cho văn bản).
3. **Kaikki.org:** Dự án khai phá dữ liệu (Tatu Ylönen) phân tích bản dump Wiktionary thành JSONL máy đọc được (kèm IPA, nghĩa, từ loại, ví dụ) và thừa kế nguyên vẹn giấy phép **CC BY-SA** của Wiktionary.
4. **FreeDict (`freedict.org`):** Kho từ điển song ngữ offline chuẩn TEI XML / `dictd` / StarDict theo giấy phép copyleft (**GPL** và/hoặc **CC BY-SA**).
5. **Nguyên tắc an toàn pháp lý của EarFlow:**
   - Bản phân phối web/mobile mặc định ưu tiên lát cắt **CC BY-SA 4.0** (NGSL + BSL + NAWL + Wiktionary/Kaikki + EarFlow Idioms) để toàn bộ gói dữ liệu có chung một giấy phép nhất quán, cho phép sử dụng miễn phí lẫn thương mại miễn là ghi công đầy đủ và chia sẻ lại dữ liệu dẫn xuất dưới CC BY-SA 4.0.
   - Nếu sau này người dùng hoặc bản Mobile tích hợp thêm tệp từ điển gốc phát hành riêng dưới **GPL** (như gói FVDP độc lập hoặc một số cặp FreeDict GPL), cần đóng gói thành mô-đun dữ liệu tải rời kèm đầy đủ văn bản giấy phép GPL và hướng dẫn truy cập dữ liệu nguồn.

---

## 2. Lý do loại bỏ hoàn toàn nhãn `'Cambridge'`

Trong bản nguyên mẫu ban đầu (`app.js`), một số mục từ mang nhãn nguồn `'Cambridge'`. **Nhãn này bắt buộc phải bị loại bỏ hoàn toàn** vì 3 lý do then chốt:

1. **Rủi ro bản quyền & thương hiệu nghiêm trọng:** Nội dung của *Cambridge Dictionary* (định nghĩa, câu ví dụ, phiên âm chuẩn hóa, bộ danh sách từ vựng thương mại) thuộc quyền sở hữu trí tuệ độc quyền của *Cambridge University Press & Assessment*, chỉ được phép sử dụng khi ký hợp đồng cấp phép thương mại hoặc qua API trả phí chính thức — **không được phép đóng gói offline hay phân phối lại miễn phí**.
2. **Mâu thuẫn với triết lý sản phẩm của EarFlow:** EarFlow hướng đến ứng dụng nghe–dịch miễn phí, chạy offline trên thiết bị mà không ép người dùng trả phí hay phụ thuộc API. Dựa vào nguồn từ điển đóng sẽ chặn khả năng phát hành công khai trên App Store / Google Play và mã nguồn mở.
3. **Kiểm soát tự động trong quy trình build:** Script `tools/build-vocab.js` tích hợp bước kiểm duyệt bắt buộc (CI gate) — nếu phát hiện bất kỳ chuỗi `Cambridge` (không phân biệt hoa thường) trong trường `source`, `license` hoặc `meta.sources`, quá trình đóng gói sẽ dừng ngay với mã lỗi khác 0.

---

## 3. Kiến trúc SQLite 2 bảng: Nâng cấp không mất từ cá nhân

Tệp `data/earflow-vocab.sqlite` được thiết kế tách biệt hoàn toàn giữa **dữ liệu từ điển nền tảng (chỉ đọc)** và **sổ từ cá nhân của người dùng (đọc/ghi)**:

### Bảng 1: `base_dictionary` (Chỉ đọc — thuộc về phiên bản ứng dụng)
```sql
CREATE TABLE base_dictionary (
  id TEXT PRIMARY KEY,
  en TEXT NOT NULL,
  vi TEXT NOT NULL,
  ipa TEXT,
  pos TEXT,
  cefr TEXT,
  category TEXT,
  example_en TEXT,
  example_vi TEXT,
  source TEXT,
  license TEXT
);

CREATE INDEX idx_base_dictionary_en ON base_dictionary (en COLLATE NOCASE);
CREATE INDEX idx_base_dictionary_category ON base_dictionary (category);
CREATE INDEX idx_base_dictionary_cefr ON base_dictionary (cefr);
```

### Bảng 2: `user_vocabulary` (Đọc/ghi — thuộc toàn quyền người dùng)
```sql
CREATE TABLE user_vocabulary (
  id TEXT PRIMARY KEY,
  en TEXT NOT NULL,
  vi TEXT NOT NULL,
  ipa TEXT,
  category TEXT,
  example_en TEXT,
  example_vi TEXT,
  saved INTEGER DEFAULT 1,
  needs_review INTEGER DEFAULT 0,
  source TEXT DEFAULT 'My Glossary',
  created_at TEXT NOT NULL
);

CREATE INDEX idx_user_vocabulary_en ON user_vocabulary (en COLLATE NOCASE);
CREATE INDEX idx_user_vocabulary_review ON user_vocabulary (needs_review);
```

### Lợi ích kiến trúc khi vận hành & nâng cấp
- **Nâng cấp gói từ điển an toàn 100%:** Khi phát hành `v1.1`, `v2.0` hoặc tải thêm gói 100.000+ từ, ứng dụng chỉ cần ghi đè/nạp mới `base_dictionary` (hoặc trên Mobile đặt `base_dictionary.sqlite` trong thư mục asset/cache và gắn qua `ATTACH DATABASE` ở chế độ `READONLY`), **tuyệt đối không chạm vào `user_vocabulary`**.
- **Ưu tiên thuật ngữ cá nhân (Glossary Override):** Khi tra cứu hoặc áp dụng glossary vào luồng dịch trực tiếp, ứng dụng truy vấn `user_vocabulary` trước rồi mới tra `base_dictionary`. Nhờ vậy, cách dịch riêng của người dùng (ví dụ thuật ngữ nội bộ công ty) luôn thắng bản dịch chung.
- **Sao lưu gọn nhẹ & tôn trọng quyền riêng tư:** Chỉ cần sao lưu hoặc xuất JSON/CSV bảng `user_vocabulary` (dung lượng vài KB–MB) thay vì cả bộ từ điển nền hàng chục MB; người dùng cũng có thể bấm xóa sạch dữ liệu cá nhân chỉ bằng `DELETE FROM user_vocabulary`.

---

## 4. Lộ trình mở rộng lên 100.000+ mục từ cho Mobile SQLite

| Giai đoạn | Quy mô mục từ | Nguồn dữ liệu chính | Định dạng & Dung lượng ước tính | Mục tiêu trải nghiệm |
| --- | --- | --- | --- | --- |
| **Giai đoạn 1 (MVP — v1.0.0, hiện tại)** | **250 mục từ** chọn lọc đều 5 chủ đề (`core`, `work`, `academic`, `idiom`, `travel`) | NGSL Core, BSL Business, NAWL Academic, Wiktionary / FreeDict, EarFlow Idioms | `vocab-pack.js` / `.json` (~119 KB) + `earflow-vocab.sqlite` (~124 KB) | Khởi chạy tức thì trên Web & Mobile, minh họa đầy đủ IPA, CEFR, ví dụ song ngữ & kiểm chứng Contract A |
| **Giai đoạn 2 (Core Learner Pack — v1.5)** | **~6.000–10.000 mục từ** | Trọn bộ **NGSL (2.809)** + **BSL (~1.700)** + **NAWL (963)** + **NGSL-S (Spoken)** + **TSL** + 1.500 cụm từ/thành ngữ EarFlow | SQLite ~2–4 MB (nén gzip/zstd < 1,2 MB) | Bao phủ >95% hội thoại đời sống, họp công việc & bài giảng đại học offline |
| **Giai đoạn 3 (Full Offline Dictionary — v2.0 Mobile)** | **100.000+ mục từ** (Anh → Việt & Việt → Anh) | Pipeline ETL tự động từ **Kaikki.org JSONL** (Wiktionary `en`/`vi`) + **FreeDict TEI XML** + chuẩn hóa thuật ngữ chuyên ngành | SQLite nén tải rời ~15–25 MB (giải nén ~45–70 MB trên thiết bị) | Tra cứu toàn diện không cần mạng, hỗ trợ gợi ý cụm từ trong luồng nghe–dịch theo thời gian thực |

### Kỹ thuật tối ưu cho bản Mobile SQLite 100.000+ mục từ
1. **Tìm kiếm toàn văn siêu tốc (`FTS5`):** Tạo bảng ảo `FTS5` với tokenizer `unicode61 remove_diacritics 2` để tìm kiếm tiền tố tiếng Anh và tìm tiếng Việt **không cần gõ dấu** trong dưới 10ms ngay trên điện thoại tầm trung.
2. **Tách tệp vật lý trên thiết bị:**
   - `earflow-base-vX.sqlite` (read-only, đặt ở thư mục `Application Support` / `filesDir`, tải bổ sung qua Wi-Fi kèm kiểm tra `SHA-256`).
   - `earflow-user.sqlite` (chứa `user_vocabulary`, `saved_phrases`, `review_history`, bật WAL mode và hỗ trợ xuất/nhập bản sao lưu).
3. **Chuẩn hóa & giảm dung lượng ETL:**
   - Lọc trùng theo `(lower(en), pos)`, ưu tiên nghĩa ngắn gọn phù hợp ngữ cảnh nghe–nói cho cột `vi` và đưa nghĩa mở rộng vào bảng phụ `entry_senses` khi vượt 100.000 mục.
   - Chạy `PRAGMA page_size = 4096; ANALYZE; VACUUM;` trước khi đóng gói và nén `zstd` để giảm ~65–70% dung lượng tải xuống.
4. **Cập nhật gia tăng (Delta Updates):** Dùng bảng `pack_manifest` (`version`, `sha256`, `entry_count`, `updated_at`) để chỉ tải bản vá định kỳ thay vì tải lại toàn bộ tệp SQLite.
