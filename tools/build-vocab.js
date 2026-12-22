#!/usr/bin/env node
'use strict';

/**
 * EarFlow Open Vocabulary Builder & Validator
 *
 * Generates:
 *   1. data/vocab-pack.json   (UTF-8 structured JSON, Contract A)
 *   2. data/vocab-pack.js     (Browser window.EARFLOW_VOCAB_PACK + CommonJS module.exports)
 *   3. data/earflow-vocab.sqlite (SQLite with base_dictionary + user_vocabulary tables)
 *
 * Run: node tools/build-vocab.js
 */

const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const JSON_OUT = path.join(DATA_DIR, 'vocab-pack.json');
const JS_OUT = path.join(DATA_DIR, 'vocab-pack.js');
const SQLITE_OUT = path.join(DATA_DIR, 'earflow-vocab.sqlite');

const META_VERSION = '1.0.0';
const META_UPDATED_AT = '2026-12-22';

const SOURCES = [
  { id: 'ngsl', name: 'NGSL Core', license: 'CC BY-SA 4.0' },
  { id: 'bsl', name: 'BSL Business', license: 'CC BY-SA 4.0' },
  { id: 'nawl', name: 'NAWL Academic', license: 'CC BY-SA 4.0' },
  { id: 'wiktionary', name: 'Wiktionary / FreeDict', license: 'CC BY-SA 4.0' },
  { id: 'earflow', name: 'EarFlow Idioms', license: 'CC BY-SA 4.0' }
];

const VALID_POS = new Set(['noun', 'verb', 'adj', 'adv', 'phrase', 'idiom']);
const VALID_CEFR = new Set(['A1', 'A2', 'B1', 'B2', 'C1']);
const VALID_CATEGORIES = new Set(['core', 'work', 'academic', 'idiom', 'travel']);
const VALID_SOURCE_NAMES = new Set(SOURCES.map(s => s.name));
const SOURCE_LICENSE_MAP = new Map(SOURCES.map(s => [s.name, s.license]));

/**
 * Compact curated tuple format:
 * [en, vi, ipa, pos, cefr, category, exampleEn, exampleVi, source]
 *
 * 250 high-quality entries evenly distributed across 5 categories:
 *   - work (50)
 *   - core (50)
 *   - academic (50)
 *   - idiom (50)
 *   - travel (50)
 */
const RAW_ENTRIES = [
  // =========================================================================
  // 1. WORK (50 entries) — Meetings, Projects, Product, Business Operations
  // =========================================================================
  [
    'clear direction',
    'định hướng rõ ràng',
    '/klɪə dɪˈrekʃn/',
    'phrase',
    'B1',
    'work',
    'When you start a new project, the first thing you need is a clear direction.',
    'Khi bắt đầu một dự án mới, điều đầu tiên bạn cần là một định hướng rõ ràng.',
    'BSL Business'
  ],
  [
    'milestone',
    'cột mốc quan trọng',
    '/ˈmaɪlstəʊn/',
    'noun',
    'B2',
    'work',
    'We should agree on the next milestone before we leave this meeting.',
    'Chúng ta nên thống nhất về cột mốc tiếp theo trước khi rời cuộc họp này.',
    'BSL Business'
  ],
  [
    'move forward',
    'tiến lên / triển khai tiếp',
    '/muːv ˈfɔːwəd/',
    'phrase',
    'B1',
    'work',
    'Let us review the feedback carefully before we move forward with the launch.',
    'Hãy xem kỹ các góp ý trước khi chúng ta triển khai tiếp kế hoạch ra mắt.',
    'BSL Business'
  ],
  [
    'make sure',
    'đảm bảo / chắc chắn',
    '/meɪk ʃʊə/',
    'phrase',
    'A2',
    'work',
    'Please make sure everyone receives the updated slides before noon.',
    'Vui lòng đảm bảo mọi người đều nhận được bản trình chiếu mới trước buổi trưa.',
    'BSL Business'
  ],
  [
    'kick off',
    'khởi động / bắt đầu',
    '/kɪk ɒf/',
    'phrase',
    'B2',
    'work',
    'Just let me know whenever you are ready to kick off the design sprint.',
    'Cứ cho tôi biết bất cứ khi nào bạn sẵn sàng khởi động tuần thiết kế nhé.',
    'EarFlow Idioms'
  ],
  [
    'trade-off',
    'sự đánh đổi',
    '/ˈtreɪd ɒf/',
    'noun',
    'B2',
    'work',
    'There is always a trade-off between faster delivery and adding extra features.',
    'Luôn có sự đánh đổi giữa việc bàn giao nhanh hơn và việc thêm nhiều tính năng.',
    'BSL Business'
  ],
  [
    'stakeholder',
    'bên liên quan',
    '/ˈsteɪkhəʊldə/',
    'noun',
    'B2',
    'work',
    'Every key stakeholder approved the revised timeline yesterday.',
    'Tất cả các bên liên quan chủ chốt đã phê duyệt tiến độ điều chỉnh vào hôm qua.',
    'BSL Business'
  ],
  [
    'follow up',
    'theo dõi tiếp / liên hệ lại',
    '/ˈfɒləʊ ʌp/',
    'phrase',
    'B1',
    'work',
    'I will follow up with the client tomorrow morning to confirm the contract.',
    'Tôi sẽ liên hệ lại với khách hàng vào sáng mai để xác nhận hợp đồng.',
    'EarFlow Idioms'
  ],
  [
    'wrap up',
    'kết thúc / tóm gọn lại',
    '/ræp ʌp/',
    'phrase',
    'B1',
    'work',
    'Before wrapping up this meeting, let us summarize the next steps.',
    'Trước khi kết thúc cuộc họp này, hãy cùng tóm tắt các bước tiếp theo.',
    'EarFlow Idioms'
  ],
  [
    'takeaway',
    'điểm rút ra / ý chính',
    '/ˈteɪkəweɪ/',
    'noun',
    'B2',
    'work',
    'The main takeaway from the workshop is that users want offline reliability.',
    'Điểm rút ra chính từ buổi hội thảo là người dùng cần sự ổn định khi ngoại tuyến.',
    'EarFlow Idioms'
  ],
  [
    'bottleneck',
    'điểm nghẽn / nút thắt cổ chai',
    '/ˈbɒtlnek/',
    'noun',
    'B2',
    'work',
    'Manual testing became the biggest bottleneck in our release pipeline.',
    'Kiểm thử thủ công đã trở thành điểm nghẽn lớn nhất trong quy trình phát hành của chúng tôi.',
    'BSL Business'
  ],
  [
    'align on',
    'thống nhất về',
    '/əˈlaɪn ɒn/',
    'phrase',
    'B2',
    'work',
    'Let us align on the top three priorities for this quarter.',
    'Hãy cùng thống nhất về ba ưu tiên hàng đầu cho quý này.',
    'EarFlow Idioms'
  ],
  [
    'deliverable',
    'hạng mục bàn giao',
    '/dɪˈlɪvərəbl/',
    'noun',
    'B2',
    'work',
    'Each team listed its weekly deliverables in the shared tracker.',
    'Mỗi nhóm đã liệt kê các hạng mục bàn giao hằng tuần vào bảng theo dõi chung.',
    'BSL Business'
  ],
  [
    'agenda',
    'chương trình cuộc họp',
    '/əˈdʒendə/',
    'noun',
    'B1',
    'work',
    'Could you share the meeting agenda at least one hour in advance?',
    'Bạn có thể gửi chương trình cuộc họp trước ít nhất một tiếng được không?',
    'BSL Business'
  ],
  [
    'deadline',
    'hạn chót',
    '/ˈdedlaɪn/',
    'noun',
    'B1',
    'work',
    'We worked closely together to meet the Friday deadline without cutting quality.',
    'Chúng tôi đã phối hợp chặt chẽ để kịp hạn chót thứ Sáu mà không giảm chất lượng.',
    'BSL Business'
  ],
  [
    'prioritize',
    'sắp xếp ưu tiên',
    '/praɪˈɒrətaɪz/',
    'verb',
    'B2',
    'work',
    'We need to prioritize critical bug fixes before building new screens.',
    'Chúng ta cần ưu tiên sửa các lỗi nghiêm trọng trước khi làm màn hình mới.',
    'BSL Business'
  ],
  [
    'bandwidth',
    'quỹ thời gian / sức chứa công việc',
    '/ˈbændwɪdθ/',
    'noun',
    'B2',
    'work',
    'Our design team does not have the bandwidth to take on another project this month.',
    'Nhóm thiết kế không đủ quỹ thời gian để nhận thêm dự án khác trong tháng này.',
    'EarFlow Idioms'
  ],
  [
    'roadmap',
    'lộ trình phát triển',
    '/ˈrəʊdmæp/',
    'noun',
    'B2',
    'work',
    'The product roadmap outlines every major release for the next twelve months.',
    'Lộ trình sản phẩm phác thảo từng đợt phát hành lớn trong mười hai tháng tới.',
    'BSL Business'
  ],
  [
    'action item',
    'đầu việc cần triển khai',
    '/ˈækʃn ˈaɪtəm/',
    'phrase',
    'B2',
    'work',
    'Every action item from the call has an owner and a due date.',
    'Mỗi đầu việc sau cuộc gọi đều có người phụ trách và ngày hoàn thành.',
    'EarFlow Idioms'
  ],
  [
    'blocker',
    'trở ngại chặn tiến độ',
    '/ˈblɒkə/',
    'noun',
    'B2',
    'work',
    'Please flag any technical blocker during our daily stand-up.',
    'Hãy báo ngay mọi trở ngại kỹ thuật trong buổi họp đứng hằng ngày.',
    'BSL Business'
  ],
  [
    'escalate',
    'báo cáo vượt cấp / nâng mức xử lý',
    '/ˈeskəleɪt/',
    'verb',
    'C1',
    'work',
    'If the outage lasts longer than ten minutes, escalate it to the on-call lead.',
    'Nếu sự cố kéo dài hơn mười phút, hãy nâng mức xử lý lên trưởng nhóm trực.',
    'BSL Business'
  ],
  [
    'delegate',
    'phân công / ủy quyền',
    '/ˈdelɪɡeɪt/',
    'verb',
    'B2',
    'work',
    'A strong manager knows how to delegate routine tasks effectively.',
    'Một người quản lý giỏi biết cách phân công các việc định kỳ một cách hiệu quả.',
    'BSL Business'
  ],
  [
    'feedback',
    'phản hồi / góp ý',
    '/ˈfiːdbæk/',
    'noun',
    'B1',
    'work',
    'Customer feedback helped us simplify the audio setup screen.',
    'Phản hồi của khách hàng đã giúp chúng tôi đơn giản hóa màn hình cài đặt âm thanh.',
    'BSL Business'
  ],
  [
    'budget',
    'ngân sách',
    '/ˈbʌdʒɪt/',
    'noun',
    'B1',
    'work',
    'The marketing campaign stayed well within the approved budget.',
    'Chiến dịch tiếp thị vẫn nằm gọn trong phạm vi ngân sách đã được duyệt.',
    'BSL Business'
  ],
  [
    'revenue',
    'doanh thu',
    '/ˈrevənjuː/',
    'noun',
    'B2',
    'work',
    'Annual recurring revenue grew by twenty percent after the regional expansion.',
    'Doanh thu định kỳ hằng năm tăng hai mươi phần trăm sau khi mở rộng khu vực.',
    'BSL Business'
  ],
  [
    'forecast',
    'dự báo',
    '/ˈfɔːkɑːst/',
    'noun',
    'B2',
    'work',
    'Our sales forecast predicts stronger demand in the fourth quarter.',
    'Bản dự báo bán hàng của chúng tôi cho thấy nhu cầu mạnh hơn vào quý bốn.',
    'BSL Business'
  ],
  [
    'quarterly',
    'hằng quý',
    '/ˈkwɔːtəli/',
    'adj',
    'B2',
    'work',
    'The leadership team hosts a quarterly review with all departments.',
    'Ban lãnh đạo tổ chức buổi đánh giá hằng quý cùng tất cả các phòng ban.',
    'BSL Business'
  ],
  [
    'negotiate',
    'đàm phán / thương lượng',
    '/nɪˈɡəʊʃieɪt/',
    'verb',
    'B2',
    'work',
    'Both companies negotiated a flexible partnership agreement.',
    'Cả hai công ty đã đàm phán một thỏa thuận hợp tác linh hoạt.',
    'BSL Business'
  ],
  [
    'proposal',
    'bản đề xuất',
    '/prəˈpəʊzl/',
    'noun',
    'B1',
    'work',
    'She submitted a concise proposal for migrating the database.',
    'Cô ấy đã nộp một bản đề xuất súc tích về việc chuyển đổi cơ sở dữ liệu.',
    'BSL Business'
  ],
  [
    'contract',
    'hợp đồng',
    '/ˈkɒntrækt/',
    'noun',
    'B1',
    'work',
    'Legal needs two business days to review the vendor contract.',
    'Bộ phận pháp chế cần hai ngày làm việc để rà soát hợp đồng nhà cung cấp.',
    'BSL Business'
  ],
  [
    'compliance',
    'sự tuân thủ quy định',
    '/kəmˈplaɪəns/',
    'noun',
    'C1',
    'work',
    'Using open-licensed datasets simplifies legal compliance for mobile apps.',
    'Dùng bộ dữ liệu có giấy phép mở giúp đơn giản hóa việc tuân thủ pháp lý cho ứng dụng di động.',
    'BSL Business'
  ],
  [
    'benchmark',
    'chuẩn đối chiếu / mức chuẩn',
    '/ˈbentʃmɑːk/',
    'noun',
    'B2',
    'work',
    'We ran a latency benchmark across five mid-range smartphones.',
    'Chúng tôi đã chạy bài đo chuẩn đối chiếu độ trễ trên năm chiếc điện thoại tầm trung.',
    'BSL Business'
  ],
  [
    'scalable',
    'có khả năng mở rộng quy mô',
    '/ˈskeɪləbl/',
    'adj',
    'B2',
    'work',
    'We need a scalable architecture that still feels fast offline.',
    'Chúng ta cần một kiến trúc có khả năng mở rộng nhưng vẫn phản hồi nhanh khi ngoại tuyến.',
    'Wiktionary / FreeDict'
  ],
  [
    'streamline',
    'tinh gọn / tối ưu quy trình',
    '/ˈstriːmlaɪn/',
    'verb',
    'C1',
    'work',
    'Automation helped streamline our weekly vocabulary quality checks.',
    'Tự động hóa đã giúp tinh gọn quy trình kiểm định chất lượng từ vựng hằng tuần.',
    'BSL Business'
  ],
  [
    'onboarding',
    'quy trình hội nhập nhân sự mới',
    '/ˈɒnbɔːdɪŋ/',
    'noun',
    'B2',
    'work',
    'Good onboarding documentation helps new engineers contribute in their first week.',
    'Tài liệu hội nhập tốt giúp kỹ sư mới đóng góp ngay trong tuần đầu tiên.',
    'Wiktionary / FreeDict'
  ],
  [
    'turnover',
    'tỷ lệ thay đổi nhân sự / doanh số',
    '/ˈtɜːnəʊvə/',
    'noun',
    'B2',
    'work',
    'Clear career paths significantly reduced employee turnover last year.',
    'Lộ trình nghề nghiệp rõ ràng đã giúp giảm đáng kể tỷ lệ nhân sự nghỉ việc năm ngoái.',
    'BSL Business'
  ],
  [
    'invoice',
    'hóa đơn thanh toán',
    '/ˈɪnvɔɪs/',
    'noun',
    'B1',
    'work',
    'Please attach the purchase order number to your monthly invoice.',
    'Vui lòng đính kèm mã đơn đặt hàng vào hóa đơn thanh toán hằng tháng của bạn.',
    'BSL Business'
  ],
  [
    'reimburse',
    'hoàn trả chi phí',
    '/ˌriːɪmˈbɜːs/',
    'verb',
    'B2',
    'work',
    'The company will reimburse approved travel expenses within ten days.',
    'Công ty sẽ hoàn trả các chi phí công tác được duyệt trong vòng mười ngày.',
    'BSL Business'
  ],
  [
    'collaborate',
    'phối hợp / cộng tác',
    '/kəˈlæbəreɪt/',
    'verb',
    'B1',
    'work',
    'Engineers and linguists collaborate closely to refine natural translations.',
    'Các kỹ sư và nhà ngôn ngữ phối hợp chặt chẽ để trau chuốt bản dịch tự nhiên.',
    'BSL Business'
  ],
  [
    'consensus',
    'sự đồng thuận',
    '/kənˈsensəs/',
    'noun',
    'C1',
    'work',
    'After an open discussion, the committee reached a consensus on the release date.',
    'Sau cuộc thảo luận cởi mở, hội đồng đã đạt được sự đồng thuận về ngày phát hành.',
    'BSL Business'
  ],
  [
    'feasibility',
    'tính khả thi',
    '/ˌfiːzəˈbɪləti/',
    'noun',
    'C1',
    'work',
    'We conducted a feasibility study on running speech recognition entirely on-device.',
    'Chúng tôi đã thực hiện nghiên cứu tính khả thi về việc chạy nhận dạng giọng nói hoàn toàn trên thiết bị.',
    'BSL Business'
  ],
  [
    'implementation',
    'việc triển khai thực hiện',
    '/ˌɪmplɪmenˈteɪʃn/',
    'noun',
    'B2',
    'work',
    'The implementation phase will begin as soon as the API contract is finalized.',
    'Giai đoạn triển khai thực hiện sẽ bắt đầu ngay khi chốt xong giao ước API.',
    'BSL Business'
  ],
  [
    'roll out',
    'triển khai rộng rãi / tung ra',
    '/rəʊl aʊt/',
    'phrase',
    'B2',
    'work',
    'We plan to roll out the offline dictionary update to ten percent of users first.',
    'Chúng tôi dự định triển khai bản cập nhật từ điển ngoại tuyến cho mười phần trăm người dùng trước.',
    'EarFlow Idioms'
  ],
  [
    'sign off',
    'phê duyệt / ký duyệt',
    '/saɪn ɒf/',
    'phrase',
    'B2',
    'work',
    'We are waiting for security to sign off on the new credential storage flow.',
    'Chúng tôi đang chờ bộ phận bảo mật phê duyệt luồng lưu trữ thông tin xác thực mới.',
    'EarFlow Idioms'
  ],
  [
    'touch base',
    'liên hệ trao đổi nhanh',
    '/tʌtʃ beɪs/',
    'phrase',
    'B2',
    'work',
    'Let us touch base on Thursday afternoon to check progress on the demo.',
    'Hãy liên hệ trao đổi nhanh vào chiều thứ Năm để kiểm tra tiến độ bản trình diễn.',
    'EarFlow Idioms'
  ],
  [
    'circle back',
    'quay lại trao đổi sau',
    '/ˈsɜːkl bæk/',
    'phrase',
    'B2',
    'work',
    'That is a great question; let me check the numbers and circle back this afternoon.',
    'Câu hỏi rất hay; để tôi kiểm tra lại số liệu rồi quay lại trao đổi vào chiều nay nhé.',
    'EarFlow Idioms'
  ],
  [
    'prototype',
    'bản mẫu thử nghiệm',
    '/ˈprəʊtətaɪp/',
    'noun',
    'B2',
    'work',
    'Testing an interactive prototype early saved us weeks of rework.',
    'Thử nghiệm sớm một bản mẫu tương tác đã giúp chúng tôi tiết kiệm nhiều tuần làm lại.',
    'Wiktionary / FreeDict'
  ],
  [
    'workflow',
    'quy trình làm việc',
    '/ˈwɜːkfləʊ/',
    'noun',
    'B1',
    'work',
    'A single-tap activation keeps the live listening workflow effortless.',
    'Thao tác kích hoạt một chạm giữ cho quy trình nghe trực tiếp thật nhẹ nhàng.',
    'Wiktionary / FreeDict'
  ],
  [
    'metric',
    'chỉ số đo lường',
    '/ˈmetrɪk/',
    'noun',
    'B2',
    'work',
    'Response latency is our primary quality metric for live translation.',
    'Độ trễ phản hồi là chỉ số đo lường chất lượng chính cho tính năng dịch trực tiếp.',
    'BSL Business'
  ],
  [
    'ownership',
    'tinh thần làm chủ / trách nhiệm phụ trách',
    '/ˈəʊnəʃɪp/',
    'noun',
    'B2',
    'work',
    'Taking full ownership of the issue helped the team resolve it quickly.',
    'Tinh thần nhận trách nhiệm trọn vẹn đối với sự cố đã giúp cả nhóm xử lý rất nhanh.',
    'BSL Business'
  ],

  // =========================================================================
  // 2. CORE (50 entries) — Essential High-Frequency General English (A1–B2)
  // =========================================================================
  [
    'actually',
    'thực ra / thật sự',
    '/ˈæktʃuəli/',
    'adv',
    'A2',
    'core',
    'The app actually works completely offline without requiring an account.',
    'Ứng dụng thực ra hoạt động hoàn toàn ngoại tuyến mà không cần tài khoản.',
    'NGSL Core'
  ],
  [
    'approach',
    'cách tiếp cận',
    '/əˈprəʊtʃ/',
    'noun',
    'B1',
    'core',
    'We chose a simple approach so anyone can start listening immediately.',
    'Chúng tôi chọn một cách tiếp cận đơn giản để ai cũng có thể bắt đầu nghe ngay.',
    'NGSL Core'
  ],
  [
    'available',
    'có sẵn / rảnh rỗi',
    '/əˈveɪləbl/',
    'adj',
    'A2',
    'core',
    'Are you available for a quick call after lunch?',
    'Bạn có rảnh để gọi trao đổi nhanh sau bữa trưa không?',
    'NGSL Core'
  ],
  [
    'benefit',
    'lợi ích',
    '/ˈbenɪfɪt/',
    'noun',
    'B1',
    'core',
    'A major benefit of local processing is stronger privacy for your conversations.',
    'Một lợi ích lớn của việc xử lý cục bộ là quyền riêng tư cao hơn cho cuộc trò chuyện của bạn.',
    'NGSL Core'
  ],
  [
    'challenge',
    'thử thách',
    '/ˈtʃælɪndʒ/',
    'noun',
    'B1',
    'core',
    'Background noise in busy cafes remains a real challenge for microphones.',
    'Tiếng ồn nền ở các quán cà phê đông đúc vẫn là một thử thách thực sự đối với micro.',
    'NGSL Core'
  ],
  [
    'clarify',
    'làm rõ',
    '/ˈklærəfaɪ/',
    'verb',
    'B2',
    'core',
    'Could you clarify what you meant by the second requirement?',
    'Bạn có thể làm rõ ý bạn muốn nói ở yêu cầu thứ hai được không?',
    'NGSL Core'
  ],
  [
    'comfortable',
    'thoải mái',
    '/ˈkʌmftəbl/',
    'adj',
    'A2',
    'core',
    'Keep the headset at a comfortable volume during long sessions.',
    'Hãy giữ tai nghe ở mức âm lượng thoải mái trong các phiên nghe dài.',
    'NGSL Core'
  ],
  [
    'compare',
    'so sánh',
    '/kəmˈpeə/',
    'verb',
    'A2',
    'core',
    'Let us compare both translations side by side before choosing one.',
    'Hãy so sánh cả hai bản dịch đặt cạnh nhau trước khi chọn một bản.',
    'NGSL Core'
  ],
  [
    'confirm',
    'xác nhận',
    '/kənˈfɜːm/',
    'verb',
    'B1',
    'core',
    'Please confirm the address before the driver leaves.',
    'Vui lòng xác nhận địa chỉ trước khi tài xế xuất phát.',
    'NGSL Core'
  ],
  [
    'consider',
    'cân nhắc / xem xét',
    '/kənˈsɪdə/',
    'verb',
    'B1',
    'core',
    'You should consider saving unfamiliar phrases to review later.',
    'Bạn nên cân nhắc lưu lại các cụm từ chưa quen để ôn tập sau.',
    'NGSL Core'
  ],
  [
    'context',
    'ngữ cảnh / bối cảnh',
    '/ˈkɒntekst/',
    'noun',
    'B1',
    'core',
    'The meaning of a word often changes depending on the context.',
    'Nghĩa của một từ thường thay đổi tùy thuộc vào ngữ cảnh.',
    'NGSL Core'
  ],
  [
    'convenient',
    'thuận tiện',
    '/kənˈviːniənt/',
    'adj',
    'B1',
    'core',
    'Hands-free translation is very convenient when you are walking.',
    'Tính năng dịch rảnh tay rất thuận tiện khi bạn đang đi bộ.',
    'NGSL Core'
  ],
  [
    'decide',
    'quyết định',
    '/dɪˈsaɪd/',
    'verb',
    'A2',
    'core',
    'We need to decide which audio output device to use today.',
    'Chúng ta cần quyết định sẽ dùng thiết bị phát âm thanh nào hôm nay.',
    'NGSL Core'
  ],
  [
    'depend on',
    'phụ thuộc vào',
    '/dɪˈpend ɒn/',
    'phrase',
    'A2',
    'core',
    'Audio quality can depend on the microphone built into your headset.',
    'Chất lượng âm thanh có thể phụ thuộc vào micro tích hợp trong tai nghe của bạn.',
    'NGSL Core'
  ],
  [
    'describe',
    'mô tả',
    '/dɪˈskraɪb/',
    'verb',
    'A2',
    'core',
    'Can you describe the problem you noticed on the login page?',
    'Bạn có thể mô tả sự cố mà bạn thấy trên trang đăng nhập không?',
    'NGSL Core'
  ],
  [
    'detail',
    'chi tiết',
    '/ˈdiːteɪl/',
    'noun',
    'A2',
    'core',
    'Thank you for explaining every detail so patiently.',
    'Cảm ơn bạn đã giải thích mọi chi tiết một cách kiên nhẫn như vậy.',
    'NGSL Core'
  ],
  [
    'effective',
    'hiệu quả',
    '/ɪˈfektɪv/',
    'adj',
    'B1',
    'core',
    'Short daily listening sessions are an effective way to build fluency.',
    'Những phiên nghe ngắn mỗi ngày là một cách hiệu quả để rèn sự trôi chảy.',
    'NGSL Core'
  ],
  [
    'encourage',
    'khuyến khích / động viên',
    '/ɪnˈkʌrɪdʒ/',
    'verb',
    'B1',
    'core',
    'We encourage learners to repeat each translated phrase out loud.',
    'Chúng tôi khuyến khích người học đọc nhẩm lại từng câu đã dịch thành tiếng.',
    'NGSL Core'
  ],
  [
    'essential',
    'thiết yếu / cốt lõi',
    '/ɪˈsenʃl/',
    'adj',
    'B1',
    'core',
    'Clear pronunciation is essential when speaking in noisy environments.',
    'Phát âm rõ ràng là điều thiết yếu khi nói chuyện trong môi trường ồn ào.',
    'NGSL Core'
  ],
  [
    'eventually',
    'cuối cùng thì',
    '/ɪˈventʃuəli/',
    'adv',
    'B1',
    'core',
    'With steady practice, you will eventually understand fast native speech.',
    'Với việc luyện tập đều đặn, cuối cùng bạn sẽ hiểu được lời nói nhanh của người bản xứ.',
    'NGSL Core'
  ],
  [
    'experience',
    'kinh nghiệm / trải nghiệm',
    '/ɪkˈspɪəriəns/',
    'noun',
    'A2',
    'core',
    'Her experience working abroad made the conversation flow smoothly.',
    'Kinh nghiệm làm việc ở nước ngoài của cô ấy giúp cuộc trò chuyện diễn ra rất trôi chảy.',
    'NGSL Core'
  ],
  [
    'explain',
    'giải thích',
    '/ɪkˈspleɪn/',
    'verb',
    'A2',
    'core',
    'Could you explain this idiom with a simple everyday example?',
    'Bạn có thể giải thích thành ngữ này bằng một ví dụ đời thường đơn giản không?',
    'NGSL Core'
  ],
  [
    'familiar',
    'quen thuộc',
    '/fəˈmɪliə/',
    'adj',
    'B1',
    'core',
    'This expression sounds familiar because we heard it in yesterday’s lecture.',
    'Cách diễn đạt này nghe quen thuộc vì chúng ta đã nghe trong bài giảng hôm qua.',
    'NGSL Core'
  ],
  [
    'flexible',
    'linh hoạt',
    '/ˈfleksəbl/',
    'adj',
    'B1',
    'core',
    'Our schedule is flexible, so feel free to suggest another time.',
    'Lịch trình của chúng tôi khá linh hoạt, nên bạn cứ thoải mái đề xuất giờ khác.',
    'NGSL Core'
  ],
  [
    'focus',
    'tập trung',
    '/ˈfəʊkəs/',
    'verb',
    'A2',
    'core',
    'Let us focus on listening carefully instead of translating word by word.',
    'Hãy tập trung nghe thật kỹ thay vì dịch từng từ một.',
    'NGSL Core'
  ],
  [
    'habit',
    'thói quen',
    '/ˈhæbɪt/',
    'noun',
    'A2',
    'core',
    'Reviewing five saved words every evening is an easy habit to maintain.',
    'Ôn lại năm từ đã lưu mỗi tối là một thói quen dễ duy trì.',
    'NGSL Core'
  ],
  [
    'however',
    'tuy nhiên',
    '/haʊˈevə/',
    'adv',
    'A2',
    'core',
    'The train was slightly delayed; however, we still arrived on time.',
    'Chuyến tàu bị trễ một chút; tuy nhiên, chúng tôi vẫn đến kịp giờ.',
    'NGSL Core'
  ],
  [
    'improve',
    'cải thiện',
    '/ɪmˈpruːv/',
    'verb',
    'A2',
    'core',
    'Switching to a closer microphone can dramatically improve recognition.',
    'Chuyển sang micro đặt gần hơn có thể cải thiện đáng kể độ nhận dạng giọng nói.',
    'NGSL Core'
  ],
  [
    'include',
    'bao gồm',
    '/ɪnˈkluːd/',
    'verb',
    'A2',
    'core',
    'Each vocabulary card includes pronunciation, level, and an example sentence.',
    'Mỗi thẻ từ vựng đều bao gồm phiên âm, cấp độ và một câu ví dụ.',
    'NGSL Core'
  ],
  [
    'instead',
    'thay vào đó',
    '/ɪnˈsted/',
    'adv',
    'A2',
    'core',
    'If the connection drops, the app uses offline translation instead.',
    'Nếu kết nối bị ngắt, ứng dụng sẽ dùng chế độ dịch ngoại tuyến thay vào đó.',
    'NGSL Core'
  ],
  [
    'involve',
    'liên quan đến / bao hàm',
    '/ɪnˈvɒlv/',
    'verb',
    'B1',
    'core',
    'The new role involves coordinating meetings across three time zones.',
    'Vai trò mới bao hàm việc điều phối các cuộc họp qua ba múi giờ khác nhau.',
    'NGSL Core'
  ],
  [
    'issue',
    'vấn đề / sự cố',
    '/ˈɪʃuː/',
    'noun',
    'B1',
    'core',
    'Let us check whether the audio issue comes from Bluetooth or the app.',
    'Hãy kiểm tra xem sự cố âm thanh bắt nguồn từ Bluetooth hay từ ứng dụng.',
    'NGSL Core'
  ],
  [
    'maintain',
    'duy trì',
    '/meɪnˈteɪn/',
    'verb',
    'B2',
    'core',
    'It is important to maintain eye contact during a live conversation.',
    'Việc duy trì giao tiếp bằng mắt trong cuộc trò chuyện trực tiếp rất quan trọng.',
    'NGSL Core'
  ],
  [
    'manage',
    'quản lý / xoay xở được',
    '/ˈmænɪdʒ/',
    'verb',
    'B1',
    'core',
    'She managed to explain the whole system clearly in five minutes.',
    'Cô ấy đã xoay xở giải thích toàn bộ hệ thống thật rõ ràng trong năm phút.',
    'NGSL Core'
  ],
  [
    'meanwhile',
    'trong khi đó',
    '/ˈmiːnwaɪl/',
    'adv',
    'B1',
    'core',
    'I will prepare the notes; meanwhile, you can test the headset.',
    'Tôi sẽ chuẩn bị ghi chú; trong khi đó, bạn có thể thử tai nghe.',
    'NGSL Core'
  ],
  [
    'necessary',
    'cần thiết',
    '/ˈnesəsəri/',
    'adj',
    'A2',
    'core',
    'An API key is not necessary to use EarFlow every day.',
    'Không cần thiết phải có khóa API để sử dụng EarFlow hằng ngày.',
    'NGSL Core'
  ],
  [
    'notice',
    'nhận thấy / để ý',
    '/ˈnəʊtɪs/',
    'verb',
    'A2',
    'core',
    'Did you notice how naturally that phrase translated into Vietnamese?',
    'Bạn có nhận thấy cụm từ đó dịch sang tiếng Việt tự nhiên đến mức nào không?',
    'NGSL Core'
  ],
  [
    'obvious',
    'rõ ràng / hiển nhiên',
    '/ˈɒbviəs/',
    'adj',
    'B1',
    'core',
    'The difference in audio clarity was obvious right away.',
    'Sự khác biệt về độ trong trẻo của âm thanh thể hiện rõ ràng ngay lập tức.',
    'NGSL Core'
  ],
  [
    'opportunity',
    'cơ hội',
    '/ˌɒpəˈtjuːnəti/',
    'noun',
    'B1',
    'core',
    'Attending international conferences is a great opportunity to practice listening.',
    'Tham dự các hội thảo quốc tế là một cơ hội tuyệt vời để luyện kỹ năng nghe.',
    'NGSL Core'
  ],
  [
    'option',
    'lựa chọn',
    '/ˈɒpʃn/',
    'noun',
    'A2',
    'core',
    'You always have the option to switch back to offline mode.',
    'Bạn luôn có lựa chọn chuyển quay lại chế độ ngoại tuyến.',
    'NGSL Core'
  ],
  [
    'patient',
    'kiên nhẫn',
    '/ˈpeɪʃnt/',
    'adj',
    'B1',
    'core',
    'Please be patient while the speech model loads for the first time.',
    'Vui lòng kiên nhẫn trong lúc mô hình giọng nói được nạp lần đầu tiên.',
    'Wiktionary / FreeDict'
  ],
  [
    'perspective',
    'góc nhìn / quan điểm',
    '/pəˈspektɪv/',
    'noun',
    'B2',
    'core',
    'Hearing a local speaker gave us a fresh perspective on the topic.',
    'Lắng nghe người bản địa chia sẻ mang lại cho chúng tôi một góc nhìn mới về chủ đề này.',
    'Wiktionary / FreeDict'
  ],
  [
    'practical',
    'thực tế / thiết thực',
    '/ˈpræktɪkl/',
    'adj',
    'B1',
    'core',
    'We focused on practical phrases that people actually use in daily life.',
    'Chúng tôi tập trung vào những cụm từ thiết thực mà mọi người thật sự dùng hằng ngày.',
    'Wiktionary / FreeDict'
  ],
  [
    'prepare',
    'chuẩn bị',
    '/prɪˈpeə/',
    'verb',
    'A2',
    'core',
    'Take five minutes to prepare your questions before the interview.',
    'Hãy dành năm phút để chuẩn bị các câu hỏi của bạn trước buổi phỏng vấn.',
    'Wiktionary / FreeDict'
  ],
  [
    'prevent',
    'ngăn chặn / phòng tránh',
    '/prɪˈvent/',
    'verb',
    'B1',
    'core',
    'Keeping user vocabulary in a separate table prevents accidental data loss.',
    'Lưu từ vựng người dùng ở một bảng riêng giúp ngăn chặn việc mất dữ liệu ngoài ý muốn.',
    'Wiktionary / FreeDict'
  ],
  [
    'recommend',
    'đề xuất / khuyên dùng',
    '/ˌrekəˈmend/',
    'verb',
    'B1',
    'core',
    'Which headphones would you recommend for clear voice calls?',
    'Bạn sẽ khuyên dùng loại tai nghe nào để gọi thoại rõ tiếng?',
    'Wiktionary / FreeDict'
  ],
  [
    'reliable',
    'đáng tin cậy',
    '/rɪˈlaɪəbl/',
    'adj',
    'B1',
    'core',
    'Travelers need a reliable offline translator when mobile signal is weak.',
    'Du khách cần một công cụ dịch ngoại tuyến đáng tin cậy khi sóng di động yếu.',
    'Wiktionary / FreeDict'
  ],
  [
    'schedule',
    'lịch trình',
    '/ˈʃedjuːl/',
    'noun',
    'A2',
    'core',
    'Everything is right on schedule for tomorrow’s presentation.',
    'Mọi thứ đều đang đi đúng lịch trình cho bài thuyết trình ngày mai.',
    'Wiktionary / FreeDict'
  ],
  [
    'solution',
    'giải pháp',
    '/səˈluːʃn/',
    'noun',
    'A2',
    'core',
    'Together we found a simple solution that works on both Android and iOS.',
    'Cùng nhau chúng tôi đã tìm ra một giải pháp đơn giản chạy tốt trên cả Android và iOS.',
    'Wiktionary / FreeDict'
  ],
  [
    'understand',
    'hiểu',
    '/ˌʌndəˈstænd/',
    'verb',
    'A1',
    'core',
    'Now I understand why that expression sounded so natural.',
    'Giờ tôi đã hiểu tại sao cách diễn đạt đó nghe lại tự nhiên đến vậy.',
    'Wiktionary / FreeDict'
  ],

  // =========================================================================
  // 3. ACADEMIC (50 entries) — Lectures, Research, Analysis & STEM
  // =========================================================================
  [
    'abstract',
    'bản tóm tắt nghiên cứu',
    '/ˈæbstrækt/',
    'noun',
    'B2',
    'academic',
    'Read the abstract first to see whether the paper matches your topic.',
    'Hãy đọc bản tóm tắt trước để xem bài báo có khớp với chủ đề của bạn không.',
    'NAWL Academic'
  ],
  [
    'accuracy',
    'độ chính xác',
    '/ˈækjərəsi/',
    'noun',
    'B2',
    'academic',
    'The researchers measured transcription accuracy across twelve accents.',
    'Các nhà nghiên cứu đã đo độ chính xác chuyển giọng nói sang văn bản trên mười hai chất giọng.',
    'NAWL Academic'
  ],
  [
    'algorithm',
    'thuật toán',
    '/ˈælɡərɪðəm/',
    'noun',
    'B2',
    'academic',
    'A lightweight voice activity algorithm detects natural pauses between sentences.',
    'Một thuật toán phát hiện giọng nói gọn nhẹ nhận biết các khoảng ngắt tự nhiên giữa các câu.',
    'NAWL Academic'
  ],
  [
    'allocate',
    'phân bổ',
    '/ˈæləkeɪt/',
    'verb',
    'C1',
    'academic',
    'The grant will allocate funding equally between lab equipment and fieldwork.',
    'Khoản tài trợ sẽ phân bổ kinh phí đồng đều giữa thiết bị phòng thí nghiệm và khảo sát thực địa.',
    'NAWL Academic'
  ],
  [
    'ambiguous',
    'mơ hồ / đa nghĩa',
    '/æmˈbɪɡjuəs/',
    'adj',
    'C1',
    'academic',
    'Short sentences without context can be ambiguous for machine translation.',
    'Các câu ngắn thiếu ngữ cảnh có thể trở nên mơ hồ đối với hệ thống dịch máy.',
    'NAWL Academic'
  ],
  [
    'analyze',
    'phân tích',
    '/ˈænəlaɪz/',
    'verb',
    'B1',
    'academic',
    'Students were asked to analyze the survey data using statistical software.',
    'Sinh viên được yêu cầu phân tích dữ liệu khảo sát bằng phần mềm thống kê.',
    'NAWL Academic'
  ],
  [
    'appendix',
    'phụ lục',
    '/əˈpendɪks/',
    'noun',
    'B2',
    'academic',
    'Full interview transcripts are available in the appendix at the end of the thesis.',
    'Toàn bộ bản ghi phỏng vấn được đặt trong phần phụ lục ở cuối luận văn.',
    'NAWL Academic'
  ],
  [
    'assumption',
    'giả định',
    '/əˈsʌmpʃn/',
    'noun',
    'B2',
    'academic',
    'We should test every underlying assumption before publishing our model.',
    'Chúng ta nên kiểm chứng mọi giả định nền tảng trước khi công bố mô hình.',
    'NAWL Academic'
  ],
  [
    'attribute',
    'quy cho / gán nguyên nhân cho',
    '/əˈtrɪbjuːt/',
    'verb',
    'B2',
    'academic',
    'The authors attribute the improvement to cleaner training data.',
    'Các tác giả quy sự cải thiện này cho nguồn dữ liệu huấn luyện sạch hơn.',
    'NAWL Academic'
  ],
  [
    'bias',
    'thiên kiến / độ lệch',
    '/ˈbaɪəs/',
    'noun',
    'B2',
    'academic',
    'Careful sampling helps reduce selection bias in linguistic studies.',
    'Lấy mẫu cẩn thận giúp giảm thiểu thiên kiến chọn mẫu trong các nghiên cứu ngôn ngữ học.',
    'NAWL Academic'
  ],
  [
    'citation',
    'trích dẫn tài liệu',
    '/saɪˈteɪʃn/',
    'noun',
    'B2',
    'academic',
    'Always include a proper citation when referencing open word lists.',
    'Luôn đưa vào trích dẫn phù hợp khi tham chiếu các danh sách từ vựng mở.',
    'NAWL Academic'
  ],
  [
    'coherent',
    'mạch lạc / nhất quán',
    '/kəʊˈhɪərənt/',
    'adj',
    'C1',
    'academic',
    'Her presentation offered a coherent argument supported by recent experiments.',
    'Bài thuyết trình của cô ấy đưa ra một lập luận mạch lạc được củng cố bởi các thí nghiệm gần đây.',
    'NAWL Academic'
  ],
  [
    'compile',
    'biên soạn / tổng hợp',
    '/kəmˈpaɪl/',
    'verb',
    'B2',
    'academic',
    'Linguists compile large text corpora to calculate word frequency.',
    'Các nhà ngôn ngữ học biên soạn những kho ngữ liệu lớn để tính tần suất xuất hiện của từ.',
    'NAWL Academic'
  ],
  [
    'correlation',
    'mối tương quan',
    '/ˌkɒrəˈleɪʃn/',
    'noun',
    'C1',
    'academic',
    'There is a strong correlation between daily listening exposure and comprehension speed.',
    'Có một mối tương quan chặt chẽ giữa thời lượng tiếp xúc nghe hằng ngày và tốc độ hiểu.',
    'NAWL Academic'
  ],
  [
    'criteria',
    'các tiêu chí',
    '/kraɪˈtɪəriə/',
    'noun',
    'B2',
    'academic',
    'Each vocabulary entry must pass strict quality criteria before release.',
    'Mỗi mục từ vựng phải vượt qua các tiêu chí chất lượng nghiêm ngặt trước khi phát hành.',
    'NAWL Academic'
  ],
  [
    'curriculum',
    'chương trình giảng dạy',
    '/kəˈrɪkjələm/',
    'noun',
    'B2',
    'academic',
    'Many universities integrate the New Academic Word List into their English curriculum.',
    'Nhiều trường đại học tích hợp danh sách từ học thuật NAWL vào chương trình giảng dạy tiếng Anh.',
    'NAWL Academic'
  ],
  [
    'deduce',
    'suy luận / suy ra',
    '/dɪˈdjuːs/',
    'verb',
    'C1',
    'academic',
    'Learners can often deduce the meaning of a new word from surrounding clues.',
    'Người học thường có thể suy ra nghĩa của một từ mới từ các manh mối xung quanh.',
    'NAWL Academic'
  ],
  [
    'derive',
    'bắt nguồn từ / rút ra từ',
    '/dɪˈraɪv/',
    'verb',
    'C1',
    'academic',
    'Many scientific English terms derive from Latin and Greek roots.',
    'Nhiều thuật ngữ khoa học tiếng Anh bắt nguồn từ gốc tiếng Latin và Hy Lạp.',
    'NAWL Academic'
  ],
  [
    'empirical',
    'mang tính thực nghiệm',
    '/ɪmˈpɪrɪkl/',
    'adj',
    'C1',
    'academic',
    'Our recommendations are backed by empirical measurements rather than guesswork.',
    'Các khuyến nghị của chúng tôi được hậu thuẫn bởi các phép đo thực nghiệm thay vì phỏng đoán.',
    'NAWL Academic'
  ],
  [
    'evaluate',
    'đánh giá',
    '/ɪˈvæljueɪt/',
    'verb',
    'B2',
    'academic',
    'We evaluate translation models on naturalness, accuracy, and speed.',
    'Chúng tôi đánh giá các mô hình dịch dựa trên độ tự nhiên, độ chính xác và tốc độ.',
    'NAWL Academic'
  ],
  [
    'evidence',
    'bằng chứng',
    '/ˈevɪdəns/',
    'noun',
    'B1',
    'academic',
    'There is clear evidence that spaced repetition improves long-term memory.',
    'Có bằng chứng rõ ràng cho thấy lặp lại ngắt quãng giúp cải thiện trí nhớ dài hạn.',
    'NAWL Academic'
  ],
  [
    'explicit',
    'rõ ràng / tường minh',
    '/ɪkˈsplɪsɪt/',
    'adj',
    'C1',
    'academic',
    'The documentation provides explicit instructions for database migration.',
    'Tài liệu kỹ thuật cung cấp hướng dẫn tường minh cho việc chuyển đổi cơ sở dữ liệu.',
    'NAWL Academic'
  ],
  [
    'framework',
    'khung lý thuyết / bộ khung',
    '/ˈfreɪmwɜːk/',
    'noun',
    'B2',
    'academic',
    'The CEFR framework groups language proficiency from A1 to C2.',
    'Khung tham chiếu CEFR phân loại trình độ ngôn ngữ từ A1 đến C2.',
    'NAWL Academic'
  ],
  [
    'hypothesis',
    'giả thuyết',
    '/haɪˈpɒθəsɪs/',
    'noun',
    'B2',
    'academic',
    'The experiment confirmed our initial hypothesis about sentence chunking.',
    'Thí nghiệm đã xác nhận giả thuyết ban đầu của chúng tôi về việc chia đoạn câu.',
    'NAWL Academic'
  ],
  [
    'implication',
    'hệ quả / hàm ý',
    '/ˌɪmplɪˈkeɪʃn/',
    'noun',
    'B2',
    'academic',
    'Let us examine the practical implications of this finding for classroom teaching.',
    'Hãy xem xét những hàm ý thực tiễn của phát hiện này đối với việc giảng dạy trên lớp.',
    'NAWL Academic'
  ],
  [
    'inference',
    'sự suy diễn / suy luận',
    '/ˈɪnfərəns/',
    'noun',
    'C1',
    'academic',
    'On-device inference allows speech models to run without sending audio to the cloud.',
    'Suy luận trực tiếp trên thiết bị cho phép mô hình giọng nói chạy mà không gửi âm thanh lên đám mây.',
    'NAWL Academic'
  ],
  [
    'interpret',
    'diễn giải / phiên dịch',
    '/ɪnˈtɜːprɪt/',
    'verb',
    'B2',
    'academic',
    'Graphs make it easier to interpret complex trends in the dataset.',
    'Biểu đồ giúp việc diễn giải các xu hướng phức tạp trong tập dữ liệu trở nên dễ hơn.',
    'NAWL Academic'
  ],
  [
    'latency',
    'độ trễ',
    '/ˈleɪtənsi/',
    'noun',
    'B2',
    'academic',
    'Our target end-to-end latency for live speech translation is under two seconds.',
    'Mục tiêu độ trễ đầu cuối của chúng tôi cho dịch giọng nói trực tiếp là dưới hai giây.',
    'Wiktionary / FreeDict'
  ],
  [
    'literature',
    'tài liệu nghiên cứu / văn học',
    '/ˈlɪtrətʃə/',
    'noun',
    'B2',
    'academic',
    'She began her study with a thorough review of the linguistics literature.',
    'Cô ấy bắt đầu nghiên cứu của mình bằng việc tổng quan kỹ tài liệu ngôn ngữ học.',
    'NAWL Academic'
  ],
  [
    'methodology',
    'phương pháp luận',
    '/ˌmeθəˈdɒlədʒi/',
    'noun',
    'C1',
    'academic',
    'The methodology section explains how the audio samples were collected and annotated.',
    'Phần phương pháp luận giải thích cách thu thập và gắn nhãn các mẫu âm thanh.',
    'NAWL Academic'
  ],
  [
    'nuance',
    'sắc thái tinh tế',
    '/ˈnjuːɑːns/',
    'noun',
    'C1',
    'academic',
    'Good literary translation captures the emotional nuance of the original text.',
    'Bản dịch văn học tốt truyền tải được sắc thái cảm xúc tinh tế của nguyên tác.',
    'Wiktionary / FreeDict'
  ],
  [
    'objective',
    'khách quan',
    '/əbˈdʒektɪv/',
    'adj',
    'B2',
    'academic',
    'Reviewers must provide an objective evaluation based on reproducible results.',
    'Người phản biện phải đưa ra đánh giá khách quan dựa trên các kết quả có thể lặp lại.',
    'NAWL Academic'
  ],
  [
    'paradigm',
    'mô thức / hệ hình',
    '/ˈpærədaɪm/',
    'noun',
    'C1',
    'academic',
    'Neural networks introduced a new paradigm in natural language processing.',
    'Mạng nơ-ron đã mở ra một mô thức mới trong xử lý ngôn ngữ tự nhiên.',
    'NAWL Academic'
  ],
  [
    'parameter',
    'tham số',
    '/pəˈræmɪtə/',
    'noun',
    'B2',
    'academic',
    'Adjusting the silence threshold parameter reduced premature sentence breaks.',
    'Điều chỉnh tham số ngưỡng im lặng đã giảm tình trạng ngắt câu quá sớm.',
    'NAWL Academic'
  ],
  [
    'peer review',
    'phản biện ngang hàng',
    '/pɪə rɪˈvjuː/',
    'phrase',
    'C1',
    'academic',
    'The article underwent double-blind peer review before publication.',
    'Bài báo đã trải qua quá trình phản biện ngang hàng mù đôi trước khi xuất bản.',
    'Wiktionary / FreeDict'
  ],
  [
    'phenomenon',
    'hiện tượng',
    '/fəˈnɒmɪnən/',
    'noun',
    'B2',
    'academic',
    'Code-switching is a common phenomenon among bilingual speakers.',
    'Chuyển mã ngôn ngữ là một hiện tượng phổ biến ở những người nói song ngữ.',
    'NAWL Academic'
  ],
  [
    'plausible',
    'có vẻ hợp lý / khả dĩ',
    '/ˈplɔːzəbl/',
    'adj',
    'C1',
    'academic',
    'That is a plausible explanation for the sudden drop in signal quality.',
    'Đó là một lời giải thích hợp lý cho việc chất lượng tín hiệu sụt giảm đột ngột.',
    'Wiktionary / FreeDict'
  ],
  [
    'premise',
    'tiền đề',
    '/ˈpremɪs/',
    'noun',
    'C1',
    'academic',
    'The entire essay builds on the premise that open knowledge benefits everyone.',
    'Toàn bộ bài luận dựa trên tiền đề rằng tri thức mở mang lại lợi ích cho tất cả mọi người.',
    'NAWL Academic'
  ],
  [
    'qualitative',
    'định tính',
    '/ˈkwɒlɪtətɪv/',
    'adj',
    'C1',
    'academic',
    'Qualitative interviews revealed why users felt anxious during international calls.',
    'Các cuộc phỏng vấn định tính cho thấy lý do người dùng thấy lo lắng khi gọi điện quốc tế.',
    'NAWL Academic'
  ],
  [
    'quantitative',
    'định lượng',
    '/ˈkwɒntɪtətɪv/',
    'adj',
    'C1',
    'academic',
    'Quantitative analysis confirmed a thirty percent reduction in lookup time.',
    'Phân tích định lượng xác nhận thời gian tra cứu đã giảm ba mươi phần trăm.',
    'NAWL Academic'
  ],
  [
    'replicate',
    'lặp lại thí nghiệm / tái tạo',
    '/ˈreplɪkeɪt/',
    'verb',
    'C1',
    'academic',
    'Independent labs were able to replicate the benchmark results easily.',
    'Các phòng thí nghiệm độc lập đã dễ dàng lặp lại được kết quả đo chuẩn.',
    'NAWL Academic'
  ],
  [
    'sample size',
    'cỡ mẫu',
    '/ˈsɑːmpl saɪz/',
    'phrase',
    'B2',
    'academic',
    'A larger sample size gives us more confidence in the survey findings.',
    'Cỡ mẫu lớn hơn giúp chúng ta tin tưởng hơn vào các kết quả khảo sát.',
    'Wiktionary / FreeDict'
  ],
  [
    'significant',
    'đáng kể / có ý nghĩa thống kê',
    '/sɪɡˈnɪfɪkənt/',
    'adj',
    'B2',
    'academic',
    'There was a significant gain in listening comprehension after four weeks.',
    'Có sự tiến bộ đáng kể về khả năng nghe hiểu sau bốn tuần.',
    'NAWL Academic'
  ],
  [
    'simulate',
    'mô phỏng',
    '/ˈsɪmjuleɪt/',
    'verb',
    'B2',
    'academic',
    'We can simulate poor network conditions to verify automatic offline fallback.',
    'Chúng ta có thể mô phỏng điều kiện mạng kém để kiểm tra cơ chế tự chuyển ngoại tuyến.',
    'NAWL Academic'
  ],
  [
    'spectrum',
    'phổ rộng / dải quang phổ',
    '/ˈspektrəm/',
    'noun',
    'C1',
    'academic',
    'The course covers a broad spectrum of topics from phonetics to syntax.',
    'Khóa học bao quát một phổ rộng các chủ đề từ ngữ âm học đến cú pháp học.',
    'Wiktionary / FreeDict'
  ],
  [
    'synthesize',
    'tổng hợp',
    '/ˈsɪnθəsaɪz/',
    'verb',
    'C1',
    'academic',
    'Modern neural engines synthesize natural-sounding Vietnamese speech offline.',
    'Các bộ máy nơ-ron hiện đại tổng hợp giọng nói tiếng Việt nghe tự nhiên ngay khi ngoại tuyến.',
    'NAWL Academic'
  ],
  [
    'taxonomy',
    'hệ thống phân loại',
    '/tækˈsɒnəmi/',
    'noun',
    'C1',
    'academic',
    'We designed a clear five-category taxonomy for the built-in vocabulary pack.',
    'Chúng tôi thiết kế một hệ thống phân loại năm nhóm rõ ràng cho gói từ vựng tích hợp.',
    'Wiktionary / FreeDict'
  ],
  [
    'thesis',
    'luận văn / luận điểm chính',
    '/ˈθiːsɪs/',
    'noun',
    'B2',
    'academic',
    'He defended his master’s thesis on bilingual speech translation yesterday.',
    'Anh ấy đã bảo vệ luận văn thạc sĩ về dịch giọng nói song ngữ vào hôm qua.',
    'NAWL Academic'
  ],
  [
    'threshold',
    'ngưỡng giới hạn',
    '/ˈθreʃhəʊld/',
    'noun',
    'C1',
    'academic',
    'When confidence drops below the threshold, the system asks for clarification.',
    'Khi độ tin cậy giảm xuống dưới ngưỡng giới hạn, hệ thống sẽ đề nghị làm rõ.',
    'Wiktionary / FreeDict'
  ],
  [
    'variable',
    'biến số',
    '/ˈveəriəbl/',
    'noun',
    'B2',
    'academic',
    'Room acoustics is an important variable in every microphone test.',
    'Âm học phòng là một biến số quan trọng trong mọi bài kiểm tra micro.',
    'Wiktionary / FreeDict'
  ],

  // =========================================================================
  // 4. IDIOM (50 entries) — Spoken Idioms, Phrasal Verbs & Natural Expressions
  // =========================================================================
  [
    'on the same page',
    'hiểu cùng một vấn đề / đồng nhất quan điểm',
    '/ɒn ðə seɪm peɪdʒ/',
    'idiom',
    'B2',
    'idiom',
    'Let us make sure everyone is on the same page before we move forward.',
    'Hãy đảm bảo mọi người đều hiểu cùng một vấn đề trước khi chúng ta tiến lên.',
    'EarFlow Idioms'
  ],
  [
    'break the ice',
    'phá vỡ sự ngại ngùng ban đầu',
    '/breɪk ði aɪs/',
    'idiom',
    'B1',
    'idiom',
    'She told a quick travel story to break the ice at the start of the seminar.',
    'Cô ấy kể một câu chuyện du lịch ngắn để phá vỡ bầu không khí ngại ngùng đầu hội thảo.',
    'EarFlow Idioms'
  ],
  [
    'get the hang of',
    'dần quen tay / nắm được cách làm',
    '/ɡet ðə hæŋ ɒv/',
    'idiom',
    'B2',
    'idiom',
    'It took only a few minutes to get the hang of the live translation interface.',
    'Chỉ mất vài phút là đã quen tay với giao diện dịch trực tiếp.',
    'EarFlow Idioms'
  ],
  [
    'hit the ground running',
    'bắt tay vào việc ngay và rất hiệu quả',
    '/hɪt ðə ɡraʊnd ˈrʌnɪŋ/',
    'idiom',
    'C1',
    'idiom',
    'With clear notes from the last sprint, the new developer hit the ground running.',
    'Nhờ ghi chú rõ ràng từ đợt trước, lập trình viên mới đã bắt nhịp và làm việc hiệu quả ngay.',
    'EarFlow Idioms'
  ],
  [
    'call it a day',
    'nghỉ tay / kết thúc công việc trong ngày',
    '/kɔːl ɪt ə deɪ/',
    'idiom',
    'B1',
    'idiom',
    'We finished all the tests, so let us call it a day and get some rest.',
    'Chúng ta đã hoàn tất mọi bài kiểm thử rồi, hãy nghỉ tay hôm nay và nghỉ ngơi thôi.',
    'EarFlow Idioms'
  ],
  [
    'cut corners',
    'làm tắt / bớt xén quy trình',
    '/kʌt ˈkɔːnəz/',
    'idiom',
    'B2',
    'idiom',
    'Never cut corners on user privacy or data licensing.',
    'Đừng bao giờ làm tắt trong vấn đề quyền riêng tư người dùng hay bản quyền dữ liệu.',
    'EarFlow Idioms'
  ],
  [
    'back to square one',
    'quay lại vạch xuất phát',
    '/bæk tuː skweə wʌn/',
    'idiom',
    'B2',
    'idiom',
    'When the third-party service shut down, they were back to square one.',
    'Khi dịch vụ bên thứ ba ngừng hoạt động, họ buộc phải quay lại vạch xuất phát.',
    'EarFlow Idioms'
  ],
  [
    'in the long run',
    'về lâu dài',
    '/ɪn ðə lɒŋ rʌn/',
    'idiom',
    'B1',
    'idiom',
    'Building an offline-first architecture saves money and stress in the long run.',
    'Xây dựng kiến trúc ưu tiên ngoại tuyến giúp tiết kiệm chi phí và công sức về lâu dài.',
    'EarFlow Idioms'
  ],
  [
    'on the fence',
    'còn do dự / chưa quyết định nghiêng về bên nào',
    '/ɒn ðə fens/',
    'idiom',
    'B2',
    'idiom',
    'I am still on the fence about switching to wireless earbuds for meetings.',
    'Tôi vẫn còn do dự về việc chuyển sang tai nghe không dây cho các cuộc họp.',
    'EarFlow Idioms'
  ],
  [
    'keep someone posted',
    'cập nhật tình hình cho ai đó',
    '/kiːp ˈsʌmwʌn ˈpəʊstɪd/',
    'phrase',
    'B1',
    'idiom',
    'Thanks for looking into it—please keep me posted once you hear back.',
    'Cảm ơn bạn đã kiểm tra giúp—hãy cập nhật cho tôi ngay khi có phản hồi nhé.',
    'EarFlow Idioms'
  ],
  [
    'figure out',
    'tìm ra / hiểu ra cách giải quyết',
    '/ˈfɪɡər aʊt/',
    'phrase',
    'B1',
    'idiom',
    'Give me five minutes to figure out why the headset switched routes.',
    'Cho tôi năm phút để tìm hiểu xem vì sao tai nghe lại tự đổi đường âm thanh.',
    'EarFlow Idioms'
  ],
  [
    'bring up',
    'đề cập đến / nêu ra',
    '/brɪŋ ʌp/',
    'phrase',
    'B1',
    'idiom',
    'I am glad you brought up the offline battery test during the review.',
    'Tôi rất mừng vì bạn đã nêu ra bài kiểm tra pin ngoại tuyến trong buổi đánh giá.',
    'EarFlow Idioms'
  ],
  [
    'run out of',
    'cạn kiệt / hết sạch',
    '/rʌn aʊt ɒv/',
    'phrase',
    'A2',
    'idiom',
    'Even if your API key runs out of quota, EarFlow falls back to offline mode.',
    'Ngay cả khi khóa API của bạn hết hạn mức, EarFlow vẫn tự lùi về chế độ ngoại tuyến.',
    'EarFlow Idioms'
  ],
  [
    'look forward to',
    'mong đợi / trông chờ',
    '/lʊk ˈfɔːwəd tuː/',
    'phrase',
    'A2',
    'idiom',
    'I look forward to hearing your thoughts on the new vocabulary list.',
    'Tôi rất mong đợi được nghe nhận xét của bạn về bộ từ vựng mới.',
    'EarFlow Idioms'
  ],
  [
    'come up with',
    'nghĩ ra / nảy ra ý tưởng',
    '/kʌm ʌp wɪð/',
    'phrase',
    'B1',
    'idiom',
    'The team came up with a clever way to split base and user dictionaries.',
    'Nhóm đã nghĩ ra một cách rất hay để tách riêng từ điển nền và từ điển người dùng.',
    'EarFlow Idioms'
  ],
  [
    'take into account',
    'cân nhắc đến / tính đến',
    '/teɪk ˈɪntuː əˈkaʊnt/',
    'phrase',
    'B2',
    'idiom',
    'We must take regional accents into account when testing voice input.',
    'Chúng ta phải tính đến giọng vùng miền khi kiểm thử đầu vào giọng nói.',
    'EarFlow Idioms'
  ],
  [
    'make sense',
    'hợp lý / dễ hiểu',
    '/meɪk sens/',
    'phrase',
    'A2',
    'idiom',
    'Does this phrasing make sense to a Vietnamese listener?',
    'Cách diễn đạt này nghe có hợp lý với người nghe tiếng Việt không?',
    'EarFlow Idioms'
  ],
  [
    'out of the blue',
    'bất ngờ / đột ngột không báo trước',
    '/aʊt ɒv ðə bluː/',
    'idiom',
    'B2',
    'idiom',
    'An old colleague called me out of the blue to invite me to Hanoi.',
    'Một đồng nghiệp cũ bất ngờ gọi cho tôi để mời ra Hà Nội chơi.',
    'Wiktionary / FreeDict'
  ],
  [
    'piece of cake',
    'dễ như ăn bánh',
    '/piːs ɒv keɪk/',
    'idiom',
    'A2',
    'idiom',
    'Ordering coffee in English will be a piece of cake after a week of practice.',
    'Gọi cà phê bằng tiếng Anh sẽ dễ như ăn bánh sau một tuần luyện tập.',
    'Wiktionary / FreeDict'
  ],
  [
    'under the weather',
    'hơi mệt / không được khỏe',
    '/ˈʌndə ðə ˈweðə/',
    'idiom',
    'B1',
    'idiom',
    'He felt a bit under the weather after the long overnight flight.',
    'Anh ấy cảm thấy hơi mệt sau chuyến bay đêm kéo dài.',
    'Wiktionary / FreeDict'
  ],
  [
    'once in a blue moon',
    'hiếm khi / họa hoằn lắm',
    '/wʌns ɪn ə bluː muːn/',
    'idiom',
    'B2',
    'idiom',
    'We only run into that rare Bluetooth bug once in a blue moon.',
    'Chúng tôi hiếm khi mới gặp lỗi Bluetooth đặc biệt đó.',
    'Wiktionary / FreeDict'
  ],
  [
    'better late than never',
    'thà muộn còn hơn không',
    '/ˈbetə leɪt ðæn ˈnevə/',
    'idiom',
    'B1',
    'idiom',
    'I finally started practicing speaking every morning—better late than never!',
    'Cuối cùng tôi cũng bắt đầu luyện nói mỗi sáng—thà muộn còn hơn không!',
    'Wiktionary / FreeDict'
  ],
  [
    'bite the bullet',
    'cắn răng chấp nhận làm việc khó',
    '/baɪt ðə ˈbʊlɪt/',
    'idiom',
    'C1',
    'idiom',
    'We decided to bite the bullet and rewrite the legacy audio handler cleanly.',
    'Chúng tôi quyết định cắn răng viết lại gọn gàng toàn bộ bộ xử lý âm thanh cũ.',
    'Wiktionary / FreeDict'
  ],
  [
    'silver lining',
    'điểm sáng / tia hy vọng trong tình huống xấu',
    '/ˈsɪlvə ˈlaɪnɪŋ/',
    'idiom',
    'C1',
    'idiom',
    'The flight delay had a silver lining: we finished preparing our slides at the gate.',
    'Việc chuyến bay bị hoãn cũng có điểm sáng: chúng tôi kịp hoàn thiện bài thuyết trình tại cổng chờ.',
    'Wiktionary / FreeDict'
  ],
  [
    'ballpark figure',
    'con số ước lượng đại khái',
    '/ˈbɔːlpɑːk ˈfɪɡə/',
    'idiom',
    'C1',
    'idiom',
    'Could you give me a ballpark figure for the total storage size?',
    'Bạn có thể cho tôi một con số ước lượng đại khái về tổng dung lượng lưu trữ không?',
    'EarFlow Idioms'
  ],
  [
    'think outside the box',
    'tư duy đột phá ngoài lối mòn',
    '/θɪŋk ˌaʊtˈsaɪd ðə bɒks/',
    'idiom',
    'B2',
    'idiom',
    'To solve offline search cleanly, we had to think outside the box.',
    'Để giải bài toán tìm kiếm ngoại tuyến thật gọn, chúng tôi phải tư duy ngoài lối mòn.',
    'EarFlow Idioms'
  ],
  [
    'learn the ropes',
    'làm quen với công việc và quy trình mới',
    '/lɜːn ðə rəʊps/',
    'idiom',
    'B2',
    'idiom',
    'It usually takes a couple of weeks to learn the ropes in a new team.',
    'Thường mất khoảng hai tuần để làm quen với quy trình trong một đội nhóm mới.',
    'EarFlow Idioms'
  ],
  [
    'get straight to the point',
    'đi thẳng vào vấn đề',
    '/ɡet streɪt tuː ðə pɔɪnt/',
    'phrase',
    'B1',
    'idiom',
    'Since we only have fifteen minutes, let us get straight to the point.',
    'Vì chúng ta chỉ có mười lăm phút, hãy đi thẳng vào vấn đề chính nhé.',
    'EarFlow Idioms'
  ],
  [
    'speak of the devil',
    'vừa nhắc đến đã thấy xuất hiện',
    '/spiːk ɒv ðə ˈdevl/',
    'idiom',
    'B2',
    'idiom',
    'Speak of the devil—here comes Minh with the demo headset right now!',
    'Vừa nhắc đến đã thấy ngay—Minh đang mang tai nghe thử nghiệm tới kìa!',
    'Wiktionary / FreeDict'
  ],
  [
    'rule of thumb',
    'quy tắc kinh nghiệm ước lượng nhanh',
    '/ruːl ɒv θʌm/',
    'idiom',
    'B2',
    'idiom',
    'As a rule of thumb, keep spoken sentences short for clearer translation.',
    'Theo kinh nghiệm thực tế, hãy nói câu ngắn gọn để bản dịch rõ ý hơn.',
    'EarFlow Idioms'
  ],
  [
    'in a nutshell',
    'nói tóm lại / ngắn gọn là',
    '/ɪn ə ˈnʌtʃel/',
    'idiom',
    'B2',
    'idiom',
    'In a nutshell, EarFlow works free offline and supports optional AI keys.',
    'Nói tóm lại, EarFlow chạy miễn phí ngoại tuyến và hỗ trợ gắn thêm khóa AI khi cần.',
    'EarFlow Idioms'
  ],
  [
    'by and large',
    'nhìn chung / xét về tổng thể',
    '/baɪ ænd lɑːdʒ/',
    'idiom',
    'C1',
    'idiom',
    'By and large, the new translation engine sounds much smoother than before.',
    'Nhìn chung, bộ máy dịch mới nghe mượt mà hơn nhiều so với trước đây.',
    'EarFlow Idioms'
  ],
  [
    'play it by ear',
    'tùy cơ ứng biến',
    '/pleɪ ɪt baɪ ɪə/',
    'idiom',
    'B2',
    'idiom',
    'We are not sure about the weather tomorrow, so let us play it by ear.',
    'Chúng ta chưa chắc thời tiết ngày mai thế nào, nên cứ tùy cơ ứng biến nhé.',
    'EarFlow Idioms'
  ],
  [
    'let me know',
    'hãy cho tôi biết',
    '/let miː nəʊ/',
    'phrase',
    'A1',
    'idiom',
    'Let me know when you are ready to start the recording.',
    'Hãy cho tôi biết khi bạn sẵn sàng bắt đầu ghi âm.',
    'EarFlow Idioms'
  ],
  [
    'no wonder',
    'thảo nào / chẳng trách',
    '/nəʊ ˈwʌndə/',
    'phrase',
    'B1',
    'idiom',
    'No wonder the audio was quiet—the phone microphone was muted.',
    'Thảo nào âm thanh nhỏ thế—micro của điện thoại đang bị tắt tiếng.',
    'EarFlow Idioms'
  ],
  [
    'fair enough',
    'cũng hợp lý / đồng ý thôi',
    '/feər ɪˈnʌf/',
    'phrase',
    'B1',
    'idiom',
    'You prefer using the free offline mode first? Fair enough!',
    'Bạn thích dùng chế độ ngoại tuyến miễn phí trước à? Cũng rất hợp lý thôi!',
    'EarFlow Idioms'
  ],
  [
    'hang in there',
    'cố lên nhé / ráng kiên trì nhé',
    '/hæŋ ɪn ðeə/',
    'idiom',
    'B1',
    'idiom',
    'Listening to fast English feels tough at first, but hang in there—it gets easier.',
    'Nghe tiếng Anh nhanh ban đầu hơi khó, nhưng cố lên nhé—dần dần sẽ dễ hơn nhiều.',
    'EarFlow Idioms'
  ],
  [
    'bear in mind',
    'lưu ý rằng / ghi nhớ rằng',
    '/beər ɪn maɪnd/',
    'phrase',
    'B2',
    'idiom',
    'Bear in mind that turning up speaker volume does not improve microphone capture.',
    'Hãy lưu ý rằng việc tăng âm lượng loa không làm cải thiện khả năng thu âm của micro.',
    'EarFlow Idioms'
  ],
  [
    'narrow down',
    'thu hẹp phạm vi lựa chọn',
    '/ˈnærəʊ daʊn/',
    'phrase',
    'B2',
    'idiom',
    'Use the category filter to narrow down your vocabulary search.',
    'Hãy dùng bộ lọc chủ đề để thu hẹp kết quả tìm kiếm từ vựng của bạn.',
    'EarFlow Idioms'
  ],
  [
    'sort out',
    'giải quyết / sắp xếp ổn thỏa',
    '/sɔːt aʊt/',
    'phrase',
    'B1',
    'idiom',
    'We sorted out the headset pairing problem before the conference began.',
    'Chúng tôi đã xử lý ổn thỏa vấn đề kết nối tai nghe trước khi hội nghị bắt đầu.',
    'EarFlow Idioms'
  ],
  [
    'turn out',
    'hóa ra / rốt cuộc lại',
    '/tɜːn aʊt/',
    'phrase',
    'B1',
    'idiom',
    'The outdoor voice test turned out much better than we expected.',
    'Bài kiểm tra giọng nói ngoài trời hóa ra tốt hơn nhiều so với kỳ vọng của chúng tôi.',
    'EarFlow Idioms'
  ],
  [
    'end up',
    'cuối cùng lại / kết cục là',
    '/end ʌp/',
    'phrase',
    'B1',
    'idiom',
    'Without a clear agenda, meetings often end up running over time.',
    'Nếu không có chương trình rõ ràng, các cuộc họp thường cuối cùng lại bị quá giờ.',
    'EarFlow Idioms'
  ],
  [
    'catch up',
    'bắt kịp / trò chuyện hỏi thăm nhau',
    '/kætʃ ʌp/',
    'phrase',
    'B1',
    'idiom',
    'Let us grab coffee after the session so we can catch up.',
    'Hãy đi uống cà phê sau buổi họp để chúng ta trò chuyện hỏi thăm nhau nhé.',
    'EarFlow Idioms'
  ],
  [
    'put off',
    'trì hoãn',
    '/pʊt ɒf/',
    'phrase',
    'B1',
    'idiom',
    'Do not put off practicing listening until the night before your trip.',
    'Đừng trì hoãn việc luyện nghe cho tới tận đêm trước chuyến đi.',
    'EarFlow Idioms'
  ],
  [
    'point out',
    'chỉ ra',
    '/pɔɪnt aʊt/',
    'phrase',
    'B1',
    'idiom',
    'Thank you for pointing out that subtle difference in meaning.',
    'Cảm ơn bạn đã chỉ ra sự khác biệt tinh tế về mặt ý nghĩa đó.',
    'EarFlow Idioms'
  ],
  [
    'go through',
    'xem kỹ / rà soát qua',
    '/ɡəʊ θruː/',
    'phrase',
    'B1',
    'idiom',
    'Let us go through the saved phrases together before ending the call.',
    'Hãy cùng rà soát qua các cụm từ đã lưu trước khi kết thúc cuộc gọi.',
    'EarFlow Idioms'
  ],
  [
    'set up',
    'thiết lập / cài đặt',
    '/set ʌp/',
    'phrase',
    'A2',
    'idiom',
    'It takes less than a minute to set up your optional AI key in Settings.',
    'Chỉ mất chưa đầy một phút để thiết lập khóa AI tùy chọn trong phần Cài đặt.',
    'EarFlow Idioms'
  ],
  [
    'pull off',
    'thực hiện thành công việc khó',
    '/pʊl ɒf/',
    'phrase',
    'B2',
    'idiom',
    'I cannot believe the small team pulled off the bilingual demo in one week.',
    'Tôi không thể tin nhóm nhỏ đó đã thực hiện thành công bản trình diễn song ngữ chỉ trong một tuần.',
    'EarFlow Idioms'
  ],
  [
    'take it easy',
    'cứ bình tĩnh / thư giãn đi',
    '/teɪk ɪt ˈiːzi/',
    'idiom',
    'A2',
    'idiom',
    'Take it easy—you do not need to catch every single word right away.',
    'Cứ thoải mái đi—bạn không cần phải bắt trọn từng chữ một ngay lập tức đâu.',
    'EarFlow Idioms'
  ],
  [
    'on second thought',
    'nghĩ kỹ lại thì',
    '/ɒn ˈsekənd θɔːt/',
    'phrase',
    'B2',
    'idiom',
    'On second thought, let us keep the default voice speed slightly slower.',
    'Nghĩ kỹ lại thì chúng ta cứ để tốc độ đọc mặc định chậm hơn một chút nhé.',
    'EarFlow Idioms'
  ],

  // =========================================================================
  // 5. TRAVEL (50 entries) — Airport, Transit, Hotel, Dining & Navigation
  // =========================================================================
  [
    'boarding pass',
    'thẻ lên máy bay',
    '/ˈbɔːdɪŋ pɑːs/',
    'noun',
    'A2',
    'travel',
    'Please have your passport and boarding pass ready at the gate.',
    'Vui lòng chuẩn bị sẵn hộ chiếu và thẻ lên máy bay tại cửa khởi hành.',
    'Wiktionary / FreeDict'
  ],
  [
    'departure gate',
    'cửa khởi hành',
    '/dɪˈpɑːtʃə ɡeɪt/',
    'phrase',
    'A2',
    'travel',
    'Our departure gate just changed from B12 to C4.',
    'Cửa khởi hành của chúng ta vừa đổi từ B12 sang C4.',
    'Wiktionary / FreeDict'
  ],
  [
    'baggage claim',
    'khu vực nhận hành lý',
    '/ˈbæɡɪdʒ kleɪm/',
    'phrase',
    'A2',
    'travel',
    'Follow the signs to baggage claim carousel number three.',
    'Hãy đi theo biển chỉ dẫn đến băng chuyền nhận hành lý số ba.',
    'Wiktionary / FreeDict'
  ],
  [
    'carry-on luggage',
    'hành lý xách tay',
    '/ˈkæri ɒn ˈlʌɡɪdʒ/',
    'phrase',
    'B1',
    'travel',
    'My carry-on luggage fits easily into the overhead compartment.',
    'Hành lý xách tay của tôi vừa vặn gọn gàng trong khoang chứa phía trên.',
    'Wiktionary / FreeDict'
  ],
  [
    'customs declaration',
    'tờ khai hải quan',
    '/ˈkʌstəmz ˌdekləˈreɪʃn/',
    'phrase',
    'B2',
    'travel',
    'All international passengers must complete a customs declaration form.',
    'Tất cả hành khách quốc tế đều phải điền tờ khai hải quan.',
    'Wiktionary / FreeDict'
  ],
  [
    'layover',
    'thời gian quá cảnh / dừng nối chuyến',
    '/ˈleɪəʊvə/',
    'noun',
    'B1',
    'travel',
    'We have a three-hour layover in Singapore before our flight to London.',
    'Chúng tôi có ba tiếng quá cảnh ở Singapore trước chuyến bay đi London.',
    'Wiktionary / FreeDict'
  ],
  [
    'itinerary',
    'lịch trình chuyến đi',
    '/aɪˈtɪnərəri/',
    'noun',
    'B2',
    'travel',
    'I saved a copy of our itinerary offline in case there is no Wi-Fi.',
    'Tôi đã lưu sẵn một bản lịch trình chuyến đi ngoại tuyến phòng khi không có Wi-Fi.',
    'Wiktionary / FreeDict'
  ],
  [
    'reservation',
    'đặt chỗ trước',
    '/ˌrezəˈveɪʃn/',
    'noun',
    'A2',
    'travel',
    'Good evening, I have a hotel reservation under the name Nguyen.',
    'Chào buổi tối, tôi có đặt phòng khách sạn dưới tên Nguyễn.',
    'NGSL Core'
  ],
  [
    'check in',
    'làm thủ tục nhận phòng / lên máy bay',
    '/tʃek ɪn/',
    'phrase',
    'A1',
    'travel',
    'You can check in online twenty-four hours before departure.',
    'Bạn có thể làm thủ tục trực tuyến hai mươi bốn tiếng trước giờ khởi hành.',
    'NGSL Core'
  ],
  [
    'check out',
    'làm thủ tục trả phòng',
    '/tʃek aʊt/',
    'phrase',
    'A1',
    'travel',
    'Could we request a late check out at one o’clock tomorrow?',
    'Chúng tôi có thể yêu cầu trả phòng muộn vào lúc một giờ ngày mai được không?',
    'NGSL Core'
  ],
  [
    'currency exchange',
    'quầy đổi ngoại tệ',
    '/ˈkʌrənsi ɪksˈtʃeɪndʒ/',
    'phrase',
    'B1',
    'travel',
    'There is a currency exchange counter right next to the arrivals hall.',
    'Có một quầy đổi ngoại tệ ngay cạnh sảnh đến.',
    'Wiktionary / FreeDict'
  ],
  [
    'round-trip ticket',
    'vé khứ hồi',
    '/ˌraʊnd ˈtrɪp ˈtɪkɪt/',
    'phrase',
    'A2',
    'travel',
    'Buying a round-trip ticket is usually cheaper than two single fares.',
    'Mua vé khứ hồi thường rẻ hơn so với mua hai lượt vé lẻ.',
    'Wiktionary / FreeDict'
  ],
  [
    'one-way ticket',
    'vé một chiều',
    '/ˌwʌn ˈweɪ ˈtɪkɪt/',
    'phrase',
    'A2',
    'travel',
    'I would like a one-way ticket to the central station, please.',
    'Cho tôi một vé một chiều đến ga trung tâm nhé.',
    'Wiktionary / FreeDict'
  ],
  [
    'platform',
    'sân ga / ke tàu',
    '/ˈplætfɔːm/',
    'noun',
    'A2',
    'travel',
    'The airport express train leaves from platform two every fifteen minutes.',
    'Tàu tốc hành ra sân bay rời sân ga số hai mỗi mười lăm phút.',
    'NGSL Core'
  ],
  [
    'shuttle bus',
    'xe buýt trung chuyển',
    '/ˈʃʌtl bʌs/',
    'phrase',
    'B1',
    'travel',
    'A free shuttle bus connects Terminal 1 and Terminal 2.',
    'Một tuyến xe buýt trung chuyển miễn phí nối giữa Nhà ga 1 và Nhà ga 2.',
    'Wiktionary / FreeDict'
  ],
  [
    'jet lag',
    'lệch múi giờ sau chuyến bay dài',
    '/ˈdʒet læɡ/',
    'noun',
    'B1',
    'travel',
    'Drinking plenty of water and getting sunlight helped me recover from jet lag.',
    'Uống đủ nước và đón ánh nắng giúp tôi hồi phục sau tình trạng lệch múi giờ.',
    'Wiktionary / FreeDict'
  ],
  [
    'destination',
    'điểm đến',
    '/ˌdestɪˈneɪʃn/',
    'noun',
    'A2',
    'travel',
    'Da Nang is a popular destination for both food and beaches.',
    'Đà Nẵng là một điểm đến nổi tiếng cả về ẩm thực lẫn bãi biển.',
    'NGSL Core'
  ],
  [
    'accommodation',
    'chỗ ở / nơi lưu trú',
    '/əˌkɒməˈdeɪʃn/',
    'noun',
    'B1',
    'travel',
    'We booked cozy accommodation within walking distance of the old quarter.',
    'Chúng tôi đã đặt chỗ ở ấm cúng trong khoảng cách đi bộ tới khu phố cổ.',
    'NGSL Core'
  ],
  [
    'reception desk',
    'quầy lễ tân',
    '/rɪˈsepʃn desk/',
    'phrase',
    'A2',
    'travel',
    'You can leave your suitcase at the reception desk until your room is ready.',
    'Bạn có thể gửi vali tại quầy lễ tân cho đến khi phòng sẵn sàng.',
    'Wiktionary / FreeDict'
  ],
  [
    'complimentary',
    'miễn phí kèm theo',
    '/ˌkɒmplɪˈmentri/',
    'adj',
    'B2',
    'travel',
    'Breakfast and Wi-Fi are complimentary for all hotel guests.',
    'Bữa sáng và Wi-Fi được phục vụ miễn phí kèm theo cho mọi khách lưu trú.',
    'Wiktionary / FreeDict'
  ],
  [
    'vacancy',
    'phòng trống',
    '/ˈveɪkənsi/',
    'noun',
    'B2',
    'travel',
    'Excuse me, do you have any vacancy for tonight?',
    'Xin lỗi, tối nay khách sạn mình còn phòng trống nào không?',
    'Wiktionary / FreeDict'
  ],
  [
    'allergic to',
    'bị dị ứng với',
    '/əˈlɜːdʒɪk tuː/',
    'phrase',
    'B1',
    'travel',
    'I am allergic to peanuts, so please check the ingredients carefully.',
    'Tôi bị dị ứng với đậu phộng, nên vui lòng kiểm tra kỹ thành phần giúp tôi.',
    'EarFlow Idioms'
  ],
  [
    'split the bill',
    'chia đều hóa đơn',
    '/splɪt ðə bɪl/',
    'phrase',
    'B1',
    'travel',
    'Could we split the bill between two cards, please?',
    'Chúng tôi có thể chia hóa đơn thanh toán qua hai thẻ được không?',
    'EarFlow Idioms'
  ],
  [
    'to go',
    'mang đi (đồ ăn / thức uống)',
    '/tuː ɡəʊ/',
    'phrase',
    'A2',
    'travel',
    'May I have one iced coffee with milk to go?',
    'Cho tôi một ly cà phê sữa đá mang đi nhé?',
    'EarFlow Idioms'
  ],
  [
    'dietary restriction',
    'chế độ ăn kiêng / hạn chế thực phẩm',
    '/ˈdaɪətəri rɪˈstrɪkʃn/',
    'phrase',
    'B2',
    'travel',
    'Please let the airline know if you have any dietary restriction.',
    'Vui lòng báo cho hãng hàng không biết nếu bạn có bất kỳ chế độ ăn kiêng nào.',
    'Wiktionary / FreeDict'
  ],
  [
    'tap water',
    'nước máy',
    '/ˈtæp wɔːtə/',
    'noun',
    'A2',
    'travel',
    'Is the tap water safe to drink here, or should we buy bottled water?',
    'Nước máy ở đây có uống trực tiếp được không, hay chúng tôi nên mua nước đóng chai?',
    'Wiktionary / FreeDict'
  ],
  [
    'landmark',
    'địa danh nổi tiếng / mốc chỉ đường',
    '/ˈlændmɑːk/',
    'noun',
    'B1',
    'travel',
    'Turn left right after the historic clock tower landmark.',
    'Hãy rẽ trái ngay sau địa danh tháp đồng hồ lịch sử.',
    'Wiktionary / FreeDict'
  ],
  [
    'intersection',
    'ngã tư / giao lộ',
    '/ˌɪntəˈsekʃn/',
    'noun',
    'B1',
    'travel',
    'Walk straight for two blocks until you reach the main intersection.',
    'Đi thẳng qua hai dãy nhà cho đến khi bạn tới giao lộ chính.',
    'Wiktionary / FreeDict'
  ],
  [
    'pedestrian',
    'người đi bộ',
    '/pəˈdestriən/',
    'noun',
    'B1',
    'travel',
    'The weekend pedestrian street is filled with live music and street food.',
    'Phố đi bộ cuối tuần tràn ngập âm nhạc trực tiếp và ẩm thực đường phố.',
    'Wiktionary / FreeDict'
  ],
  [
    'walking distance',
    'trong khoảng cách đi bộ được',
    '/ˈwɔːkɪŋ ˈdɪstəns/',
    'phrase',
    'B1',
    'travel',
    'The museum is within walking distance of our hotel.',
    'Bảo tàng nằm trong khoảng cách có thể đi bộ từ khách sạn của chúng tôi.',
    'EarFlow Idioms'
  ],
  [
    'rush hour',
    'giờ cao điểm',
    '/ˈrʌʃ aʊə/',
    'noun',
    'A2',
    'travel',
    'Leave early for the airport to avoid evening rush hour traffic.',
    'Hãy ra sân bay sớm để tránh kẹt xe vào giờ cao điểm buổi tối.',
    'Wiktionary / FreeDict'
  ],
  [
    'delayed',
    'bị hoãn / chậm trễ',
    '/dɪˈleɪd/',
    'adj',
    'A2',
    'travel',
    'Our flight was delayed by forty minutes due to heavy rain.',
    'Chuyến bay của chúng tôi bị hoãn bốn mươi phút do mưa lớn.',
    'NGSL Core'
  ],
  [
    'refund',
    'hoàn tiền',
    '/ˈriːfʌnd/',
    'noun',
    'B1',
    'travel',
    'Passengers are eligible for a full refund if the train is canceled.',
    'Hành khách đủ điều kiện được hoàn tiền toàn bộ nếu chuyến tàu bị hủy.',
    'NGSL Core'
  ],
  [
    'receipt',
    'biên lai / hóa đơn mua hàng',
    '/rɪˈsiːt/',
    'noun',
    'A2',
    'travel',
    'Could I have a printed receipt for my business trip?',
    'Tôi có thể xin hóa đơn giấy cho chuyến công tác của mình không?',
    'NGSL Core'
  ],
  [
    'souvenir',
    'quà lưu niệm',
    '/ˌsuːvəˈnɪə/',
    'noun',
    'A2',
    'travel',
    'She picked up hand-painted ceramic cups as souvenirs for her family.',
    'Cô ấy chọn mua vài chiếc cốc gốm vẽ tay làm quà lưu niệm cho gia đình.',
    'Wiktionary / FreeDict'
  ],
  [
    'embassy',
    'đại sứ quán',
    '/ˈembəsi/',
    'noun',
    'B1',
    'travel',
    'Contact your local embassy immediately if your passport is lost abroad.',
    'Hãy liên hệ ngay đại sứ quán nước bạn nếu bị mất hộ chiếu ở nước ngoài.',
    'Wiktionary / FreeDict'
  ],
  [
    'pharmacy',
    'hiệu thuốc',
    '/ˈfɑːməsi/',
    'noun',
    'A1',
    'travel',
    'Is there a twenty-four-hour pharmacy near this street?',
    'Gần con đường này có hiệu thuốc mở cửa hai mươi bốn giờ không?',
    'NGSL Core'
  ],
  [
    'emergency exit',
    'lối thoát hiểm khẩn cấp',
    '/ɪˈmɜːdʒənsi ˈeksɪt/',
    'phrase',
    'A2',
    'travel',
    'Please take a moment to locate the nearest emergency exit.',
    'Vui lòng dành chút thời gian xác định vị trí lối thoát hiểm gần nhất.',
    'Wiktionary / FreeDict'
  ],
  [
    'lost and found',
    'quầy đồ thất lạc',
    '/lɒst ænd faʊnd/',
    'phrase',
    'B1',
    'travel',
    'I checked the airport lost and found desk for my missing charger.',
    'Tôi đã kiểm tra quầy đồ thất lạc ở sân bay để tìm cục sạc bị quên.',
    'Wiktionary / FreeDict'
  ],
  [
    'passport',
    'hộ chiếu',
    '/ˈpɑːspɔːt/',
    'noun',
    'A1',
    'travel',
    'Make sure your passport is valid for at least six months before traveling.',
    'Hãy đảm bảo hộ chiếu của bạn còn hạn ít nhất sáu tháng trước khi đi nước ngoài.',
    'NGSL Core'
  ],
  [
    'visa',
    'thị thực nhập cảnh',
    '/ˈviːzə/',
    'noun',
    'A2',
    'travel',
    'Check whether you need an electronic visa before booking your flight.',
    'Hãy kiểm tra xem bạn có cần thị thực điện tử hay không trước khi đặt vé bay.',
    'NGSL Core'
  ],
  [
    'departure',
    'sự khởi hành',
    '/dɪˈpɑːtʃə/',
    'noun',
    'A2',
    'travel',
    'The departure board shows that boarding starts at seven fifteen.',
    'Bảng thông tin khởi hành hiển thị giờ lên máy bay bắt đầu lúc bảy giờ mười lăm.',
    'NGSL Core'
  ],
  [
    'arrival',
    'sự đến nơi',
    '/əˈraɪvl/',
    'noun',
    'A2',
    'travel',
    'Our driver will meet us outside the international arrival hall.',
    'Tài xế của chúng tôi sẽ đón bên ngoài sảnh đến quốc tế.',
    'NGSL Core'
  ],
  [
    'get lost',
    'bị lạc đường',
    '/ɡet lɒst/',
    'phrase',
    'A2',
    'travel',
    'Download an offline map so you do not get lost in small alleys.',
    'Hãy tải sẵn bản đồ ngoại tuyến để bạn không bị lạc đường trong những con hẻm nhỏ.',
    'EarFlow Idioms'
  ],
  [
    'drop off',
    'thả khách xuống / gửi đồ lại',
    '/drɒp ɒf/',
    'phrase',
    'B1',
    'travel',
    'Could you drop us off right in front of the hotel entrance?',
    'Bác tài có thể thả chúng tôi xuống ngay trước cổng khách sạn được không?',
    'EarFlow Idioms'
  ],
  [
    'pick up',
    'đón khách / lấy đồ',
    '/pɪk ʌp/',
    'phrase',
    'A2',
    'travel',
    'I need to pick up a local SIM card right after landing.',
    'Tôi cần lấy một chiếc thẻ SIM địa phương ngay sau khi hạ cánh.',
    'EarFlow Idioms'
  ],
  [
    'book in advance',
    'đặt chỗ trước',
    '/bʊk ɪn ədˈvɑːns/',
    'phrase',
    'B1',
    'travel',
    'It is wise to book train tickets in advance during holiday weekends.',
    'Đặt trước vé tàu vào những dịp lễ cuối tuần là một quyết định sáng suốt.',
    'EarFlow Idioms'
  ],
  [
    'off the beaten track',
    'ít khách du lịch / vùng còn yên tĩnh hoang sơ',
    '/ɒf ðə ˈbiːtn træk/',
    'idiom',
    'C1',
    'travel',
    'We love exploring small mountain villages off the beaten track.',
    'Chúng tôi thích khám phá những ngôi làng miền núi nhỏ ít khách du lịch.',
    'EarFlow Idioms'
  ],
  [
    'travel light',
    'đi du lịch gọn nhẹ',
    '/ˈtrævl laɪt/',
    'phrase',
    'B1',
    'travel',
    'If you travel light with just a backpack, changing trains is much easier.',
    'Nếu bạn đi du lịch gọn nhẹ chỉ với một chiếc ba lô, việc đổi tàu sẽ dễ hơn nhiều.',
    'EarFlow Idioms'
  ],
  [
    'travel insurance',
    'bảo hiểm du lịch',
    '/ˈtrævl ɪnˈʃʊərəns/',
    'noun',
    'B1',
    'travel',
    'Always carry a digital copy of your travel insurance policy.',
    'Luôn mang theo bản điện tử hợp đồng bảo hiểm du lịch của bạn.',
    'Wiktionary / FreeDict'
  ]
];

function buildEntries() {
  return RAW_ENTRIES.map((row, idx) => {
    const [en, vi, ipa, pos, cefr, category, exampleEn, exampleVi, source] = row;
    const license = SOURCE_LICENSE_MAP.get(source) || '';
    return {
      id: `ef-${String(idx + 1).padStart(4, '0')}`,
      en: en.trim(),
      vi: vi.trim(),
      ipa: ipa.trim(),
      pos: pos.trim(),
      cefr: cefr.trim(),
      category: category.trim(),
      exampleEn: exampleEn.trim(),
      exampleVi: exampleVi.trim(),
      source: source.trim(),
      license
    };
  });
}

function validatePack(pack) {
  const errors = [];

  if (!pack || !pack.meta || !Array.isArray(pack.entries)) {
    throw new Error('Invalid pack structure: missing meta or entries array.');
  }

  if (pack.entries.length < 220) {
    errors.push(`Total entries (${pack.entries.length}) is below minimum threshold of 220.`);
  }

  if (pack.meta.totalEntries !== pack.entries.length) {
    errors.push(`meta.totalEntries (${pack.meta.totalEntries}) does not match entries.length (${pack.entries.length}).`);
  }

  // Ensure no Cambridge references exist in meta.sources
  for (const src of pack.meta.sources) {
    if (/cambridge/i.test(`${src.id} ${src.name} ${src.license}`)) {
      errors.push(`Disallowed "Cambridge" reference found in meta.sources: ${JSON.stringify(src)}`);
    }
  }

  const seenEn = new Set();
  const seenId = new Set();
  const requiredFields = [
    'id',
    'en',
    'vi',
    'ipa',
    'pos',
    'cefr',
    'category',
    'exampleEn',
    'exampleVi',
    'source',
    'license'
  ];

  for (const entry of pack.entries) {
    for (const field of requiredFields) {
      if (typeof entry[field] !== 'string' || entry[field].trim().length === 0) {
        errors.push(`Entry ${entry.id || '<unknown>'} missing required field "${field}".`);
      }
    }

    if (seenId.has(entry.id)) {
      errors.push(`Duplicate id: "${entry.id}".`);
    }
    seenId.add(entry.id);

    const normalizedEn = entry.en.toLowerCase();
    if (seenEn.has(normalizedEn)) {
      errors.push(`Duplicate English term (case-insensitive): "${entry.en}" (${entry.id}).`);
    }
    seenEn.add(normalizedEn);

    if (/cambridge/i.test(entry.source) || /cambridge/i.test(entry.license)) {
      errors.push(`Disallowed "Cambridge" reference in entry ${entry.id} (${entry.en}).`);
    }

    if (!VALID_SOURCE_NAMES.has(entry.source)) {
      errors.push(`Unknown source "${entry.source}" in entry ${entry.id} (${entry.en}).`);
    }

    if (!VALID_POS.has(entry.pos)) {
      errors.push(`Invalid pos "${entry.pos}" in entry ${entry.id} (${entry.en}).`);
    }

    if (!VALID_CEFR.has(entry.cefr)) {
      errors.push(`Invalid cefr "${entry.cefr}" in entry ${entry.id} (${entry.en}).`);
    }

    if (!VALID_CATEGORIES.has(entry.category)) {
      errors.push(`Invalid category "${entry.category}" in entry ${entry.id} (${entry.en}).`);
    }

    if (!entry.ipa.startsWith('/') || !entry.ipa.endsWith('/')) {
      errors.push(`IPA must be wrapped in slashes in entry ${entry.id}: "${entry.ipa}".`);
    }

    if (/\uFFFD/.test(`${entry.vi} ${entry.exampleVi}`)) {
      errors.push(`Replacement character U+FFFD detected in entry ${entry.id}.`);
    }
  }

  // Verify core EarFlow phrases are present
  const requiredCoreTerms = [
    'clear direction',
    'milestone',
    'on the same page',
    'move forward',
    'make sure',
    'kick off',
    'trade-off',
    'stakeholder',
    'follow up',
    'wrap up',
    'takeaway',
    'bottleneck',
    'align on'
  ];
  for (const term of requiredCoreTerms) {
    if (!seenEn.has(term)) {
      errors.push(`Required EarFlow core term missing: "${term}".`);
    }
  }

  if (errors.length > 0) {
    throw new Error(`Vocabulary validation failed with ${errors.length} error(s):\n - ${errors.join('\n - ')}`);
  }
}

function writeJsonPack(pack) {
  fs.writeFileSync(JSON_OUT, JSON.stringify(pack, null, 2) + '\n', 'utf8');
}

function writeJsPack(pack) {
  const jsContent =
    '/* Auto-generated by tools/build-vocab.js — DO NOT EDIT MANUALLY */\n' +
    '/* EarFlow Open Vocabulary Pack (Contract A · CC BY-SA 4.0) */\n' +
    '(function (root) {\n' +
    "  'use strict';\n\n" +
    `  const VOCAB_PACK = ${JSON.stringify(pack, null, 2)};\n\n` +
    "  if (typeof window !== 'undefined') {\n" +
    '    window.EARFLOW_VOCAB_PACK = VOCAB_PACK;\n' +
    '  }\n' +
    "  if (typeof module !== 'undefined' && module.exports) {\n" +
    '    module.exports = VOCAB_PACK;\n' +
    '  }\n' +
    "  if (typeof root !== 'undefined' && typeof window === 'undefined') {\n" +
    '    root.EARFLOW_VOCAB_PACK = VOCAB_PACK;\n' +
    '  }\n' +
    "})(typeof globalThis !== 'undefined' ? globalThis : this);\n";

  fs.writeFileSync(JS_OUT, jsContent, 'utf8');
}

function writeSqlitePack(pack) {
  for (const suffix of ['', '-wal', '-shm']) {
    const file = SQLITE_OUT + suffix;
    if (fs.existsSync(file)) {
      fs.unlinkSync(file);
    }
  }

  const db = new DatabaseSync(SQLITE_OUT);
  try {
    db.exec('PRAGMA page_size = 4096;');
    db.exec('PRAGMA journal_mode = DELETE;');
    db.exec('PRAGMA user_version = 1;');

    db.exec(`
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
    `);

    const insertStmt = db.prepare(`
      INSERT INTO base_dictionary (
        id, en, vi, ipa, pos, cefr, category, example_en, example_vi, source, license
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    db.exec('BEGIN TRANSACTION;');
    try {
      for (const e of pack.entries) {
        insertStmt.run(
          e.id,
          e.en,
          e.vi,
          e.ipa,
          e.pos,
          e.cefr,
          e.category,
          e.exampleEn,
          e.exampleVi,
          e.source,
          e.license
        );
      }
      db.exec('COMMIT;');
    } catch (err) {
      db.exec('ROLLBACK;');
      throw err;
    }

    db.exec('ANALYZE;');
    db.exec('VACUUM;');
  } finally {
    db.close();
  }
}

function summarize(pack) {
  const byCategory = {};
  const bySource = {};
  const byCefr = {};
  const byPos = {};

  for (const e of pack.entries) {
    byCategory[e.category] = (byCategory[e.category] || 0) + 1;
    bySource[e.source] = (bySource[e.source] || 0) + 1;
    byCefr[e.cefr] = (byCefr[e.cefr] || 0) + 1;
    byPos[e.pos] = (byPos[e.pos] || 0) + 1;
  }

  return { byCategory, bySource, byCefr, byPos };
}

function main() {
  fs.mkdirSync(DATA_DIR, { recursive: true });

  const entries = buildEntries();
  const pack = {
    meta: {
      version: META_VERSION,
      updatedAt: META_UPDATED_AT,
      totalEntries: entries.length,
      sources: SOURCES
    },
    entries
  };

  validatePack(pack);
  writeJsonPack(pack);
  writeJsPack(pack);
  writeSqlitePack(pack);

  const stats = summarize(pack);
  const sizes = {
    'vocab-pack.json': fs.statSync(JSON_OUT).size,
    'vocab-pack.js': fs.statSync(JS_OUT).size,
    'earflow-vocab.sqlite': fs.statSync(SQLITE_OUT).size
  };

  console.log('EarFlow vocabulary build succeeded.');
  console.log(`Version: ${pack.meta.version} | Updated: ${pack.meta.updatedAt} | Total entries: ${pack.meta.totalEntries}`);
  console.log('By category:', stats.byCategory);
  console.log('By source:', stats.bySource);
  console.log('By CEFR:', stats.byCefr);
  console.log('By POS:', stats.byPos);
  console.log('Output file sizes (bytes):', sizes);
}

main();
