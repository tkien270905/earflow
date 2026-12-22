(function (globalScope) {
  'use strict';

  const FALLBACK_VOCAB_ENTRIES = [
    {
      id: 'core-clear-direction',
      en: 'clear direction',
      vi: 'định hướng rõ ràng',
      ipa: '/klɪər dəˈrek.ʃən/',
      pos: 'noun phrase',
      cefr: 'B1',
      category: 'Work',
      exampleEn: 'When you start a new project, the first thing you need is a clear direction.',
      exampleVi: 'Khi bắt đầu một dự án mới, điều đầu tiên bạn cần là một định hướng rõ ràng.',
      source: 'EarFlow Core',
      license: 'CC BY-SA 4.0'
    },
    {
      id: 'core-milestone',
      en: 'milestone',
      vi: 'cột mốc quan trọng',
      ipa: '/ˈmaɪl.stəʊn/',
      pos: 'noun',
      cefr: 'B2',
      category: 'Work',
      exampleEn: 'We should agree on the next milestone before we leave this meeting.',
      exampleVi: 'Chúng ta nên thống nhất về cột mốc tiếp theo trước khi rời cuộc họp.',
      source: 'EarFlow Core',
      license: 'CC BY-SA 4.0'
    },
    {
      id: 'core-on-the-same-page',
      en: 'on the same page',
      vi: 'hiểu cùng một vấn đề / thống nhất quan điểm',
      ipa: '/ɒn ðə seɪm peɪdʒ/',
      pos: 'idiom',
      cefr: 'B2',
      category: 'Idioms',
      exampleEn: 'Let us make sure everyone is on the same page before we move forward.',
      exampleVi: 'Hãy đảm bảo mọi người đều thống nhất cách hiểu trước khi tiếp tục.',
      source: 'EarFlow Core',
      license: 'CC BY-SA 4.0'
    },
    {
      id: 'core-move-forward',
      en: 'move forward',
      vi: 'tiến lên / tiếp tục triển khai',
      ipa: '/muːv ˈfɔː.wəd/',
      pos: 'phrasal verb',
      cefr: 'B1',
      category: 'Work',
      exampleEn: 'Let us move forward with the rollout next Monday.',
      exampleVi: 'Hãy tiếp tục triển khai kế hoạch vào thứ Hai tới.',
      source: 'EarFlow Core',
      license: 'CC BY-SA 4.0'
    },
    {
      id: 'core-kick-off',
      en: 'kick off',
      vi: 'khởi động / bắt đầu',
      ipa: '/kɪk ɒf/',
      pos: 'phrasal verb',
      cefr: 'B2',
      category: 'Idioms',
      exampleEn: 'Let us kick off with a small pilot first.',
      exampleVi: 'Hãy khởi động bằng một bản thử nghiệm nhỏ trước.',
      source: 'EarFlow Core',
      license: 'CC BY-SA 4.0'
    },
    {
      id: 'core-trade-off',
      en: 'trade-off',
      vi: 'sự đánh đổi',
      ipa: '/ˈtreɪd.ɒf/',
      pos: 'noun',
      cefr: 'C1',
      category: 'Work',
      exampleEn: 'There is always a trade-off between speed and quality.',
      exampleVi: 'Luôn có sự đánh đổi giữa tốc độ và chất lượng.',
      source: 'EarFlow Core',
      license: 'CC BY-SA 4.0'
    },
    {
      id: 'core-stakeholder',
      en: 'stakeholder',
      vi: 'bên liên quan',
      ipa: '/ˈsteɪkˌhəʊl.dər/',
      pos: 'noun',
      cefr: 'B2',
      category: 'Work',
      exampleEn: 'We need feedback from all key stakeholders before launch.',
      exampleVi: 'Chúng ta cần phản hồi từ tất cả các bên liên quan chính trước khi ra mắt.',
      source: 'EarFlow Core',
      license: 'CC BY-SA 4.0'
    },
    {
      id: 'core-wrap-up',
      en: 'wrap up',
      vi: 'kết thúc / chốt lại',
      ipa: '/ræp ʌp/',
      pos: 'phrasal verb',
      cefr: 'B2',
      category: 'Idioms',
      exampleEn: 'Before we wrap up this meeting, let us review the timeline.',
      exampleVi: 'Trước khi chốt lại cuộc họp này, hãy xem lại tiến độ.',
      source: 'EarFlow Core',
      license: 'CC BY-SA 4.0'
    },
    {
      id: 'core-follow-up',
      en: 'follow up',
      vi: 'theo sát / phản hồi tiếp',
      ipa: '/ˈfɒl.əʊ ʌp/',
      pos: 'phrasal verb',
      cefr: 'B1',
      category: 'Work',
      exampleEn: 'I will follow up on this issue after lunch.',
      exampleVi: 'Tôi sẽ theo sát vấn đề này sau bữa trưa.',
      source: 'EarFlow Core',
      license: 'CC BY-SA 4.0'
    },
    {
      id: 'core-action-item',
      en: 'action item',
      vi: 'đầu việc cần làm',
      ipa: '/ˈæk.ʃən ˈaɪ.təm/',
      pos: 'noun phrase',
      cefr: 'B2',
      category: 'Work',
      exampleEn: 'Please send the action items to the whole team.',
      exampleVi: 'Vui lòng gửi danh sách đầu việc cần làm cho cả nhóm.',
      source: 'EarFlow Core',
      license: 'CC BY-SA 4.0'
    },
    {
      id: 'core-break-down',
      en: 'break down',
      vi: 'phân tích chi tiết / chia nhỏ',
      ipa: '/breɪk daʊn/',
      pos: 'phrasal verb',
      cefr: 'B2',
      category: 'Academic',
      exampleEn: 'Today we will break down the methodology behind this experiment.',
      exampleVi: 'Hôm nay chúng ta sẽ phân tích chi tiết phương pháp luận của thí nghiệm này.',
      source: 'EarFlow Core',
      license: 'CC BY-SA 4.0'
    },
    {
      id: 'core-methodology',
      en: 'methodology',
      vi: 'phương pháp luận',
      ipa: '/ˌmeθ.əˈdɒl.ə.dʒi/',
      pos: 'noun',
      cefr: 'C1',
      category: 'Academic',
      exampleEn: 'The paper explains its research methodology clearly.',
      exampleVi: 'Bài báo trình bày rõ ràng phương pháp luận nghiên cứu.',
      source: 'EarFlow Core',
      license: 'CC BY-SA 4.0'
    },
    {
      id: 'core-empirical-evidence',
      en: 'empirical evidence',
      vi: 'bằng chứng thực nghiệm',
      ipa: '/ɪmˈpɪr.ɪ.kəl ˈev.ɪ.dəns/',
      pos: 'noun phrase',
      cefr: 'C1',
      category: 'Academic',
      exampleEn: 'Strong claims should be backed by empirical evidence.',
      exampleVi: 'Các nhận định mạnh cần có bằng chứng thực nghiệm hỗ trợ.',
      source: 'EarFlow Core',
      license: 'CC BY-SA 4.0'
    },
    {
      id: 'core-hypothesis',
      en: 'hypothesis',
      vi: 'giả thuyết',
      ipa: '/haɪˈpɒθ.ə.sɪs/',
      pos: 'noun',
      cefr: 'B2',
      category: 'Academic',
      exampleEn: 'If the initial hypothesis does not match the data, revise it.',
      exampleVi: 'Nếu giả thuyết ban đầu không khớp dữ liệu, hãy điều chỉnh nó.',
      source: 'EarFlow Core',
      license: 'CC BY-SA 4.0'
    },
    {
      id: 'core-paradigm-shift',
      en: 'paradigm shift',
      vi: 'bước ngoặt tư duy / sự thay đổi mô hình',
      ipa: '/ˈpær.ə.daɪm ʃɪft/',
      pos: 'noun phrase',
      cefr: 'C1',
      category: 'Academic',
      exampleEn: 'This discovery triggered a major paradigm shift.',
      exampleVi: 'Phát hiện này đã tạo ra một bước ngoặt tư duy lớn.',
      source: 'EarFlow Core',
      license: 'CC BY-SA 4.0'
    },
    {
      id: 'core-takeaway',
      en: 'takeaway',
      vi: 'điểm cốt lõi cần rút ra',
      ipa: '/ˈteɪk.ə.weɪ/',
      pos: 'noun',
      cefr: 'B2',
      category: 'Work',
      exampleEn: 'What is the main takeaway from today’s lecture?',
      exampleVi: 'Điểm cốt lõi cần rút ra từ bài giảng hôm nay là gì?',
      source: 'EarFlow Core',
      license: 'CC BY-SA 4.0'
    },
    {
      id: 'core-rule-of-thumb',
      en: 'rule of thumb',
      vi: 'nguyên tắc kinh nghiệm',
      ipa: '/ˌruːl əv ˈθʌm/',
      pos: 'idiom',
      cefr: 'C1',
      category: 'Idioms',
      exampleEn: 'As a rule of thumb, verify primary sources first.',
      exampleVi: 'Theo nguyên tắc kinh nghiệm, hãy kiểm chứng nguồn gốc trước.',
      source: 'EarFlow Core',
      license: 'CC BY-SA 4.0'
    },
    {
      id: 'core-deep-dive',
      en: 'deep dive',
      vi: 'phân tích chuyên sâu / đào sâu',
      ipa: '/ˌdiːp ˈdaɪv/',
      pos: 'noun phrase',
      cefr: 'B2',
      category: 'Work',
      exampleEn: 'Let us do a deep dive into the primary sources.',
      exampleVi: 'Hãy đào sâu vào các nguồn tài liệu gốc.',
      source: 'EarFlow Core',
      license: 'CC BY-SA 4.0'
    },
    {
      id: 'core-cut-to-the-chase',
      en: 'cut to the chase',
      vi: 'đi thẳng vào vấn đề',
      ipa: '/kʌt tə ðə tʃeɪs/',
      pos: 'idiom',
      cefr: 'C1',
      category: 'Idioms',
      exampleEn: 'Let us cut to the chase and look at the numbers.',
      exampleVi: 'Hãy đi thẳng vào vấn đề và xem các con số.',
      source: 'EarFlow Core',
      license: 'CC BY-SA 4.0'
    },
    {
      id: 'core-bottleneck',
      en: 'bottleneck',
      vi: 'điểm nghẽn',
      ipa: '/ˈbɒt.əl.nek/',
      pos: 'noun',
      cefr: 'C1',
      category: 'Work',
      exampleEn: 'We need to remove the bottleneck in our review workflow.',
      exampleVi: 'Chúng ta cần gỡ bỏ điểm nghẽn trong quy trình duyệt.',
      source: 'EarFlow Core',
      license: 'CC BY-SA 4.0'
    },
    {
      id: 'core-plot-twist',
      en: 'plot twist',
      vi: 'cú ngoặt cốt truyện',
      ipa: '/ˈplɒt twɪst/',
      pos: 'noun phrase',
      cefr: 'B2',
      category: 'Idioms',
      exampleEn: 'The plot twist in the final episode surprised everyone.',
      exampleVi: 'Cú ngoặt cốt truyện ở tập cuối khiến mọi người bất ngờ.',
      source: 'EarFlow Core',
      license: 'CC BY-SA 4.0'
    },
    {
      id: 'core-binge-watch',
      en: 'binge-watch',
      vi: 'xem liền một mạch nhiều tập',
      ipa: '/ˈbɪndʒ.wɒtʃ/',
      pos: 'verb',
      cefr: 'B2',
      category: 'Idioms',
      exampleEn: 'I stayed up late to binge-watch the new documentary.',
      exampleVi: 'Tôi đã thức khuya để xem liền một mạch bộ phim tài liệu mới.',
      source: 'EarFlow Core',
      license: 'CC BY-SA 4.0'
    },
    {
      id: 'core-behind-the-scenes',
      en: 'behind the scenes',
      vi: 'hậu trường / phía sau ống kính',
      ipa: '/bɪˌhaɪnd ðə ˈsiːnz/',
      pos: 'idiom',
      cefr: 'B2',
      category: 'Idioms',
      exampleEn: 'The behind the scenes craftsmanship really stands out.',
      exampleVi: 'Sự chăm chút hậu trường thực sự rất nổi bật.',
      source: 'EarFlow Core',
      license: 'CC BY-SA 4.0'
    },
    {
      id: 'core-soundtrack',
      en: 'soundtrack',
      vi: 'nhạc phim',
      ipa: '/ˈsaʊnd.træk/',
      pos: 'noun',
      cefr: 'B1',
      category: 'Conversation',
      exampleEn: 'The soundtrack elevates every emotional moment in the film.',
      exampleVi: 'Phần nhạc phim nâng tầm mọi khoảnh khắc cảm xúc trong phim.',
      source: 'EarFlow Core',
      license: 'CC BY-SA 4.0'
    }
  ];

  const DEMO_SCENARIOS = {
    Conversation: [
      {
        sourceLang: 'en',
        targetLang: 'vi',
        source: 'When you start a new project, the first thing you need is a clear direction.',
        offlineTranslation: 'Khi bắt đầu một dự án mới, điều đầu tiên bạn cần là một định hướng rõ ràng.'
      },
      {
        sourceLang: 'vi',
        targetLang: 'en',
        source: 'Trước khi kết thúc cuộc họp, chúng ta nên thống nhất về cột mốc tiếp theo và các bên liên quan.',
        offlineTranslation: 'Before we wrap up this meeting, we should align on the next milestone and the stakeholders.'
      },
      {
        sourceLang: 'en',
        targetLang: 'vi',
        source: 'Let’s make sure everyone is on the same page before we move forward with the rollout.',
        offlineTranslation: 'Hãy đảm bảo mọi người đều hiểu cùng một vấn đề trước khi chúng ta tiếp tục triển khai.'
      },
      {
        sourceLang: 'vi',
        targetLang: 'en',
        source: 'Tôi sẽ theo sát vấn đề này và gửi các đầu việc cần làm cho nhóm sau khi ăn trưa.',
        offlineTranslation: 'I will follow up on this issue and send the action items to the team after lunch.'
      },
      {
        sourceLang: 'en',
        targetLang: 'vi',
        source: 'There is always a trade-off between speed and quality, so let’s kick off with a small pilot.',
        offlineTranslation: 'Luôn có sự đánh đổi giữa tốc độ và chất lượng, vì vậy hãy khởi động bằng một bản thử nghiệm nhỏ.'
      }
    ],
    Lecture: [
      {
        sourceLang: 'en',
        targetLang: 'vi',
        source: 'Today we will break down the methodology behind this experiment and review the empirical evidence.',
        offlineTranslation: 'Hôm nay chúng ta sẽ phân tích chi tiết phương pháp luận đằng sau thí nghiệm này và xem xét bằng chứng thực nghiệm.'
      },
      {
        sourceLang: 'vi',
        targetLang: 'en',
        source: 'Nếu giả thuyết ban đầu không khớp với dữ liệu thực tế, chúng ta cần đánh giá lại mô hình.',
        offlineTranslation: 'If the initial hypothesis does not match the observed data, we need to re-evaluate the model.'
      },
      {
        sourceLang: 'en',
        targetLang: 'vi',
        source: 'This discovery triggered a major paradigm shift in how researchers think about neural networks.',
        offlineTranslation: 'Phát hiện này đã tạo ra một bước ngoặt tư duy lớn trong cách các nhà nghiên cứu nhìn nhận mạng nơ-ron.'
      },
      {
        sourceLang: 'vi',
        targetLang: 'en',
        source: 'Điểm cốt lõi cần rút ra từ bài giảng hôm nay là luôn phân biệt rõ tương quan và nhân quả.',
        offlineTranslation: 'The key takeaway from today’s lecture is to always distinguish correlation from causation.'
      },
      {
        sourceLang: 'en',
        targetLang: 'vi',
        source: 'As a rule of thumb, do a deep dive into the primary sources before citing any secondary summary.',
        offlineTranslation: 'Theo nguyên tắc kinh nghiệm, hãy đào sâu vào các nguồn tài liệu gốc trước khi trích dẫn bất kỳ bản tóm tắt thứ cấp nào.'
      }
    ],
    Media: [
      {
        sourceLang: 'en',
        targetLang: 'vi',
        source: 'This documentary comes once in a blue moon, and its silver lining will make sense to every viewer in the long run.',
        offlineTranslation: 'Bộ phim tài liệu này hiếm có khó tìm, và tia hy vọng ở cuối phim sẽ trở nên rất hợp lý với mọi khán giả về lâu dài.'
      },
      {
        sourceLang: 'vi',
        targetLang: 'en',
        source: 'Cú ngoặt cốt truyện ở tập cuối thật sự khiến toàn bộ khán giả bất ngờ.',
        offlineTranslation: 'The plot twist in the final episode really caught the entire audience off guard.'
      },
      {
        sourceLang: 'en',
        targetLang: 'vi',
        source: 'Let’s figure out why the soundtrack and visual context never cut corners in any scene.',
        offlineTranslation: 'Hãy cùng tìm hiểu lý do vì sao phần nhạc phim và bối cảnh hình ảnh không bao giờ làm ẩu ở bất kỳ phân cảnh nào.'
      },
      {
        sourceLang: 'vi',
        targetLang: 'en',
        source: 'Tập podcast hôm nay bàn về điểm nghẽn sáng tạo và cách nghệ sĩ vượt qua áp lực.',
        offlineTranslation: 'Today’s podcast episode discusses creative bottlenecks and how artists overcome pressure.'
      },
      {
        sourceLang: 'en',
        targetLang: 'vi',
        source: 'If you want the main takeaway from this interview, consistency always beats overnight hype.',
        offlineTranslation: 'Nếu bạn muốn rút ra điểm cốt lõi từ cuộc phỏng vấn này, sự bền bỉ luôn thắng cơn sốt nhất thời.'
      }
    ]
  };

  const EXTRA_OFFLINE_PHRASEBOOK = [
    ['hello', 'xin chào'],
    ['hi', 'chào bạn'],
    ['hi there', 'chào bạn nhé'],
    ['good morning', 'chào buổi sáng'],
    ['good afternoon', 'chào buổi chiều'],
    ['good evening', 'chào buổi tối'],
    ['good night', 'chúc ngủ ngon'],
    ['thank you', 'cảm ơn bạn'],
    ['thank you very much', 'cảm ơn bạn rất nhiều'],
    ['thanks a lot', 'cảm ơn nhiều nhé'],
    ['you are welcome', 'không có gì'],
    ['excuse me', 'xin lỗi cho tôi hỏi'],
    ['sorry about that', 'xin lỗi về điều đó'],
    ['i am sorry', 'tôi xin lỗi'],
    ['how are you', 'bạn khỏe không'],
    ['how are you doing', 'dạo này bạn thế nào'],
    ['i am fine', 'tôi khỏe'],
    ['i am good', 'tôi ổn'],
    ['nice to meet you', 'rất vui được gặp bạn'],
    ['see you later', 'hẹn gặp lại sau'],
    ['see you tomorrow', 'hẹn gặp lại ngày mai'],
    ['see you soon', 'hẹn sớm gặp lại'],
    ['have a nice day', 'chúc bạn một ngày tốt lành'],
    ['do you speak english', 'bạn có nói tiếng Anh không'],
    ['do you speak vietnamese', 'bạn có nói tiếng Việt không'],
    ['i speak a little english', 'tôi nói được một chút tiếng Anh'],
    ['i speak vietnamese', 'tôi nói tiếng Việt'],
    ['i am from vietnam', 'tôi đến từ Việt Nam'],
    ['where are you from', 'bạn đến từ đâu'],
    ['what is your name', 'bạn tên là gì'],
    ['my name is', 'tên tôi là'],
    ['can you help me', 'bạn có thể giúp tôi không'],
    ['could you help me', 'bạn có thể giúp tôi được không'],
    ['i need help', 'tôi cần giúp đỡ'],
    ['let me know when you are ready to start', 'hãy cho tôi biết khi bạn sẵn sàng bắt đầu'],
    ['can you repeat that please', 'bạn có thể nhắc lại điều đó được không'],
    ['could you repeat that', 'bạn có thể nhắc lại câu đó được không'],
    ['please speak slowly', 'vui lòng nói chậm lại'],
    ['please speak more slowly', 'vui lòng nói chậm hơn một chút'],
    ['could you speak a bit slower', 'bạn có thể nói chậm lại một chút được không'],
    ['what do you think', 'bạn nghĩ sao'],
    ['what do you mean', 'ý bạn là gì'],
    ['that makes sense', 'nghe rất hợp lý'],
    ['i agree with you', 'tôi đồng ý với bạn'],
    ['i understand', 'tôi hiểu rồi'],
    ['i do not understand', 'tôi không hiểu'],
    ["i don't understand", 'tôi không hiểu'],
    ['i do not know', 'tôi không biết'],
    ["i don't know", 'tôi không biết'],
    ['i am not sure', 'tôi không chắc lắm'],
    ['let us get started', 'chúng ta bắt đầu nhé'],
    ["let's get started", 'chúng ta bắt đầu nhé'],
    ["let's go", 'chúng ta đi thôi'],
    ['let us take a short break', 'chúng ta nghỉ giải lao một chút nhé'],
    ['do you have any questions', 'bạn có câu hỏi nào không'],
    ['where is the nearest station', 'nhà ga gần nhất ở đâu'],
    ['where is the restroom', 'nhà vệ sinh ở đâu'],
    ['where is the airport', 'sân bay ở đâu'],
    ['where is the hotel', 'khách sạn ở đâu'],
    ['how much does this cost', 'cái này giá bao nhiêu'],
    ['how much is this', 'cái này bao nhiêu tiền'],
    ['can i have the bill please', 'cho tôi xin hóa đơn nhé'],
    ['can i pay by card', 'tôi có thể thanh toán bằng thẻ không'],
    ['what time is it', 'bây giờ là mấy giờ'],
    ['how long does it take', 'mất khoảng bao lâu'],
    ['please wait a moment', 'vui lòng đợi một chút'],
    ['one moment please', 'xin vui lòng đợi một lát'],
    ['no problem', 'không vấn đề gì'],
    ['sounds good', 'nghe ổn đấy'],
    ['take your time', 'cứ từ từ nhé'],
    ['welcome to vietnam', 'chào mừng đến Việt Nam'],
    ['how do you say this in vietnamese', 'câu này nói bằng tiếng Việt như thế nào'],
    ['i am learning english', 'tôi đang học tiếng Anh'],
    ['does that make sense', 'bạn thấy vậy có hợp lý không'],
    ['does that make sense to you', 'bạn thấy điều đó có hợp lý không'],
    ['it makes sense', 'nghe rất hợp lý'],
    ['that does not make sense', 'điều đó nghe không hợp lý lắm'],
    ['i did not catch that', 'mình chưa nghe kịp câu đó'],
    ["i didn't catch that", 'mình chưa nghe kịp câu đó'],
    ['i did not catch the last part', 'mình chưa nghe kịp đoạn cuối'],
    ["i didn't catch the last part", 'mình chưa nghe kịp đoạn cuối'],
    ['can you run that by me again', 'bạn nói lại ý đó giúp mình được không'],
    ['you are breaking up', 'âm thanh bên bạn đang hơi chập chờn'],
    ["you're breaking up", 'âm thanh bên bạn đang hơi chập chờn'],
    ['let us circle back tomorrow', 'chúng ta bàn lại việc này vào ngày mai nhé'],
    ["let's circle back tomorrow", 'chúng ta bàn lại việc này vào ngày mai nhé'],
    ['let us table this for now', 'tạm gác vấn đề này lại đã nhé'],
    ["let's table this for now", 'tạm gác vấn đề này lại đã nhé'],
    ['up to you', 'tùy bạn quyết định nhé'],
    ['it is up to you', 'tùy bạn quyết định thôi'],
    ["it's up to you", 'tùy bạn quyết định thôi'],
    ['by the way', 'nhân tiện'],
    ['as far as i know', 'theo như mình biết'],
    ['at the end of the day', 'suy cho cùng'],
    ['in a nutshell', 'nói ngắn gọn lại là'],
    ['out of the question', 'không thể nào được'],
    ['piece of cake', 'dễ như ăn bánh'],
    ['under the weather', 'hơi không được khỏe trong người'],
    ['call it a day', 'hôm nay dừng làm việc ở đây thôi'],
    ['hang on a second', 'chờ một giây nhé'],
    ['go ahead', 'bạn cứ tiếp tục đi'],
    ['never mind', 'không sao đâu, đừng bận tâm'],
    ['no wonder', 'thảo nào'],
    ['keep in mind', 'hãy lưu ý rằng'],
    ['figure it out', 'tìm ra cách giải quyết'],
    ['we will figure it out', 'chúng ta sẽ tìm ra cách giải quyết thôi'],
    ['can you hear me', 'bạn có nghe rõ mình nói không'],
    ['can you hear me clearly', 'bạn có nghe mình nói rõ không'],
    ['i can hear you clearly', 'mình nghe bạn nói rất rõ'],
    ['what is going on', 'có chuyện gì đang xảy ra vậy'],
    ['how is it going', 'dạo này mọi thứ thế nào rồi'],
    ['let me think about it', 'để mình suy nghĩ thêm về việc này'],
    ['it depends', 'còn tùy tình huống nữa'],
    ['it depends on the situation', 'còn tùy thuộc vào tình huống'],
    ['long story short', 'nói ngắn gọn là'],
    ['to be honest', 'nói thật lòng thì'],
    ['fair enough', 'nghe cũng hợp lý đấy'],
    ['so far so good', 'cho đến giờ mọi thứ vẫn ổn'],
    ['good point', 'ý đó rất hay và xác đáng'],
    ['makes total sense', 'hoàn toàn hợp lý'],
    ['touch base later', 'liên hệ trao đổi nhanh lại sau nhé']
  ];

  const CORE_EN_VI_TOKENS = {
    'a little': 'một chút',
    'right now': 'ngay bây giờ',
    'of course': 'tất nhiên rồi',
    'thank you': 'cảm ơn bạn',
    'excuse me': 'xin lỗi',
    'very much': 'rất nhiều',
    'how much': 'bao nhiêu',
    'how many': 'bao nhiêu',
    'what time': 'mấy giờ',
    'my name': 'tên tôi',
    'your name': 'tên bạn',
    'english': 'tiếng Anh',
    'vietnamese': 'tiếng Việt',
    'japanese': 'tiếng Nhật',
    'korean': 'tiếng Hàn',
    'chinese': 'tiếng Trung',
    'french': 'tiếng Pháp',
    'vietnam': 'Việt Nam',
    i: 'tôi',
    me: 'tôi',
    my: 'của tôi',
    we: 'chúng ta',
    us: 'chúng ta',
    our: 'của chúng ta',
    you: 'bạn',
    your: 'của bạn',
    they: 'họ',
    them: 'họ',
    their: 'của họ',
    he: 'anh ấy',
    him: 'anh ấy',
    his: 'của anh ấy',
    she: 'cô ấy',
    her: 'cô ấy',
    it: 'nó',
    this: 'này',
    that: 'đó',
    these: 'những điều này',
    those: 'những điều đó',
    here: 'ở đây',
    there: 'ở đó',
    where: 'ở đâu',
    what: 'gì',
    who: 'ai',
    why: 'tại sao',
    how: 'như thế nào',
    yes: 'vâng',
    no: 'không',
    not: 'không',
    maybe: 'có thể',
    everyone: 'mọi người',
    someone: 'ai đó',
    anyone: 'bất kỳ ai',
    nothing: 'không có gì',
    something: 'một điều gì đó',
    everything: 'mọi thứ',
    today: 'hôm nay',
    tomorrow: 'ngày mai',
    yesterday: 'hôm qua',
    now: 'bây giờ',
    soon: 'sớm',
    later: 'sau',
    before: 'trước khi',
    after: 'sau khi',
    when: 'khi',
    while: 'trong khi',
    because: 'bởi vì',
    if: 'nếu',
    but: 'nhưng',
    and: 'và',
    or: 'hoặc',
    so: 'vì vậy',
    with: 'với',
    without: 'không có',
    about: 'về',
    between: 'giữa',
    for: 'cho',
    from: 'từ',
    into: 'vào',
    very: 'rất',
    really: 'thật sự',
    also: 'cũng',
    still: 'vẫn',
    already: 'đã rồi',
    just: 'chỉ',
    only: 'chỉ',
    again: 'lại',
    more: 'hơn',
    less: 'ít hơn',
    many: 'nhiều',
    much: 'nhiều',
    some: 'một vài',
    any: 'bất kỳ',
    all: 'tất cả',
    every: 'mỗi',
    need: 'cần',
    want: 'muốn',
    like: 'thích',
    love: 'yêu thích',
    should: 'nên',
    must: 'phải',
    can: 'có thể',
    could: 'có thể',
    will: 'sẽ',
    would: 'sẽ',
    have: 'có',
    has: 'có',
    had: 'đã có',
    is: 'là',
    are: 'là',
    am: 'là',
    was: 'đã là',
    were: 'đã là',
    start: 'bắt đầu',
    finish: 'hoàn thành',
    stop: 'dừng lại',
    agree: 'thống nhất',
    think: 'nghĩ',
    know: 'biết',
    understand: 'hiểu',
    remember: 'nhớ',
    forget: 'quên',
    review: 'xem xét',
    discuss: 'thảo luận',
    send: 'gửi',
    check: 'kiểm tra',
    help: 'giúp',
    work: 'làm việc',
    study: 'học tập',
    learn: 'học',
    listen: 'nghe',
    hear: 'nghe thấy',
    speak: 'nói',
    talk: 'nói chuyện',
    say: 'nói',
    tell: 'kể cho',
    ask: 'hỏi',
    repeat: 'nhắc lại',
    translate: 'dịch',
    mean: 'có nghĩa là',
    read: 'đọc',
    write: 'viết',
    go: 'đi',
    come: 'đến',
    see: 'thấy',
    look: 'nhìn',
    watch: 'xem',
    eat: 'ăn',
    drink: 'uống',
    buy: 'mua',
    pay: 'thanh toán',
    cost: 'có giá',
    live: 'sống',
    stay: 'ở lại',
    open: 'mở',
    close: 'đóng',
    wait: 'đợi',
    call: 'gọi',
    give: 'đưa cho',
    take: 'lấy',
    find: 'tìm thấy',
    use: 'sử dụng',
    try: 'thử',
    feel: 'cảm thấy',
    leave: 'rời đi',
    keep: 'giữ',
    show: 'cho xem',
    play: 'chơi',
    run: 'chạy',
    move: 'di chuyển',
    meet: 'gặp',
    change: 'thay đổi',
    follow: 'theo dõi',
    new: 'mới',
    old: 'cũ',
    good: 'tốt',
    great: 'tuyệt vời',
    nice: 'tốt đẹp',
    bad: 'tệ',
    fine: 'ổn',
    okay: 'ổn',
    happy: 'vui',
    busy: 'bận',
    free: 'miễn phí',
    easy: 'dễ',
    hard: 'khó',
    difficult: 'khó',
    simple: 'đơn giản',
    big: 'lớn',
    small: 'nhỏ',
    near: 'gần',
    far: 'xa',
    hot: 'nóng',
    cold: 'lạnh',
    important: 'quan trọng',
    clear: 'rõ ràng',
    ready: 'sẵn sàng',
    fast: 'nhanh',
    slow: 'chậm',
    slowly: 'chậm lại',
    project: 'dự án',
    meeting: 'cuộc họp',
    team: 'nhóm',
    plan: 'kế hoạch',
    goal: 'mục tiêu',
    problem: 'vấn đề',
    issue: 'vấn đề',
    question: 'câu hỏi',
    answer: 'câu trả lời',
    idea: 'ý tưởng',
    data: 'dữ liệu',
    model: 'mô hình',
    research: 'nghiên cứu',
    lecture: 'bài giảng',
    experiment: 'thí nghiệm',
    speed: 'tốc độ',
    quality: 'chất lượng',
    time: 'thời gian',
    day: 'ngày',
    night: 'đêm',
    morning: 'buổi sáng',
    afternoon: 'buổi chiều',
    evening: 'buổi tối',
    week: 'tuần',
    month: 'tháng',
    year: 'năm',
    hour: 'giờ',
    minute: 'phút',
    phone: 'điện thoại',
    water: 'nước',
    food: 'đồ ăn',
    coffee: 'cà phê',
    hotel: 'khách sạn',
    airport: 'sân bay',
    station: 'nhà ga',
    bathroom: 'nhà vệ sinh',
    restroom: 'nhà vệ sinh',
    toilet: 'nhà vệ sinh',
    hospital: 'bệnh viện',
    restaurant: 'nhà hàng',
    pharmacy: 'hiệu thuốc',
    bank: 'ngân hàng',
    market: 'chợ',
    exit: 'lối ra',
    entrance: 'lối vào',
    bus: 'xe buýt',
    train: 'tàu hỏa',
    taxi: 'taxi',
    wifi: 'wifi',
    password: 'mật khẩu',
    menu: 'thực đơn',
    bill: 'hóa đơn',
    doctor: 'bác sĩ',
    police: 'cảnh sát',
    address: 'địa chỉ',
    street: 'đường',
    name: 'tên',
    number: 'số',
    room: 'phòng',
    price: 'giá',
    money: 'tiền',
    ticket: 'vé',
    friend: 'bạn bè',
    family: 'gia đình',
    home: 'nhà',
    office: 'văn phòng',
    school: 'trường học',
    city: 'thành phố',
    country: 'đất nước',
    next: 'tiếp theo',
    first: 'đầu tiên',
    always: 'luôn luôn',
    never: 'không bao giờ',
    please: 'vui lòng',
    sorry: 'xin lỗi',
    thanks: 'cảm ơn'
  };

  const CORE_VI_EN_TOKENS = {
    'xin chào': 'hello',
    'chào bạn': 'hello',
    'cảm ơn': 'thank you',
    'xin lỗi': 'sorry',
    'không có gì': 'you are welcome',
    'tiếng anh': 'English',
    'tiếng việt': 'Vietnamese',
    'việt nam': 'Vietnam',
    'chúng ta': 'we',
    'chúng tôi': 'we',
    'tôi': 'I',
    'bạn': 'you',
    'mọi người': 'everyone',
    'hôm nay': 'today',
    'ngày mai': 'tomorrow',
    'hôm qua': 'yesterday',
    'bây giờ': 'now',
    'trước khi': 'before',
    'sau khi': 'after',
    'bởi vì': 'because',
    'vì vậy': 'so',
    'nhưng': 'but',
    'nếu': 'if',
    'và': 'and',
    'hoặc': 'or',
    'cần': 'need',
    'muốn': 'want',
    'thích': 'like',
    'nên': 'should',
    'phải': 'must',
    'có thể': 'can',
    'sẽ': 'will',
    'bắt đầu': 'start',
    'kết thúc': 'finish',
    'thống nhất': 'align on',
    'kiểm tra': 'check',
    'xem xét': 'review',
    'thảo luận': 'discuss',
    'gửi': 'send',
    'giúp': 'help',
    'nói': 'speak',
    'nghe': 'listen',
    'dịch': 'translate',
    'hiểu': 'understand',
    'biết': 'know',
    'dự án': 'project',
    'cuộc họp': 'meeting',
    'nhóm': 'team',
    'kế hoạch': 'plan',
    'mục tiêu': 'goal',
    'vấn đề': 'issue',
    'câu hỏi': 'question',
    'dữ liệu': 'data',
    'mô hình': 'model',
    'bài giảng': 'lecture',
    'thí nghiệm': 'experiment',
    'tốc độ': 'speed',
    'chất lượng': 'quality',
    'thời gian': 'time',
    'khách sạn': 'hotel',
    'sân bay': 'airport',
    'nhà vệ sinh': 'bathroom',
    'bệnh viện': 'hospital',
    'nhà hàng': 'restaurant',
    'điện thoại': 'phone',
    'bạn khỏe không': 'how are you',
    'khỏe không': 'how are you',
    'bao nhiêu tiền': 'how much',
    'tiếp theo': 'next',
    'quan trọng': 'important',
    'rõ ràng': 'clear',
    'sẵn sàng': 'ready',
    'mới': 'new'
  };

  const VI_DIACRITIC_RE =
    /[ăâđêôơưàáạảãằắặẳẵầấậẩẫèéẹẻẽềếệểễìíịỉĩòóọỏõồốộổỗờớợởỡùúụủũừứựửữỳýỵỷỹ]/gi;

  const VI_FUNCTION_WORDS = new Set([
    'khong', 'cua', 'nhung', 'chung', 'duoc', 'nguoi', 'trong', 'voi', 'cho', 'toi',
    'nay', 'khi', 'nen', 'cuoc', 'truoc', 'sau', 'nhieu', 'viec', 'xin', 'chao',
    'biet', 'chieu', 'ngay', 'hom', 'nhu', 'nao', 'cac', 'phai', 'dang',
    'minh', 'chua', 'roi', 'giup', 'tieng', 'viet', 'thao', 'luan', 'nghe', 'dich'
  ]);

  const EN_FUNCTION_WORDS = new Set([
    'the', 'and', 'is', 'are', 'was', 'were', 'to', 'of', 'in', 'that', 'you', 'we',
    'they', 'for', 'with', 'this', 'before', 'after', 'when', 'let', 'make', 'sure',
    'should', 'would', 'could', 'have', 'has', 'had', 'from', 'about', 'what', 'how',
    'why', 'where', 'who', 'which', 'today', 'there', 'always', 'between', 'into',
    'your', 'our', 'will', 'can', 'not', 'please', 'turn', 'on', 'off', 'microphone',
    'my', 'me', 'he', 'she', 'it', 'do', 'does', 'did', 'been', 'hello', 'thanks',
    'thank', 'start', 'stop', 'audio', 'sound'
  ]);

  const STYLE_PROMPTS = {
    natural: 'Use natural, conversational spoken phrasing that sounds clear when read aloud.',
    work: 'Use concise, professional workplace terminology suitable for meetings and product discussions.',
    academic: 'Use accurate academic and technical terminology suitable for lectures and research talks.'
  };

  function normalizeText(str) {
    return String(str || '')
      .normalize('NFC')
      .replace(/[’‘`]/g, "'")
      .replace(/[“”]/g, '"')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function normalizeForMatch(str) {
    return normalizeText(str)
      .toLowerCase()
      .replace(/[.,!?;:()[\]{}"…—–]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function detectLanguage(text) {
    const clean = normalizeText(text);
    if (!clean) return 'en';

    const diacriticMatches = clean.match(VI_DIACRITIC_RE);
    const diacriticCount = diacriticMatches ? diacriticMatches.length : 0;
    if (diacriticCount >= 2) return 'vi';
    if (diacriticCount === 1 && clean.length <= 24) return 'vi';

    const norm = normalizeForMatch(clean);
    const words = norm.split(' ').filter(Boolean);
    let viScore = diacriticCount * 2;
    let enScore = 0;

    if (/\b(cam on|xin chao|chung ta|khong co|duoc khong)\b/.test(norm)) {
      viScore += 2.4;
    }

    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      if (VI_FUNCTION_WORDS.has(w)) viScore += 1.2;
      if (EN_FUNCTION_WORDS.has(w)) enScore += 1.2;
    }

    if (viScore > enScore && viScore >= 1.2) return 'vi';
    return 'en';
  }

  function buildTermRegex(term, isEnglish) {
    const escaped = escapeRegex(term);
    if (isEnglish) {
      // Allow optional plural / simple verb suffix on the final English word (e.g., milestones, stakeholders, bottlenecks)
      const withMorph = `${escaped}(?:s|es|ed|ing)?`;
      return new RegExp(`(^|[^a-z0-9])${withMorph}(?=$|[^a-z0-9])`, 'i');
    }
    return new RegExp(`(^|[\\s.,!?;:()\\[\\]"'“”‘’—–-])${escaped}(?=$|[\\s.,!?;:()\\[\\]"'“”‘’—–-])`, 'i');
  }

  function computeAnchorWord(term) {
    if (!term || !/^[a-z0-9\u00c0-\u1ef9\s-]+$/i.test(term)) return null;
    const parts = term.split(/[\s-]+/).filter(Boolean);
    if (!parts.length) return null;
    let longest = parts[0];
    for (let i = 1; i < parts.length; i++) {
      if (parts[i].length > longest.length) longest = parts[i];
    }
    return longest;
  }

  function extractSentenceWordStems(lowerText) {
    const set = new Set();
    if (!lowerText) return set;
    const tokens = lowerText.split(/[^a-z0-9\u00c0-\u1ef9]+/).filter(Boolean);
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      set.add(tok);
      // Exact inverse of buildTermRegex English suffix `(?:s|es|ed|ing)?`
      if (/^[a-z0-9]+$/.test(tok)) {
        if (tok.length >= 3 && tok.endsWith('s')) set.add(tok.slice(0, -1));
        if (tok.length >= 4 && tok.endsWith('es')) set.add(tok.slice(0, -2));
        if (tok.length >= 4 && tok.endsWith('ed')) set.add(tok.slice(0, -2));
        if (tok.length >= 5 && tok.endsWith('ing')) set.add(tok.slice(0, -3));
      }
    }
    return set;
  }

  function getVocabCacheKey(list) {
    if (!Array.isArray(list) || !list.length) return '';
    const first = list[0];
    const mid = list[list.length >> 1];
    const last = list[list.length - 1];
    return `${list.length}|${(first && (first.id || first.en)) || ''}|${(mid && (mid.id || mid.en)) || ''}|${(last && (last.id || last.en)) || ''}`;
  }

  let cachedGlossaryRef = null;
  let cachedGlossarySig = '';
  let cachedGlossaryCandidates = [];

  function getCompiledGlossaryCandidates(vocabList) {
    const sig = getVocabCacheKey(vocabList);
    if (vocabList === cachedGlossaryRef && sig === cachedGlossarySig) {
      return cachedGlossaryCandidates;
    }

    const candidates = [];
    for (let i = 0; i < vocabList.length; i++) {
      const entry = vocabList[i];
      if (!entry || !entry.en || !entry.vi) continue;

      const enTerm = normalizeText(entry.en).toLowerCase();
      if (enTerm.length >= 2) {
        candidates.push({
          entry,
          dedupeKey: entry.id || enTerm,
          term: enTerm,
          isEnglish: true,
          length: enTerm.length,
          anchorWord: computeAnchorWord(enTerm),
          regex: buildTermRegex(enTerm, true)
        });
      }

      const viParts = String(entry.vi)
        .split(/[\/;,]/)
        .map(part => normalizeText(part).toLowerCase())
        .filter(part => part.length >= 3);

      for (let j = 0; j < viParts.length; j++) {
        candidates.push({
          entry,
          dedupeKey: entry.id || enTerm,
          term: viParts[j],
          isEnglish: false,
          length: viParts[j].length,
          anchorWord: computeAnchorWord(viParts[j]),
          regex: buildTermRegex(viParts[j], false)
        });
      }
    }

    // Prioritize longer phrases first so multi-word idioms win over single tokens
    candidates.sort((a, b) => b.length - a.length);
    cachedGlossaryRef = vocabList;
    cachedGlossarySig = sig;
    cachedGlossaryCandidates = candidates;
    return candidates;
  }

  function findGlossaryHits(text, vocabList) {
    const clean = normalizeText(text);
    if (!clean || !Array.isArray(vocabList) || vocabList.length === 0) return [];

    const lowerClean = clean.toLowerCase();
    const wordSet = extractSentenceWordStems(lowerClean);
    const candidates = getCompiledGlossaryCandidates(vocabList);

    const occupied = [];
    const seenIds = new Set();
    const hits = [];

    for (let i = 0; i < candidates.length; i++) {
      const item = candidates[i];
      if (item.anchorWord && !wordSet.has(item.anchorWord)) continue;
      if (seenIds.has(item.dedupeKey)) continue;

      const match = item.regex.exec(lowerClean);
      if (!match) continue;

      const leadingLen = match[1] ? match[1].length : 0;
      const start = match.index + leadingLen;
      const end = match.index + match[0].length;

      let overlaps = false;
      for (let k = 0; k < occupied.length; k++) {
        if (start < occupied[k][1] && end > occupied[k][0]) {
          overlaps = true;
          break;
        }
      }
      if (overlaps) continue;

      occupied.push([start, end]);
      seenIds.add(item.dedupeKey);
      hits.push({
        ...item.entry,
        matchedTerm: clean.slice(start, end),
        matchIndex: start
      });
    }

    hits.sort((a, b) => a.matchIndex - b.matchIndex);
    return hits;
  }

  // Build lookup map from DEMO_SCENARIOS + EXTRA_OFFLINE_PHRASEBOOK
  const offlineEnToViMap = new Map();
  const offlineViToEnMap = new Map();

  Object.keys(DEMO_SCENARIOS).forEach(modeKey => {
    DEMO_SCENARIOS[modeKey].forEach(item => {
      const srcNorm = normalizeForMatch(item.source);
      const dstNorm = normalizeForMatch(item.offlineTranslation);
      if (item.sourceLang === 'en') {
        offlineEnToViMap.set(srcNorm, item.offlineTranslation);
        offlineViToEnMap.set(dstNorm, item.source);
      } else {
        offlineViToEnMap.set(srcNorm, item.offlineTranslation);
        offlineEnToViMap.set(dstNorm, item.source);
      }
    });
  });

  EXTRA_OFFLINE_PHRASEBOOK.forEach(([enText, viText]) => {
    offlineEnToViMap.set(normalizeForMatch(enText), viText);
    offlineViToEnMap.set(normalizeForMatch(viText), enText);
  });

  function capitalizeFirst(str) {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  const EN_ADJ_FOR_NP = {
    new: 'mới',
    old: 'cũ',
    good: 'hay',
    great: 'tuyệt vời',
    important: 'quan trọng',
    clear: 'rõ ràng',
    big: 'lớn',
    small: 'nhỏ',
    next: 'tiếp theo',
    first: 'đầu tiên',
    main: 'chính',
    real: 'thực tế',
    fast: 'nhanh',
    slow: 'chậm',
    difficult: 'khó',
    hard: 'khó',
    easy: 'dễ',
    simple: 'đơn giản',
    short: 'ngắn',
    long: 'dài',
    right: 'đúng',
    wrong: 'sai'
  };

  const EN_NOUN_FOR_NP = {
    project: 'dự án',
    meeting: 'cuộc họp',
    plan: 'kế hoạch',
    goal: 'mục tiêu',
    problem: 'vấn đề',
    issue: 'vấn đề',
    question: 'câu hỏi',
    answer: 'câu trả lời',
    idea: 'ý tưởng',
    data: 'dữ liệu',
    model: 'mô hình',
    team: 'nhóm',
    day: 'ngày',
    week: 'tuần',
    month: 'tháng',
    year: 'năm',
    time: 'thời gian',
    way: 'cách',
    thing: 'điều',
    part: 'phần',
    point: 'điểm',
    step: 'bước',
    word: 'từ',
    sentence: 'câu',
    voice: 'giọng nói',
    sound: 'âm thanh',
    direction: 'định hướng',
    version: 'phiên bản',
    update: 'bản cập nhật'
  };

  const EN_ADJ_NP_RE = new RegExp(
    `\\b(${Object.keys(EN_ADJ_FOR_NP).join('|')})\\s+(${Object.keys(EN_NOUN_FOR_NP).join('|')})(s)?\\b`,
    'gi'
  );

  const COMPILED_CORE_EN_VI = Object.keys(CORE_EN_VI_TOKENS).map(k => ({
    src: k,
    dst: CORE_EN_VI_TOKENS[k],
    isEn: true,
    anchorWord: computeAnchorWord(k),
    regex: buildTermRegex(k, true)
  }));

  const COMPILED_CORE_VI_EN = Object.keys(CORE_VI_EN_TOKENS).map(k => ({
    src: k,
    dst: CORE_VI_EN_TOKENS[k],
    isEn: false,
    anchorWord: computeAnchorWord(k),
    regex: buildTermRegex(k, false)
  }));

  const cachedOfflineRep = {
    en: { ref: null, sig: '', list: [] },
    vi: { ref: null, sig: '', list: [] }
  };

  function getCompiledOfflineReplacements(sourceLang, vocabList) {
    const langKey = sourceLang === 'en' ? 'en' : 'vi';
    const list = Array.isArray(vocabList) ? vocabList : FALLBACK_VOCAB_ENTRIES;
    const sig = getVocabCacheKey(list);
    const slot = cachedOfflineRep[langKey];
    if (slot.ref === list && slot.sig === sig && slot.list.length > 0) {
      return slot.list;
    }

    const replacements = [];
    for (let i = 0; i < list.length; i++) {
      const entry = list[i];
      if (!entry || !entry.en || !entry.vi) continue;
      if (langKey === 'en') {
        const src = normalizeText(entry.en).toLowerCase();
        if (!src) continue;
        const primaryVi = String(entry.vi).split('/')[0].trim();
        replacements.push({
          src,
          dst: primaryVi,
          isEn: true,
          anchorWord: computeAnchorWord(src),
          regex: buildTermRegex(src, true)
        });
      } else {
        const viVariants = String(entry.vi)
          .split(/[\/;,]/)
          .map(s => normalizeText(s).toLowerCase())
          .filter(s => s.length >= 2);
        for (let j = 0; j < viVariants.length; j++) {
          const v = viVariants[j];
          replacements.push({
            src: v,
            dst: entry.en,
            isEn: false,
            anchorWord: computeAnchorWord(v),
            regex: buildTermRegex(v, false)
          });
        }
      }
    }

    const coreList = langKey === 'en' ? COMPILED_CORE_EN_VI : COMPILED_CORE_VI_EN;
    for (let i = 0; i < coreList.length; i++) {
      replacements.push(coreList[i]);
    }

    replacements.sort((a, b) => b.src.length - a.src.length);
    slot.ref = list;
    slot.sig = sig;
    slot.list = replacements;
    return replacements;
  }

  function replaceOfflineTokens(segment, sourceLang, vocabList) {
    const replacements = getCompiledOfflineReplacements(sourceLang, vocabList);
    const wordSet = extractSentenceWordStems(String(segment || '').toLowerCase());

    let working = segment;
    const placeholders = [];
    let replacedCount = 0;

    // Anti-word-by-word: reorder English Adj + Noun into natural Vietnamese Noun + Adj first
    if (sourceLang === 'en') {
      working = working.replace(EN_ADJ_NP_RE, (full, adj, noun, plural) => {
        const adjVi = EN_ADJ_FOR_NP[adj.toLowerCase()];
        const nounVi = EN_NOUN_FOR_NP[noun.toLowerCase()];
        if (!adjVi || !nounVi) return full;
        const tokenId = `@@EF${placeholders.length}@@`;
        placeholders.push(`${plural ? 'các ' : ''}${nounVi} ${adjVi}`);
        replacedCount++;
        return tokenId;
      });
    }

    for (let i = 0; i < replacements.length; i++) {
      const rep = replacements[i];
      if (!rep.src || rep.src.length < 1) continue;
      if (rep.anchorWord && !wordSet.has(rep.anchorWord)) continue;
      if (rep.regex.test(working)) {
        working = working.replace(rep.regex, (full, lead) => {
          const tokenId = `@@EF${placeholders.length}@@`;
          placeholders.push(rep.dst);
          replacedCount++;
          return `${lead || ''}${tokenId}`;
        });
      }
    }

    let assembled = working.replace(/@@EF(\d+)@@/g, (_, idx) => placeholders[Number(idx)] || '');
    if (sourceLang === 'en') {
      // Remove untranslated English articles / helper words that look awkward in Vietnamese output
      assembled = assembled
        .replace(/\b(?:the|a|an)\s+/gi, '')
        .replace(/\bdo\s+bạn\b/gi, 'bạn có')
        .replace(/\s+([?.!,])/g, '$1');
    }
    assembled = assembled.replace(/\s+/g, ' ').trim();
    return { text: assembled, replacedCount };
  }

  function applyOfflineGrammarPatterns(clean, sourceLang, targetLang, vocabList) {
    const stripped = clean.replace(/[.…?!]+$/g, '').trim();
    if (!stripped) return null;

    if (sourceLang === 'en' && targetLang === 'vi') {
      const patterns = [
        { re: /^do you (?:know how to )?(.+)$/i, build: inner => `Bạn có ${inner} không?` },
        { re: /^does (he|she|it) (.+)$/i, build: (inner, m) => `${m[1].toLowerCase() === 'he' ? 'Anh ấy' : m[1].toLowerCase() === 'she' ? 'Cô ấy' : 'Nó'} có ${inner} không?`, group: 2 },
        { re: /^did you (.+)$/i, build: inner => `Bạn đã ${inner} chưa?` },
        { re: /^(?:can|could) you (.+?)(?:,?\s*please)?$/i, build: inner => `Bạn có thể ${inner} không?` },
        { re: /^would you like (?:to )?(.+)$/i, build: inner => `Bạn có muốn ${inner} không?` },
        { re: /^will you (.+)$/i, build: inner => `Bạn sẽ ${inner} chứ?` },
        { re: /^are you (.+)$/i, build: inner => `Bạn có đang ${inner} không?` },
        { re: /^(?:what is|what's) (.+)$/i, build: inner => `${capitalizeFirst(inner)} là gì?` },
        { re: /^(?:where is|where's) (.+)$/i, build: inner => `${capitalizeFirst(inner)} ở đâu?` },
        { re: /^how much (?:is|does) (.+?)(?: cost)?$/i, build: inner => `${capitalizeFirst(inner)} giá bao nhiêu?` },
        { re: /^i (?:don't|do not) (.+)$/i, build: inner => `Tôi không ${inner}.` },
        { re: /^i (?:can't|cannot) (.+)$/i, build: inner => `Tôi không thể ${inner}.` },
        { re: /^(?:i want to|i'd like to|i would like to) (.+)$/i, build: inner => `Tôi muốn ${inner}.` },
        { re: /^i need (?:to )?(.+)$/i, build: inner => `Tôi cần ${inner}.` },
        { re: /^please (.+)$/i, build: inner => `Vui lòng ${inner}.` }
      ];
      for (let i = 0; i < patterns.length; i++) {
        const p = patterns[i];
        const m = stripped.match(p.re);
        if (m) {
          const rawInner = m[p.group || 1].trim();
          const tr = replaceOfflineTokens(rawInner, 'en', vocabList);
          return p.build(tr.text, m).replace(/\s+/g, ' ').trim();
        }
      }
    }

    if (sourceLang === 'vi' && targetLang === 'en') {
      const patterns = [
        { re: /^bạn có thể (.+?)(?:\s+không|\s+được không)?$/i, build: inner => `Can you ${inner}?` },
        { re: /^bạn có (.+?)\s+không$/i, build: inner => `Do you ${inner}?` },
        { re: /^(.+?)\s+ở đâu$/i, build: inner => `Where is ${inner}?` },
        { re: /^tôi không (.+)$/i, build: inner => `I do not ${inner}.` }
      ];
      for (let i = 0; i < patterns.length; i++) {
        const p = patterns[i];
        const m = stripped.match(p.re);
        if (m) {
          const tr = replaceOfflineTokens(m[1].trim(), 'vi', vocabList);
          return p.build(tr.text, m).replace(/\s+/g, ' ').trim();
        }
      }
    }
    return null;
  }

  function translateOfflineFallback(text, sourceLang, targetLang, vocabList, glossaryHits) {
    const clean = normalizeText(text);
    const norm = normalizeForMatch(clean);

    // 1. Exact phrasebook match (covers all Demo scenarios & common expressions, ignoring trailing .../?/!)
    if (sourceLang === 'en' && targetLang === 'vi' && offlineEnToViMap.has(norm)) {
      return capitalizeFirst(offlineEnToViMap.get(norm));
    }
    if (sourceLang === 'vi' && targetLang === 'en' && offlineViToEnMap.has(norm)) {
      return capitalizeFirst(offlineViToEnMap.get(norm)).replace(/\benglish\b/g, 'English').replace(/\bvietnamese\b/g, 'Vietnamese');
    }

    // 2. Exact match against vocabulary pack / personal glossary
    if (Array.isArray(vocabList)) {
      for (let i = 0; i < vocabList.length; i++) {
        const entry = vocabList[i];
        if (!entry || !entry.en || !entry.vi) continue;
        if (sourceLang === 'en' && normalizeForMatch(entry.en) === norm) {
          return capitalizeFirst(entry.vi);
        }
        if (sourceLang === 'vi') {
          const viVariants = String(entry.vi).split(/[\/;,]/).map(normalizeForMatch);
          if (viVariants.includes(norm)) {
            return capitalizeFirst(entry.en);
          }
        }
      }
    }

    // 3. Grammar sentence-structure translation (prevents half-translated Vietlish like "Do bạn nói English")
    const patterned = applyOfflineGrammarPatterns(clean, sourceLang, targetLang, vocabList);
    if (patterned) {
      return capitalizeFirst(patterned);
    }

    // 4. Phrase + Glossary + Core dictionary replacement (longest matches first)
    const replaced = replaceOfflineTokens(clean, sourceLang, vocabList);
    if (replaced.replacedCount > 0) {
      return capitalizeFirst(replaced.text);
    }

    // 5. Never prepend "[Bản dịch offline cơ bản]" so TTS speaks cleanly without robotic prefix
    return clean;
  }

  // Tier 2b: Built-in Free Neural Translator on Vercel (/api/translate, zero API key required)
  async function tryServerFreeTranslate(text, sourceLang, targetLang, prevContext) {
    if (typeof fetch !== 'function' || typeof globalScope === 'undefined') return null;
    const loc = globalScope.location;
    if (!loc || (loc.protocol !== 'http:' && loc.protocol !== 'https:')) return null;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return null;

    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timerId = controller ? setTimeout(() => controller.abort(), 5000) : null;
    try {
      const payload = { text, sourceLang, targetLang };
      if (Array.isArray(prevContext) && prevContext.length > 0) {
        payload.prevContext = prevContext.slice(-2);
      }
      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller ? controller.signal : undefined,
        body: JSON.stringify(payload)
      });
      if (!res || !res.ok) return null;
      const data = await res.json();
      if (data && data.ok === true && data.engine === 'earflow-neural' && typeof data.translatedText === 'string' && data.translatedText.trim()) {
        return data.translatedText.trim();
      }
      return null;
    } catch {
      return null;
    } finally {
      if (timerId) clearTimeout(timerId);
    }
  }

  // Tier 2: Chrome Built-in On-Device Translator API cache
  const browserTranslatorCache = new Map();

  async function tryBrowserOnDeviceTranslate(text, sourceLang, targetLang) {
    if (typeof globalScope === 'undefined') return null;

    const cacheKey = `${sourceLang}->${targetLang}`;

    // Modern Chrome Translator API (window.Translator)
    if (globalScope.Translator && typeof globalScope.Translator.create === 'function') {
      try {
        let translator = browserTranslatorCache.get(cacheKey);
        if (!translator) {
          if (typeof globalScope.Translator.availability === 'function') {
            const avail = await globalScope.Translator.availability({
              sourceLanguage: sourceLang,
              targetLanguage: targetLang
            });
            if (avail === 'unavailable' || avail === 'no') return null;
          }
          translator = await globalScope.Translator.create({
            sourceLanguage: sourceLang,
            targetLanguage: targetLang
          });
          browserTranslatorCache.set(cacheKey, translator);
        }
        const out = await translator.translate(text);
        if (out && typeof out === 'string' && out.trim()) {
          return out.trim();
        }
      } catch {
        return null;
      }
    }

    // Legacy experimental self.ai.translator API
    if (globalScope.ai && globalScope.ai.translator && typeof globalScope.ai.translator.create === 'function') {
      try {
        let translator = browserTranslatorCache.get(`ai:${cacheKey}`);
        if (!translator) {
          translator = await globalScope.ai.translator.create({
            sourceLanguage: sourceLang,
            targetLanguage: targetLang
          });
          browserTranslatorCache.set(`ai:${cacheKey}`, translator);
        }
        const out = await translator.translate(text);
        if (out && typeof out === 'string' && out.trim()) {
          return out.trim();
        }
      } catch {
        return null;
      }
    }

    return null;
  }

  function cleanAiSpokenOutput(raw) {
    let out = normalizeText(raw);
    if (!out) return '';
    out = out
      .replace(/^(?:translation|bản dịch|dịch|output)\s*:\s*/i, '')
      .replace(/^["'“”‘’]+|["'“”‘’]+$/g, '')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/\*([^*]+)\*/g, '$1')
      .replace(/\s+([,.;:?!])/g, '$1')
      .replace(/\s+/g, ' ')
      .trim();
    return out;
  }

  function enhanceProsodyText(text, lang = 'vi') {
    let out = cleanAiSpokenOutput(String(text || '').replace(/^\[[^\]]+\]\s*/, ''));
    if (!out) return '';

    const isVi = String(lang || '').toLowerCase().startsWith('vi');
    out = out
      .replace(/\s*([,;:])\s*/g, '$1 ')
      .replace(/\s*([.?!])\s*/g, '$1 ')
      .replace(/\s+/g, ' ')
      .trim();

    const words = out.split(' ').filter(Boolean);
    if (words.length >= 8 && !/[,;:]/.test(out)) {
      if (isVi) {
        out = out.replace(
          /\s+(nhưng|tuy nhiên|vì vậy|cho nên|ngoài ra|đồng thời|nghĩa là|trước khi|sau khi)\s+/i,
          ', $1 '
        );
      } else {
        out = out.replace(
          /\s+(however|therefore|moreover|meanwhile|otherwise)\s+/i,
          ', $1 '
        );
      }
    }

    if (words.length >= 4 && !/[.?!…]$/.test(out)) {
      const looksQuestion = isVi
        ? /\b(không|chưa|nhỉ|sao|thế nào|ở đâu|bao nhiêu|là gì)\s*$/i.test(out)
        : /^(do|does|did|can|could|will|would|are|is|what|where|when|why|how)\b/i.test(out);
      out += looksQuestion ? '?' : '.';
    }
    return out;
  }

  function buildAiPrompts({ text, sourceLang, targetLang, style, mode, glossaryHits, recentContext, asrAlternatives }) {
    const srcName = sourceLang === 'vi' ? 'Vietnamese' : 'English';
    const dstName = targetLang === 'vi' ? 'Vietnamese' : 'English';
    const styleGuide = STYLE_PROMPTS[style] || STYLE_PROMPTS.natural;
    const modeNote = mode ? `Listening context: ${mode}.` : '';

    let glossaryBlock = '';
    if (Array.isArray(glossaryHits) && glossaryHits.length > 0) {
      const pairs = glossaryHits
        .slice(0, 8)
        .map(h => (sourceLang === 'en' ? `"${h.en}" => "${h.vi}"` : `"${h.vi}" => "${h.en}"`))
        .join('; ');
      glossaryBlock = `Preferred personal glossary terms (apply naturally where relevant): ${pairs}.`;
    }

    let contextBlock = '';
    if (Array.isArray(recentContext) && recentContext.length > 0) {
      const recentPairs = recentContext
        .slice(-3)
        .filter(item => item && item.source && item.translation)
        .map(item => `"${normalizeText(item.source).slice(0, 120)}" -> "${normalizeText(item.translation).slice(0, 120)}"`)
        .join(' | ');
      if (recentPairs) {
        contextBlock = `Recent conversation context for pronoun and topic continuity (do NOT re-translate): ${recentPairs}.`;
      }
    }

    let altBlock = '';
    if (Array.isArray(asrAlternatives) && asrAlternatives.length > 1) {
      const alts = asrAlternatives
        .slice(0, 3)
        .map(a => `"${normalizeText(a).slice(0, 120)}"`)
        .join(' | ');
      altBlock = `Speech-recognition candidate hypotheses (pick/predict the words that best fit the sentence context): ${alts}.`;
    }

    const systemPrompt = [
      `You are EarFlow, a real-time simultaneous audio interpreter (${srcName} to ${dstName}) speaking into a listener's headphones.`,
      styleGuide,
      'NEVER translate word-by-word. First infer and correct any misheard speech-recognition words using sentence context and phonetic similarity, interpret idioms and phrasal verbs by their true spoken intent, and express the full thought naturally as a native speaker would say it out loud.',
      'Input arrives in ~1-second live speech clauses: use recentContext to predict and complete coherent spoken meaning for the current clause without re-translating earlier clauses.',
      'Keep pronouns consistent (e.g., mình/bạn or tôi/bạn), insert natural commas and periods where a human interpreter pauses for breath, and silently clean up speech fillers or stutters (uh, um, like, ờ, à) without dropping real meaning.',
      'Translate 100% into the target language (keep only proper nouns or brand names untranslated).',
      modeNote,
      glossaryBlock,
      contextBlock,
      altBlock,
      'Return ONLY the final translated spoken sentence with no quotes, prefixes, labels, notes, or markdown.'
    ]
      .filter(Boolean)
      .join(' ');

    return {
      systemPrompt,
      userPrompt: text
    };
  }

  function describeHttpError(status) {
    if (status === 401 || status === 403) return `API Key không hợp lệ hoặc thiếu quyền (HTTP ${status})`;
    if (status === 429) return 'Hết hạn mức hoặc giới hạn tốc độ API (HTTP 429)';
    if (status >= 500) return `Máy chủ AI đang quá tải (HTTP ${status})`;
    return `Yêu cầu AI thất bại (HTTP ${status})`;
  }

  async function callByoAiTranslate({ text, sourceLang, targetLang, aiConfig, glossaryHits, mode, recentContext, asrAlternatives }) {
    if (typeof fetch !== 'function') {
      throw new Error('Trình duyệt không hỗ trợ fetch');
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      throw new Error('Thiết bị đang ngoại tuyến (offline)');
    }

    const provider = aiConfig.provider || 'gemini';
    const rawKey = String(aiConfig.rawKey || '').trim();
    if (!rawKey) {
      throw new Error('Chưa có API Key đầy đủ để gọi AI');
    }

    const { systemPrompt, userPrompt } = buildAiPrompts({
      text,
      sourceLang,
      targetLang,
      style: aiConfig.style,
      mode,
      glossaryHits,
      recentContext,
      asrAlternatives
    });

    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutId = controller ? setTimeout(() => controller.abort(), 4800) : null;

    try {
      let response;
      if (provider === 'gemini') {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(rawKey)}`;
        response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller ? controller.signal : undefined,
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
            generationConfig: {
              temperature: 0.15,
              maxOutputTokens: 300,
              thinkingConfig: { thinkingBudget: 0 }
            }
          })
        });
        if (!response.ok) {
          throw new Error(describeHttpError(response.status));
        }
        const data = await response.json();
        const parts = data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts;
        const output = Array.isArray(parts) ? cleanAiSpokenOutput(parts.map(p => p.text || '').join('')) : '';
        if (!output) throw new Error('Gemini trả về kết quả trống');
        return output;
      }

      let endpoint;
      let model;
      const extraHeaders = {};
      if (provider === 'groq') {
        endpoint = 'https://api.groq.com/openai/v1/chat/completions';
        model = 'llama-3.3-70b-versatile';
      } else if (provider === 'openai') {
        endpoint = 'https://api.openai.com/v1/chat/completions';
        model = 'gpt-4o-mini';
      } else if (provider === 'openrouter') {
        endpoint = 'https://openrouter.ai/api/v1/chat/completions';
        model = aiConfig.model || 'google/gemini-2.5-flash';
        extraHeaders['HTTP-Referer'] =
          typeof globalScope !== 'undefined' && globalScope.location && globalScope.location.origin
            ? globalScope.location.origin
            : 'https://earflow-vn.vercel.app';
        extraHeaders['X-Title'] = 'EarFlow';
      } else if (provider === 'custom') {
        endpoint = String(aiConfig.endpoint || '').trim();
        if (!/^https?:\/\/.+/.test(endpoint)) {
          throw new Error('Custom Endpoint URL không hợp lệ');
        }
        model = aiConfig.model || 'gpt-4o-mini';
      } else {
        throw new Error(`Nhà cung cấp AI không được hỗ trợ: ${provider}`);
      }

      response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${rawKey}`,
          ...extraHeaders
        },
        signal: controller ? controller.signal : undefined,
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
          ],
          temperature: 0.15,
          max_tokens: 260
        })
      });

      if (!response.ok) {
        throw new Error(describeHttpError(response.status));
      }
      const data = await response.json();
      const rawOutput =
        data &&
        data.choices &&
        data.choices[0] &&
        data.choices[0].message &&
        typeof data.choices[0].message.content === 'string'
          ? data.choices[0].message.content
          : '';
      const output = cleanAiSpokenOutput(rawOutput);
      if (!output) throw new Error('API trả về kết quả trống');
      return output;
    } catch (err) {
      if (err && err.name === 'AbortError') {
        throw new Error('Quá thời gian chờ phản hồi AI (4.8s)');
      }
      if (err instanceof TypeError) {
        throw new Error('Lỗi mạng hoặc bị chặn CORS khi gọi AI');
      }
      throw err;
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
    }
  }

  async function translateSegment({ text, sourceLang = 'auto', targetLang, aiConfig, vocabList, mode, recentContext, asrAlternatives, localOnly = false } = {}) {
    const startMs = Date.now();
    const clean = normalizeText(text);
    const activeVocab = Array.isArray(vocabList) && vocabList.length > 0 ? vocabList : FALLBACK_VOCAB_ENTRIES;

    const resolvedSource =
      sourceLang === 'en' || sourceLang === 'vi' ? sourceLang : detectLanguage(clean);
    const resolvedTarget =
      targetLang === 'en' || targetLang === 'vi'
        ? targetLang === resolvedSource
          ? resolvedSource === 'en'
            ? 'vi'
            : 'en'
          : targetLang
        : resolvedSource === 'en'
          ? 'vi'
          : 'en';

    const glossaryHits = findGlossaryHits(clean, activeVocab);

    if (!clean) {
      return {
        translatedText: '',
        sourceLang: resolvedSource,
        targetLang: resolvedTarget,
        tier: 'offline-glossary',
        engineLabel: 'On-device Glossary',
        provider: null,
        glossaryHits: [],
        latencyMs: 0,
        usedFallback: false,
        fallbackReason: null
      };
    }

    if (localOnly) {
      const localPreview = translateOfflineFallback(
        clean,
        resolvedSource,
        resolvedTarget,
        activeVocab,
        glossaryHits
      );
      return {
        translatedText: localPreview,
        sourceLang: resolvedSource,
        targetLang: resolvedTarget,
        tier: 'offline-glossary',
        engineLabel: 'Offline Preview',
        provider: null,
        glossaryHits,
        latencyMs: Math.max(1, Date.now() - startMs),
        usedFallback: false,
        fallbackReason: null
      };
    }

    let usedFallback = false;
    let fallbackReason = null;

    // Tier 1: Real BYO AI API when connected with a real rawKey
    if (aiConfig && aiConfig.connected) {
      if (aiConfig.rawKey && String(aiConfig.rawKey).trim().length >= 8) {
        try {
          const aiText = await callByoAiTranslate({
            text: clean,
            sourceLang: resolvedSource,
            targetLang: resolvedTarget,
            aiConfig,
            glossaryHits,
            mode,
            recentContext,
            asrAlternatives
          });
          return {
            translatedText: aiText,
            sourceLang: resolvedSource,
            targetLang: resolvedTarget,
            tier: 'ai',
            engineLabel: `AI · ${(aiConfig.provider || 'gemini').toUpperCase()}`,
            provider: aiConfig.provider || 'gemini',
            glossaryHits,
            latencyMs: Math.max(1, Date.now() - startMs),
            usedFallback: false,
            fallbackReason: null
          };
        } catch (err) {
          fallbackReason = err && err.message ? err.message : 'Không thể gọi API AI';
          if (aiConfig.autoFallback === false) {
            return {
              translatedText: `[Lỗi AI: ${fallbackReason}]`,
              sourceLang: resolvedSource,
              targetLang: resolvedTarget,
              tier: 'ai-error',
              engineLabel: 'AI · Lỗi kết nối',
              provider: aiConfig.provider || 'gemini',
              glossaryHits,
              latencyMs: Math.max(1, Date.now() - startMs),
              usedFallback: false,
              fallbackReason,
              error: true
            };
          }
          usedFallback = true;
        }
      } else if (aiConfig.autoFallback !== false) {
        usedFallback = true;
        fallbackReason = 'Chưa có API Key đầy đủ (vui lòng nhập lại trong Cài đặt AI)';
      }
    }

    // Tier 2a: Chrome Built-in On-Device Translator API
    const onDeviceText = await tryBrowserOnDeviceTranslate(clean, resolvedSource, resolvedTarget);
    if (onDeviceText) {
      return {
        translatedText: onDeviceText,
        sourceLang: resolvedSource,
        targetLang: resolvedTarget,
        tier: 'browser-on-device',
        engineLabel: 'Chrome On-device Translator',
        provider: null,
        glossaryHits,
        latencyMs: Math.max(1, Date.now() - startMs),
        usedFallback,
        fallbackReason
      };
    }

    // Tier 2b: Built-in Free Neural Translator (/api/translate on Vercel, zero API key required)
    const prevSources = Array.isArray(recentContext)
      ? recentContext.map(it => it && it.source).filter(Boolean).slice(-2)
      : [];
    const serverNeuralText = await tryServerFreeTranslate(clean, resolvedSource, resolvedTarget, prevSources);
    if (serverNeuralText) {
      return {
        translatedText: serverNeuralText,
        sourceLang: resolvedSource,
        targetLang: resolvedTarget,
        tier: 'free-neural',
        engineLabel: 'EarFlow Neural · Free',
        provider: null,
        glossaryHits,
        latencyMs: Math.max(1, Date.now() - startMs),
        usedFallback,
        fallbackReason
      };
    }

    // Tier 3: 100% Offline Phrasebook & Grammar Translator
    const offlineText = translateOfflineFallback(
      clean,
      resolvedSource,
      resolvedTarget,
      activeVocab,
      glossaryHits
    );

    return {
      translatedText: offlineText,
      sourceLang: resolvedSource,
      targetLang: resolvedTarget,
      tier: 'offline-glossary',
      engineLabel: 'Offline Phrase & Glossary',
      provider: null,
      glossaryHits,
      latencyMs: Math.max(1, Date.now() - startMs),
      usedFallback,
      fallbackReason
    };
  }

  // Real Web Speech Recognition wrapper with continuous auto-restart & Echo Guard
  function getSpeechRecognitionCtor() {
    if (typeof globalScope === 'undefined') return null;
    return globalScope.SpeechRecognition || globalScope.webkitSpeechRecognition || null;
  }

  function isSpeechRecognitionSupported() {
    return Boolean(getSpeechRecognitionCtor());
  }

  const FILLER_NOISE_RE = /^(?:uh+|um+|hmm+|hm+|ờ+|à+|ừm+|ơ+|ah+|eh+)$/i;
  const DANGLING_TAIL_RE =
    /\b(?:a|an|the|to|of|in|on|at|for|with|by|from|and|or|but|because|if|that|which|who|của|cho|với|để|và|hoặc|nhưng|vì|là|đang|sẽ|đã)$/i;
  const CLAUSE_CONNECTORS = new Set([
    'and', 'but', 'so', 'because', 'although', 'while', 'when', 'if', 'which', 'where', 'before', 'after',
    'nhưng', 'tuy', 'vì', 'nên', 'cho', 'khi', 'nếu', 'để', 'trong', 'mà', 'và'
  ]);
  const SUBJECT_BOUNDARY_WORDS = new Set([
    'i', 'you', 'we', 'they', 'he', 'she', 'it', 'this', 'that', 'there', 'tôi', 'bạn', 'mình', 'chúng'
  ]);

  function predictContextualWords(rawText, langHint = 'en') {
    const clean = normalizeText(rawText);
    if (!clean || /[<>]/.test(clean)) return clean;

    let out = clean
      .replace(/\b(i|we|you|the|a|an|to|is|it|and|uh|um|ờ|à|là|thì)\s+\1\b/gi, '$1')
      .replace(/(?:^|\s)(?:uh+|um+|hmm+)(?=$|\s|[,.?!])/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (langHint !== 'vi') {
      out = out
        .replace(/\bgonna\b/gi, 'going to')
        .replace(/\bwanna\b/gi, 'want to')
        .replace(/\bgotta\b/gi, 'got to')
        .replace(/\blemme\b/gi, 'let me')
        .replace(/\bgimme\b/gi, 'give me')
        .replace(/\bdunno\b/gi, 'do not know')
        .replace(/\bkinda\b/gi, 'kind of')
        .replace(/\bsorta\b/gi, 'sort of')
        .replace(/\b(should|could|would|must|might)\s+of\b/gi, '$1 have')
        .replace(/\b(more|less|better|worse|faster|slower|easier|harder|rather|other)\s+then\b/gi, '$1 than')
        .replace(/\bweather\s+or\s+not\b/gi, 'whether or not')
        .replace(/\bwrite\s+now\b/gi, 'right now')
        .replace(/\bpeace\s+of\s+(cake|work|advice|information|news|paper)\b/gi, 'piece of $1')
        .replace(/\ba\s+peace\s+of\b/gi, 'a piece of')
        .replace(/\b(last|next|this|every)\s+weak\b/gi, '$1 week')
        .replace(/\b(i|you|we)\s+sea\b/gi, '$1 see')
        .replace(/\blet(?:'s| us)\s+sea\b/gi, "let's see")
        .replace(/\bto\s+(much|many|fast|slow|long|short|late|early|hard|easy|far|expensive)\b/gi, 'too $1')
        .replace(/\byour\s+(welcome|right|wrong|breaking up|ready)\b/gi, 'you are $1')
        .replace(/\bthere\s+(team|project|plan|goal|data|company|product|system|app|family|idea)\b/gi, 'their $1')
        .replace(/\b(want|going|need|have|used|try|trying|able|ready|supposed|plan|planning|like)\s+two\s+([a-z]{2,})\b/gi, '$1 to $2')
        .replace(/\bcan you here\b/gi, 'can you hear')
        .replace(/\b(?:i\s+)?can(?:'t| not) here\b/gi, m => m.replace(/here$/i, 'hear'))
        .replace(/\bhere me out\b/gi, 'hear me out')
        .replace(/\b(don't|do not|didn't|do you|i)\s+no\s+(what|how|why|where|when|who|if|whether|that|about)\b/gi, '$1 know $2')
        .replace(/\bi don't no\b/gi, "I don't know")
        .replace(/\bmake shore\b/gi, 'make sure')
        .replace(/\blet(?:'s| us) meat\b/gi, "let's meet")
        .replace(/\bnice to meat you\b/gi, 'nice to meet you')
        .replace(/\ba line on\b/gi, 'align on')
        .replace(/\bin stead of\b/gi, 'instead of');
    }
    if (langHint !== 'en') {
      out = out
        .replace(/\bnối tiếng (anh|việt|nhật|trung|hàn|pháp)\b/gi, 'nói tiếng $1')
        .replace(/\btiến đỏ dự án\b/gi, 'tiến độ dự án')
        .replace(/\bbản cập nhập\b/gi, 'bản cập nhật')
        .replace(/\bkhoogn\b/gi, 'không');
    }
    return out.replace(/\s+/g, ' ').trim();
  }

  function pickBestAsrAlternative(resultItem, contextHintSet) {
    const candidates = [];
    for (let a = 0; a < 5; a++) {
      const alt = resultItem && resultItem[a];
      if (alt && typeof alt.transcript === 'string' && alt.transcript.trim()) {
        candidates.push({
          transcript: alt.transcript.trim(),
          confidence: typeof alt.confidence === 'number' && alt.confidence > 0 ? alt.confidence : 0.94
        });
      }
    }
    if (!candidates.length) {
      return { bestTranscript: '', bestConfidence: 0.94, alternatives: [] };
    }
    if (candidates.length === 1) {
      return {
        bestTranscript: candidates[0].transcript,
        bestConfidence: candidates[0].confidence,
        alternatives: [candidates[0].transcript]
      };
    }

    let best = candidates[0];
    let bestScore = -1e9;
    const hintSet = contextHintSet instanceof Set ? contextHintSet : null;

    for (let i = 0; i < candidates.length; i++) {
      const cand = candidates[i];
      const words = normalizeForMatch(cand.transcript).split(' ').filter(Boolean);
      let score = cand.confidence * 10 - i * 0.25;
      if (words.length >= 2) score += 0.4;
      // Penalize broken single-letter noise fragments (except 'i' and 'a')
      const strayLetters = words.filter(w => w.length === 1 && w !== 'i' && w !== 'a').length;
      score -= strayLetters * 0.7;
      // Reward candidates whose words fit active conversation topic / glossary
      if (hintSet && hintSet.size > 0) {
        let topicHits = 0;
        for (let k = 0; k < words.length; k++) {
          if (words[k].length >= 3 && hintSet.has(words[k])) topicHits++;
        }
        score += Math.min(2.4, topicHits * 0.8);
      }
      // Reward fluent grammatical collocations over common ASR homophone slips
      if (/\b(?:want|going|need|have)\s+to\s+[a-z]{2,}\b/i.test(cand.transcript)) score += 0.9;
      if (/\b(?:want|going|need|have)\s+two\s+[a-z]{2,}\b/i.test(cand.transcript)) score -= 1.2;
      if (/\bcan you hear\b/i.test(cand.transcript)) score += 1.0;
      if (/\bcan you here\b/i.test(cand.transcript)) score -= 1.2;
      if (/\b(?:should|could|would|must|might)\s+have\b/i.test(cand.transcript)) score += 0.85;
      if (/\b(?:should|could|would|must|might)\s+of\b/i.test(cand.transcript)) score -= 1.05;
      if (/\b(?:more|less|better|worse|faster|slower|easier|harder|rather)\s+than\b/i.test(cand.transcript)) score += 0.8;
      if (/\b(?:more|less|better|worse|faster|slower|easier|harder|rather)\s+then\b/i.test(cand.transcript)) score -= 1.0;
      if (/\bright now\b/i.test(cand.transcript)) score += 0.7;
      if (/\bwrite now\b/i.test(cand.transcript)) score -= 0.9;
      if (/\btoo\s+(?:much|many|fast|slow|long|short|late|early|hard|easy|far|expensive)\b/i.test(cand.transcript)) score += 0.7;
      if (/\bto\s+(?:much|many|fast|slow|long|short|late|early|hard|easy|far|expensive)\b/i.test(cand.transcript)) score -= 0.9;
      if (/\bwhether or not\b/i.test(cand.transcript)) score += 0.8;
      if (/\bweather or not\b/i.test(cand.transcript)) score -= 1.0;
      if (/\b(?:last|next|this|every)\s+week\b/i.test(cand.transcript)) score += 0.7;
      if (/\b(?:last|next|this|every)\s+weak\b/i.test(cand.transcript)) score -= 0.9;
      if (/\bpiece of\b/i.test(cand.transcript)) score += 0.6;
      if (score > bestScore) {
        bestScore = score;
        best = cand;
      }
    }

    return {
      bestTranscript: best.transcript,
      bestConfidence: best.confidence,
      alternatives: candidates.map(c => c.transcript)
    };
  }

  function alignUncommitted(rawTranscript, committedText) {
    const rawWords = normalizeText(rawTranscript).split(' ').filter(Boolean);
    const commWords = normalizeText(committedText).split(' ').filter(Boolean);
    if (!rawWords.length) return { tail: '', reset: false };
    if (!commWords.length) return { tail: rawWords.join(' '), reset: false };

    const rawNorm = rawWords.map(normalizeForMatch);
    const commNorm = commWords.map(normalizeForMatch);

    // 1. Exact 2-word boundary anchor near end of committedText (handles insertions/revisions without chopping or duplicating)
    if (commNorm.length >= 2 && rawNorm.length >= 2) {
      const a1 = commNorm[commNorm.length - 2];
      const a2 = commNorm[commNorm.length - 1];
      const scanStart = Math.max(0, commNorm.length - 4);
      const scanEnd = Math.min(rawNorm.length - 1, commNorm.length + 3);
      for (let j = scanStart; j < scanEnd; j++) {
        if (rawNorm[j] === a1 && rawNorm[j + 1] === a2) {
          return { tail: rawWords.slice(j + 2).join(' '), reset: false };
        }
      }
    }

    // 2. Prefix similarity check with ±1 alignment tolerance
    const checkLen = Math.min(rawNorm.length, commNorm.length);
    let matched = 0;
    for (let i = 0; i < checkLen; i++) {
      if (
        rawNorm[i] === commNorm[i] ||
        (i + 1 < rawNorm.length && rawNorm[i + 1] === commNorm[i]) ||
        (i > 0 && rawNorm[i - 1] === commNorm[i])
      ) {
        matched++;
      }
    }
    const prefixRatio = checkLen > 0 ? matched / checkLen : 0;

    if (rawWords.length <= commWords.length) {
      if (prefixRatio >= 0.55) {
        return { tail: '', reset: false };
      }
      // Browser reused results[i] for a brand-new shorter utterance: keep 100% of it!
      return { tail: rawWords.join(' '), reset: true };
    }

    if (prefixRatio >= 0.55) {
      return { tail: rawWords.slice(commWords.length).join(' '), reset: false };
    }

    // No prefix/anchor overlap => browser replaced results[i] with a brand-new sentence: never chop its opening words!
    return { tail: rawWords.join(' '), reset: true };
  }

  function findNaturalClauseSplit(words) {
    if (!Array.isArray(words) || words.length < 11) return -1;
    const maxScan = Math.min(words.length - 3, 14);
    for (let i = 4; i <= maxScan; i++) {
      if (/[,.;:?!…]$/.test(words[i])) return i + 1;
    }
    for (let i = 6; i <= maxScan; i++) {
      const cleanWord = normalizeForMatch(words[i]);
      if (CLAUSE_CONNECTORS.has(cleanWord)) return i;
    }
    if (words.length >= 16) {
      for (let i = 8; i <= Math.min(words.length - 3, 14); i++) {
        if (SUBJECT_BOUNDARY_WORDS.has(normalizeForMatch(words[i]))) return i;
      }
      return 13;
    }
    return -1;
  }

  function createSpeechListener(options = {}) {
    const Ctor = getSpeechRecognitionCtor();
    let direction = options.direction || 'auto';
    let autoLangHint = options.initialAutoLang === 'vi' ? 'vi-VN' : 'en-US';
    let voiceFocus = options.voiceFocus !== false;
    let liveSegmenter = options.liveSegmenter !== false;
    let contextHintSet = new Set();
    let active = false;
    let pausedForEcho = false;
    let fatalError = false;
    let recognition = null;
    let restartTimer = null;
    let echoResumeTimer = null;
    let interimCommitTimer = null;
    const committedByIndex = new Map();
    let pendingInterimSnapshot = null;
    let lastClauseCommitAt = 0;
    let consecutiveFastRestarts = 0;
    let gotResultInTurn = false;
    let dominantLang = null;
    let dominantStreak = 0;
    let lastAcceptedAt = 0;
    const MAX_CONSECUTIVE_RESTARTS = 6;
    const INTERIM_PAUSE_MS = 960;

    function resolveRecognitionLang() {
      if (direction === 'en-vi') return 'en-US';
      if (direction === 'vi-en') return 'vi-VN';
      return autoLangHint;
    }

    function clearTimers() {
      if (restartTimer) {
        clearTimeout(restartTimer);
        restartTimer = null;
      }
      if (echoResumeTimer) {
        clearTimeout(echoResumeTimer);
        echoResumeTimer = null;
      }
      if (interimCommitTimer) {
        clearTimeout(interimCommitTimer);
        interimCommitTimer = null;
      }
    }

    function emitStatus(status, detail) {
      if (typeof options.onStatus === 'function') {
        options.onStatus(status, detail);
      }
    }

    function emitAcceptedFinal(rawText, langHint, confidence, alternatives) {
      if (!active || pausedForEcho || typeof options.onFinal !== 'function') return;
      const cleanedFinal = predictContextualWords(rawText, langHint);
      if (!cleanedFinal) return;
      if (voiceFocus) {
        const normWords = normalizeForMatch(cleanedFinal).split(' ').filter(Boolean);
        // Never drop multi-word rapid sentences on low ASR confidence; only filter 1-word noise/fillers
        if (normWords.length <= 1) {
          if (confidence > 0 && confidence < 0.45) {
            return;
          }
          if (FILLER_NOISE_RE.test(normWords[0] || '') && confidence < 0.85) {
            return;
          }
        }
        const detected = detectLanguage(cleanedFinal);
        const nowMs = Date.now();
        if (
          dominantStreak >= 2 &&
          dominantLang &&
          nowMs - lastAcceptedAt < 10000 &&
          detected !== dominantLang &&
          normWords.length <= 1 &&
          confidence < 0.68
        ) {
          return;
        }
        if (detected === dominantLang && nowMs - lastAcceptedAt < 15000) {
          dominantStreak++;
        } else {
          dominantLang = detected;
          dominantStreak = 1;
        }
        lastAcceptedAt = nowMs;
      }
      lastClauseCommitAt = Date.now();
      options.onFinal(cleanedFinal, langHint, confidence, alternatives);
    }

    function spawnRecognition() {
      if (!Ctor || !active || pausedForEcho || fatalError) return;
      gotResultInTurn = false;
      committedByIndex.clear();
      pendingInterimSnapshot = null;
      try {
        recognition = new Ctor();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.maxAlternatives = 5;
        recognition.lang = resolveRecognitionLang();

        recognition.onstart = () => {
          emitStatus('listening', recognition.lang);
        };

        recognition.onresult = event => {
          if (pausedForEcho || !active) return;
          if (interimCommitTimer) {
            clearTimeout(interimCommitTimer);
            interimCommitTimer = null;
          }
          let interimTranscript = '';
          let finalTranscript = '';
          let bestConfidence = 0.94;
          let latestAlternatives = [];
          let latestInterimIndex = -1;
          let latestUncommittedInterim = '';
          let latestInterimAlts = [];

          for (let i = event.resultIndex; i < event.results.length; i++) {
            const res = event.results[i];
            if (!res || !res[0]) continue;
            const picked = pickBestAsrAlternative(res, contextHintSet);
            const rawPart = picked.bestTranscript;
            if (!rawPart) continue;
            bestConfidence = picked.bestConfidence;

            const alreadyCommitted = committedByIndex.get(i) || '';
            const aligned = alignUncommitted(rawPart, alreadyCommitted);
            if (aligned.reset) {
              committedByIndex.delete(i);
            }
            const uncommitted = aligned.tail;

            if (res.isFinal) {
              committedByIndex.delete(i);
              if (uncommitted) {
                finalTranscript = finalTranscript ? `${finalTranscript} ${uncommitted}` : uncommitted;
                latestAlternatives = picked.alternatives;
              }
            } else if (uncommitted) {
              interimTranscript = interimTranscript ? `${interimTranscript} ${uncommitted}` : uncommitted;
              latestInterimIndex = i;
              latestUncommittedInterim = uncommitted;
              latestInterimAlts = picked.alternatives;
            }
          }

          const currentLangHint = recognition.lang.startsWith('vi') ? 'vi' : 'en';
          if (interimTranscript.trim() || finalTranscript.trim()) {
            gotResultInTurn = true;
            consecutiveFastRestarts = 0;
          }
          if (interimTranscript.trim() && typeof options.onInterim === 'function') {
            options.onInterim(interimTranscript.trim(), currentLangHint);
          }
          if (finalTranscript.trim()) {
            if (latestInterimIndex < 0) {
              pendingInterimSnapshot = null;
            }
            emitAcceptedFinal(finalTranscript.trim(), currentLangHint, bestConfidence, latestAlternatives);
          }
          // Independent check: an earlier index may finalize in the same event while a newer index is still streaming
          if (latestInterimIndex >= 0 && latestUncommittedInterim) {
            let uWords = latestUncommittedInterim.split(/\s+/).filter(Boolean);
            if (liveSegmenter) {
              // Continuous non-stop speaker: split cleanly at natural clause boundary without waiting 20s
              if (uWords.length >= 11 && Date.now() - lastClauseCommitAt >= 850) {
                const splitIdx = findNaturalClauseSplit(uWords);
                if (splitIdx > 0) {
                  const clause = uWords.slice(0, splitIdx).join(' ');
                  const prevComm = committedByIndex.get(latestInterimIndex) || '';
                  committedByIndex.set(latestInterimIndex, prevComm ? `${prevComm} ${clause}` : clause);
                  emitAcceptedFinal(clause, currentLangHint, bestConfidence, latestInterimAlts);
                  uWords = uWords.slice(splitIdx);
                }
              }
            }

            const remainingText = uWords.join(' ').trim();
            if (remainingText) {
              pendingInterimSnapshot = {
                text: remainingText,
                idx: latestInterimIndex,
                langHint: currentLangHint,
                confidence: bestConfidence,
                alternatives: latestInterimAlts
              };
            } else {
              pendingInterimSnapshot = null;
            }

            // ~1-second pause commit for meaningful complete clauses (>= 4 words)
            if (liveSegmenter && uWords.length >= 4) {
              const snapshotClause = remainingText;
              const snapshotIdx = latestInterimIndex;
              const snapshotConf = bestConfidence;
              const snapshotAlts = latestInterimAlts;
              const pauseWaitMs = DANGLING_TAIL_RE.test(snapshotClause) ? 1320 : INTERIM_PAUSE_MS;
              interimCommitTimer = setTimeout(() => {
                interimCommitTimer = null;
                if (!active || pausedForEcho || fatalError) return;
                const prevComm = committedByIndex.get(snapshotIdx) || '';
                committedByIndex.set(snapshotIdx, prevComm ? `${prevComm} ${snapshotClause}` : snapshotClause);
                if (pendingInterimSnapshot && pendingInterimSnapshot.idx === snapshotIdx && pendingInterimSnapshot.text === snapshotClause) {
                  pendingInterimSnapshot = null;
                }
                emitAcceptedFinal(snapshotClause, currentLangHint, snapshotConf, snapshotAlts);
              }, pauseWaitMs);
            }
          } else {
            pendingInterimSnapshot = null;
          }
        };

        recognition.onerror = event => {
          const code = (event && event.error) || 'unknown';
          if (code === 'no-speech' || code === 'aborted') {
            // Benign transient event while continuous listening or echo pausing
            return;
          }
          if (code === 'not-allowed' || code === 'service-not-allowed' || code === 'audio-capture') {
            fatalError = true;
            active = false;
            const msg =
              code === 'audio-capture'
                ? 'Không tìm thấy micro trên thiết bị. Hãy kiểm tra kết nối mic hoặc chuyển sang chế độ Demo.'
                : 'Trình duyệt chưa cấp quyền Micro. Hãy cho phép Micro hoặc chuyển sang chế độ Demo.';
            emitStatus('error', msg);
            if (typeof options.onError === 'function') {
              options.onError(code, msg);
            }
            return;
          }
          if (typeof options.onError === 'function') {
            options.onError(code, `Lỗi nhận dạng giọng nói (${code})`);
          }
        };

        recognition.onend = () => {
          recognition = null;
          if (!active || pausedForEcho || fatalError) {
            pendingInterimSnapshot = null;
            if (!active) emitStatus('stopped', '');
            return;
          }
          // Rescue unfinalized mid-sentence speech before Android/iOS session respawn clears timers
          if (pendingInterimSnapshot) {
            const snap = pendingInterimSnapshot;
            pendingInterimSnapshot = null;
            const snapWords = normalizeText(snap.text).split(' ').filter(Boolean);
            if (snapWords.length >= 3) {
              gotResultInTurn = true;
              emitAcceptedFinal(snap.text, snap.langHint, snap.confidence, snap.alternatives);
            }
          }
          if (!gotResultInTurn) {
            consecutiveFastRestarts++;
          } else {
            consecutiveFastRestarts = 0;
          }
          if (consecutiveFastRestarts > MAX_CONSECUTIVE_RESTARTS) {
            active = false;
            clearTimers();
            const msg = 'Tạm dừng micro do luồng nhận dạng ngắt liên tiếp nhiều lần. Hãy bấm Activate để thử lại.';
            emitStatus('error', msg);
            if (typeof options.onError === 'function') {
              options.onError('restart-cap', msg);
            }
            return;
          }
          const backoffMs = gotResultInTurn
            ? 15
            : consecutiveFastRestarts <= 1
              ? 220
              : Math.min(4000, 220 * Math.pow(2, consecutiveFastRestarts - 1));
          emitStatus(gotResultInTurn ? 'listening' : 'restarting', resolveRecognitionLang());
          clearTimers();
          restartTimer = setTimeout(() => {
            if (active && !pausedForEcho && !fatalError) {
              spawnRecognition();
            }
          }, backoffMs);
        };

        recognition.start();
      } catch (err) {
        recognition = null;
        if (typeof options.onError === 'function') {
          options.onError('start-failed', (err && err.message) || 'Không thể khởi chạy micro');
        }
      }
    }

    return {
      isSupported() {
        return Boolean(Ctor);
      },
      isActive() {
        return active;
      },
      start() {
        if (!Ctor) {
          if (typeof options.onError === 'function') {
            options.onError(
              'unsupported',
              'Trình duyệt không hỗ trợ Web Speech API. Vui lòng dùng Chrome/Edge hoặc chuyển sang chế độ Demo.'
            );
          }
          return false;
        }
        fatalError = false;
        pausedForEcho = false;
        consecutiveFastRestarts = 0;
        gotResultInTurn = false;
        active = true;
        clearTimers();
        if (recognition) {
          try {
            recognition.abort();
          } catch {
            // ignore
          }
          recognition = null;
        }
        spawnRecognition();
        return true;
      },
      stop() {
        active = false;
        pausedForEcho = false;
        clearTimers();
        committedByIndex.clear();
        pendingInterimSnapshot = null;
        if (recognition) {
          try {
            recognition.onend = null;
            recognition.abort();
          } catch {
            // ignore
          }
          recognition = null;
        }
        emitStatus('stopped', '');
      },
      setDirection(nextDir) {
        direction = nextDir || 'auto';
        if (active && !pausedForEcho && recognition) {
          try {
            recognition.stop();
          } catch {
            // onend will restart with new lang
          }
        }
      },
      setAutoLangHint(lang) {
        autoLangHint = lang === 'vi' ? 'vi-VN' : 'en-US';
      },
      setVoiceFocus(enabled) {
        voiceFocus = enabled !== false;
        if (!voiceFocus) {
          dominantLang = null;
          dominantStreak = 0;
        }
      },
      setLiveSegmenter(enabled) {
        liveSegmenter = enabled !== false;
        if (!liveSegmenter && interimCommitTimer) {
          clearTimeout(interimCommitTimer);
          interimCommitTimer = null;
        }
      },
      setContextHints(wordsArray) {
        contextHintSet = new Set(
          (Array.isArray(wordsArray) ? wordsArray : [])
            .map(w => normalizeForMatch(w))
            .filter(w => w.length >= 3)
            .slice(0, 80)
        );
      },
      pauseForEcho() {
        if (!active || pausedForEcho) return;
        pausedForEcho = true;
        clearTimers();
        emitStatus('paused-echo', 'Echo Guard');
        if (recognition) {
          try {
            recognition.abort();
          } catch {
            // ignore
          }
          recognition = null;
        }
      },
      resumeAfterEcho() {
        if (!active || !pausedForEcho) return;
        clearTimers();
        // Wait 260ms for speaker room reverb to dissipate before opening mic again
        echoResumeTimer = setTimeout(() => {
          pausedForEcho = false;
          if (active && !fatalError) {
            spawnRecognition();
          }
        }, 260);
      }
    };
  }

  // Real Expressive Neural TTS (/api/tts + WebAudio EQ), 4-Stage Phonetic Anti-Echo & Acoustic Separation
  const ttsQueue = [];
  let ttsSpeaking = false;
  let cachedVoices = [];
  let lockedVoiceCache = new Map();
  let preferredVoiceGender = 'female';
  let neuralVoiceEnabled = true;
  let maxSeparationEnabled = true;
  let speakerOutputMode = false;
  let selectedOutputDeviceId = '';
  let activeWebAudioSource = null;
  let activeWebAudioSafetyTimer = null;
  let activeTtsGainNode = null;
  let activeTtsAbort = null;
  let activePrefetchAbort = null;
  const prefetchInFlight = new Set();
  let ttsRunToken = 0;
  let separationMonitor = null;
  const neuralAudioBufferCache = new Map();
  const recentSpokenTts = [];

  function withTimeout(promise, ms) {
    let timerId = null;
    return new Promise((resolve, reject) => {
      timerId = setTimeout(() => {
        timerId = null;
        reject(new Error(`Timeout after ${ms}ms`));
      }, ms);
      Promise.resolve(promise).then(
        val => {
          if (timerId) {
            clearTimeout(timerId);
            timerId = null;
          }
          resolve(val);
        },
        err => {
          if (timerId) {
            clearTimeout(timerId);
            timerId = null;
          }
          reject(err);
        }
      );
    });
  }

  function setVoicePersona(gender) {
    const next = String(gender || '').toLowerCase() === 'male' ? 'male' : 'female';
    if (next !== preferredVoiceGender) {
      preferredVoiceGender = next;
      lockedVoiceCache.clear();
    }
  }

  function setNeuralVoiceEnabled(enabled) {
    neuralVoiceEnabled = enabled !== false;
  }

  function setMaxSeparationEnabled(enabled) {
    maxSeparationEnabled = enabled !== false;
  }

  function setOutputRouting({ deviceId = '', isSpeaker = false } = {}) {
    selectedOutputDeviceId = String(deviceId || '');
    speakerOutputMode = Boolean(isSpeaker);
    if (
      sharedAudioContext &&
      typeof sharedAudioContext.setSinkId === 'function' &&
      selectedOutputDeviceId &&
      !selectedOutputDeviceId.startsWith('fallback-') &&
      !speakerOutputMode
    ) {
      try {
        sharedAudioContext.setSinkId(selectedOutputDeviceId).catch(() => {});
      } catch {
        // Ignore unsupported setSinkId
      }
    }
  }

  function stripDiacritics(str) {
    return String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D');
  }

  function toPhoneticSkeleton(str) {
    return stripDiacritics(normalizeForMatch(str))
      .toLowerCase()
      .replace(/ph/g, 'f')
      .replace(/th/g, 't')
      .replace(/kh/g, 'k')
      .replace(/gh/g, 'g')
      .replace(/nh/g, 'n')
      .replace(/ng/g, 'n')
      .replace(/tr/g, 'ch')
      .replace(/gi/g, 'z')
      .replace(/qu/g, 'kw')
      .replace(/ck/g, 'k')
      .replace(/[^a-z0-9]/g, '')
      .replace(/(.)\1+/g, '$1');
  }

  function buildTrigrams(s) {
    const set = new Set();
    for (let i = 0; i <= s.length - 3; i++) {
      set.add(s.slice(i, i + 3));
    }
    return set;
  }

  function diceSets(setA, setB) {
    if (!setA.size || !setB.size) return 0;
    let inter = 0;
    setA.forEach(g => {
      if (setB.has(g)) inter++;
    });
    return (2 * inter) / (setA.size + setB.size);
  }

  function trigramSimilarity(a, b) {
    if (!a || !b || a.length < 5 || b.length < 5) return 0;
    const shortS = a.length <= b.length ? a : b;
    const longS = a.length <= b.length ? b : a;
    const shortGrams = buildTrigrams(shortS);
    if (longS.length <= shortS.length + 10) {
      return diceSets(shortGrams, buildTrigrams(longS));
    }
    const winLen = shortS.length + 4;
    let best = 0;
    for (let start = 0; start <= longS.length - winLen; start += 3) {
      const score = diceSets(shortGrams, buildTrigrams(longS.slice(start, start + winLen)));
      if (score > best) best = score;
    }
    return best;
  }

  function recordTtsOutput(text, active, lang) {
    const norm = normalizeForMatch(text);
    if (!norm || norm.length < 3) return;
    const now = Date.now();
    const resolvedLang =
      lang && String(lang).toLowerCase().startsWith('vi')
        ? 'vi'
        : lang && String(lang).toLowerCase().startsWith('en')
          ? 'en'
          : detectLanguage(norm);
    const asciiNorm = stripDiacritics(norm);
    const skeleton = toPhoneticSkeleton(norm);
    const tokens = norm.split(' ').filter(Boolean);
    const asciiTokens = asciiNorm.split(' ').filter(Boolean);
    const existing = recentSpokenTts.find(item => item.norm === norm);
    if (existing) {
      existing.active = Boolean(active);
      existing.lang = resolvedLang;
      existing.endedAt = active ? 0 : now;
    } else {
      recentSpokenTts.unshift({
        norm,
        lang: resolvedLang,
        asciiNorm,
        skeleton,
        tokens,
        asciiTokens,
        active: Boolean(active),
        endedAt: active ? 0 : now
      });
      if (recentSpokenTts.length > 6) recentSpokenTts.length = 6;
    }
  }

  function isLikelyTtsEcho(transcript, meta = {}) {
    const norm = normalizeForMatch(transcript);
    if (!norm || norm.length < 3) return false;
    const now = Date.now();

    for (let i = recentSpokenTts.length - 1; i >= 0; i--) {
      if (!recentSpokenTts[i].active && now - recentSpokenTts[i].endedAt > 5500) {
        recentSpokenTts.splice(i, 1);
      }
    }

    const asciiNorm = stripDiacritics(norm);
    const skeleton = toPhoneticSkeleton(norm);
    const transTokens = norm.split(' ').filter(Boolean);
    const transAsciiTokens = asciiNorm.split(' ').filter(Boolean);
    const transLang =
      meta && (meta.lang === 'vi' || meta.lang === 'en') ? meta.lang : detectLanguage(norm);
    const useMaxSep = meta && typeof meta.maxSeparation === 'boolean' ? meta.maxSeparation : maxSeparationEnabled;

    // Stage 4: Active loudspeaker low-confidence noise gate (strictly 1-word noise only, never drops 2+ word speech)
    if (
      ttsSpeaking &&
      useMaxSep &&
      meta &&
      typeof meta.confidence === 'number' &&
      meta.confidence > 0 &&
      meta.confidence < 0.55 &&
      transTokens.length <= 1
    ) {
      return true;
    }

    if (!recentSpokenTts.length) return false;

    for (let i = 0; i < recentSpokenTts.length; i++) {
      const entry = recentSpokenTts[i];
      // Stage 1: Exact / long substring match (accented OR diacritic-stripped ASCII)
      if (norm === entry.norm || asciiNorm === entry.asciiNorm) return true;
      if (
        asciiNorm.length >= 14 &&
        entry.asciiNorm.length >= 14 &&
        (entry.asciiNorm.includes(asciiNorm) || asciiNorm.includes(entry.asciiNorm))
      ) {
        return true;
      }

      // Stage 2: Same-language token & ASCII-token overlap (>= 3 tokens so short natural replies are never blocked)
      const sameLang = !entry.lang || entry.lang === transLang;
      if (sameLang && transTokens.length >= 3 && entry.tokens.length >= 2) {
        const entryAccSet = new Set(entry.tokens);
        const entryAscSet = new Set(entry.asciiTokens);
        let accMatches = 0;
        let ascMatches = 0;
        for (let k = 0; k < transTokens.length; k++) {
          if (entryAccSet.has(transTokens[k])) accMatches++;
        }
        for (let k = 0; k < transAsciiTokens.length; k++) {
          if (entryAscSet.has(transAsciiTokens[k])) ascMatches++;
        }
        const ratio = Math.max(accMatches / transTokens.length, ascMatches / Math.max(1, transAsciiTokens.length));
        if (ratio >= (entry.active ? 0.68 : 0.78)) {
          return true;
        }
      }

      // Stage 3: Cross-language phonetic skeleton 3-gram similarity (catches EN ASR hearing VI speaker bleed)
      if (useMaxSep && skeleton.length >= 14 && entry.skeleton.length >= 14) {
        const inRecentTail = entry.active || now - entry.endedAt <= 3200;
        if (inRecentTail) {
          const sim = trigramSimilarity(skeleton, entry.skeleton);
          if (sim >= (entry.active ? 0.66 : 0.76)) {
            return true;
          }
        }
      }
    }
    return false;
  }

  async function startAcousticSeparation(opts = {}) {
    if (!maxSeparationEnabled) return { active: false };
    // Avoid opening a competing 2nd getUserMedia mic stream while Web Speech Recognition is recording (prevents mobile audio stutter/lag)
    const avoidDualMic = opts.avoidDualMic !== false;
    if (avoidDualMic) {
      return { active: true, mode: 'output-eq-only' };
    }
    if (separationMonitor) return { active: true };
    const ctx = ensureSharedAudioContext();
    const nav = typeof navigator !== 'undefined' ? navigator : null;
    if (
      !ctx ||
      typeof ctx.createMediaStreamSource !== 'function' ||
      typeof ctx.createAnalyser !== 'function' ||
      typeof ctx.createGain !== 'function' ||
      !nav ||
      !nav.mediaDevices ||
      typeof nav.mediaDevices.getUserMedia !== 'function'
    ) {
      return { active: false };
    }

    let stream = null;
    try {
      try {
        stream = await nav.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: false,
            voiceIsolation: true,
            channelCount: 1
          }
        });
      } catch {
        stream = await nav.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: false
          }
        });
      }
      const sourceNode = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      if (typeof ctx.createBiquadFilter === 'function') {
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 120;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 3600;
        sourceNode.connect(hp);
        hp.connect(lp);
        lp.connect(analyser);
      } else {
        sourceNode.connect(analyser);
      }
      separationMonitor = {
        stream,
        sourceNode,
        analyser,
        timeData: typeof Uint8Array !== 'undefined' ? new Uint8Array(analyser.fftSize) : null
      };
      return { active: true };
    } catch {
      if (stream && typeof stream.getTracks === 'function') {
        stream.getTracks().forEach(t => {
          try {
            t.stop();
          } catch {
            // ignore
          }
        });
      }
      return { active: false };
    }
  }

  function stopAcousticSeparation() {
    if (!separationMonitor) return;
    const mon = separationMonitor;
    separationMonitor = null;
    try {
      if (mon.sourceNode && typeof mon.sourceNode.disconnect === 'function') mon.sourceNode.disconnect();
    } catch {
      // ignore
    }
    try {
      if (mon.stream && typeof mon.stream.getTracks === 'function') {
        mon.stream.getTracks().forEach(t => t.stop());
      }
    } catch {
      // ignore
    }
  }

  function sampleMicVoiceEnergy() {
    if (!separationMonitor || !separationMonitor.analyser || !separationMonitor.timeData) return 0;
    try {
      const buf = separationMonitor.timeData;
      separationMonitor.analyser.getByteTimeDomainData(buf);
      let sumSq = 0;
      for (let i = 0; i < buf.length; i++) {
        const v = (buf[i] - 128) / 128;
        sumSq += v * v;
      }
      const rms = Math.sqrt(sumSq / buf.length);
      // Dynamically micro-duck TTS volume when primary human voice is actively talking loudly
      if (activeTtsGainNode && sharedAudioContext && maxSeparationEnabled) {
        const targetGain = rms > 0.035 ? 0.72 : 1.0;
        if (typeof activeTtsGainNode.gain.setTargetAtTime === 'function') {
          activeTtsGainNode.gain.setTargetAtTime(targetGain, sharedAudioContext.currentTime || 0, 0.08);
        } else {
          activeTtsGainNode.gain.value = targetGain;
        }
      }
      return rms;
    } catch {
      return 0;
    }
  }

  function isSpeechSynthesisSupported() {
    return (
      typeof globalScope !== 'undefined' &&
      'speechSynthesis' in globalScope &&
      typeof globalScope.SpeechSynthesisUtterance === 'function'
    );
  }

  function loadVoices(force = false) {
    if (!isSpeechSynthesisSupported()) return [];
    if (!force && cachedVoices.length > 0) return cachedVoices;
    try {
      const v = globalScope.speechSynthesis.getVoices();
      if (Array.isArray(v) && v.length > 0) {
        if (v.length !== cachedVoices.length) {
          lockedVoiceCache.clear();
        }
        cachedVoices = v;
      }
    } catch {
      // ignore
    }
    return cachedVoices;
  }

  if (isSpeechSynthesisSupported() && typeof globalScope.speechSynthesis.addEventListener === 'function') {
    globalScope.speechSynthesis.addEventListener('voiceschanged', () => loadVoices(true));
    loadVoices(true);
  }

  function getBestVoice(lang) {
    const voices = loadVoices();
    if (!voices.length) return null;
    const isVi = String(lang || '').toLowerCase().startsWith('vi');
    const targetPrefix = isVi ? 'vi' : 'en';
    const preferredLocale = isVi ? 'vi-vn' : 'en-us';
    const cacheKey = `${targetPrefix}:${preferredVoiceGender}`;

    if (lockedVoiceCache.has(cacheKey)) {
      const locked = lockedVoiceCache.get(cacheKey);
      if (voices.includes(locked)) return locked;
      lockedVoiceCache.delete(cacheKey);
    }

    const matching = voices.filter(v => String(v.lang || '').toLowerCase().startsWith(targetPrefix));
    if (!matching.length) return null;

    const femaleHints = /(hoaimy|linh|mai|lan|ava|jenny|aria|samantha|allison|siri|female|woman)/i;
    const maleHints = /(namminh|minh|an\b|andrew|guy|daniel|alex|david|male|man)/i;

    const scoreVoice = voice => {
      const name = String(voice.name || '').toLowerCase();
      const vLang = String(voice.lang || '').toLowerCase();
      let score = 0;
      if (vLang === preferredLocale) score += 22;
      if (name.includes('natural') || name.includes('neural') || name.includes('premium') || name.includes('enhanced')) {
        score += 24;
      }
      if (name.includes('hoaimy') || name.includes('namminh') || name.includes('ava') || name.includes('andrew')) {
        score += 18;
      }
      if (name.includes('google') || name.includes('microsoft') || name.includes('siri') || name.includes('linh') || name.includes('jenny') || name.includes('aria')) {
        score += 12;
      }
      if (preferredVoiceGender === 'male') {
        if (maleHints.test(name)) score += 16;
        if (femaleHints.test(name)) score -= 6;
      } else {
        if (femaleHints.test(name)) score += 16;
        if (maleHints.test(name)) score -= 6;
      }
      if (name.includes('compact') || name.includes('espeak') || name.includes('novelty')) score -= 14;
      if (voice.localService) score += 2;
      if (voice.default) score += 2;
      return score;
    };

    matching.sort((a, b) => scoreVoice(b) - scoreVoice(a));
    const chosen = matching[0];
    lockedVoiceCache.set(cacheKey, chosen);
    return chosen;
  }

  function resolvePlaybackRate(rate, pendingCount) {
    if (rate === 'auto') {
      if (pendingCount >= 5) return 1.45;
      if (pendingCount === 4) return 1.38;
      if (pendingCount === 3) return 1.3;
      if (pendingCount === 2) return 1.2;
      return 1.18;
    }
    const parsed = Number(rate);
    if (Number.isFinite(parsed) && parsed >= 0.6 && parsed <= 2.0) {
      return parsed;
    }
    return 1.18;
  }

  function ensureSharedAudioContext() {
    const AudioCtx =
      typeof globalScope !== 'undefined' && (globalScope.AudioContext || globalScope.webkitAudioContext);
    if (!AudioCtx) return null;
    try {
      if (!sharedAudioContext || sharedAudioContext.state === 'closed') {
        sharedAudioContext = new AudioCtx();
      }
      return sharedAudioContext;
    } catch {
      return null;
    }
  }

  function unlockAudioForSession() {
    const ctx = ensureSharedAudioContext();
    if (!ctx) return false;
    try {
      if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        ctx.resume().catch(() => {});
      }
      if (typeof ctx.createBuffer === 'function' && typeof ctx.createBufferSource === 'function') {
        const silentBuf = ctx.createBuffer(1, 1, 22050);
        const src = ctx.createBufferSource();
        src.buffer = silentBuf;
        src.connect(ctx.destination);
        src.start(0);
      }
      return true;
    } catch {
      return false;
    }
  }

  function canUseNeuralWebAudio() {
    if (!neuralVoiceEnabled) return false;
    if (typeof fetch !== 'function' || typeof globalScope === 'undefined') return false;
    const loc = globalScope.location;
    if (!loc || (loc.protocol !== 'http:' && loc.protocol !== 'https:')) return false;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
    const ctx = ensureSharedAudioContext();
    return Boolean(ctx && typeof ctx.decodeAudioData === 'function' && typeof ctx.createBufferSource === 'function');
  }

  function speakViaSpeechSynthesis(job, targetLang, effectiveRate, myRunToken) {
    const shortLang = targetLang.startsWith('vi') ? 'vi' : 'en';
    if (!isSpeechSynthesisSupported()) {
      recordTtsOutput(job.text, true, shortLang);
      if (typeof job.onStart === 'function') job.onStart(effectiveRate);
      setTimeout(() => {
        recordTtsOutput(job.text, false, shortLang);
        if (myRunToken !== ttsRunToken) return;
        ttsSpeaking = false;
        if (typeof job.onEnd === 'function') job.onEnd();
        processTtsQueue();
      }, 900);
      return;
    }

    const utterance = new globalScope.SpeechSynthesisUtterance(job.text);
    utterance.lang = targetLang;
    utterance.rate = effectiveRate;
    utterance.pitch = /\?\s*$/.test(job.text) ? 1.05 : 1.01;
    const bestVoice = getBestVoice(targetLang);
    if (bestVoice) utterance.voice = bestVoice;

    let finished = false;
    let safetyTimer = null;

    const complete = () => {
      if (finished) return;
      finished = true;
      if (safetyTimer) clearTimeout(safetyTimer);
      recordTtsOutput(job.text, false, shortLang);
      if (myRunToken !== ttsRunToken) return;
      ttsSpeaking = false;
      if (typeof job.onEnd === 'function') job.onEnd();
      processTtsQueue();
    };

    utterance.onstart = () => {
      recordTtsOutput(job.text, true, shortLang);
      if (typeof job.onStart === 'function') job.onStart(effectiveRate);
    };
    utterance.onend = complete;
    utterance.onerror = complete;

    // Fallback safety timer in case a browser swallows onend
    const approxMs = Math.min(20000, Math.max(3500, Math.round((job.text.length * 105) / Math.max(0.8, effectiveRate))));
    safetyTimer = setTimeout(complete, approxMs);

    try {
      if (job.interrupt) {
        globalScope.speechSynthesis.cancel();
      }
      globalScope.speechSynthesis.speak(utterance);
    } catch {
      complete();
    }
  }

  function prefetchQueuedNeuralAudio() {
    if (!ttsQueue.length || !canUseNeuralWebAudio()) return;
    const ctx = ensureSharedAudioContext();
    if (!ctx || typeof ctx.decodeAudioData !== 'function') return;

    const nextJob = ttsQueue[0];
    if (!nextJob || !nextJob.text) return;
    const shortLang = String(nextJob.lang || '').toLowerCase().startsWith('vi') ? 'vi' : 'en';
    const nextRate = resolvePlaybackRate(nextJob.rate, ttsQueue.length);
    const expressiveText = enhanceProsodyText(nextJob.text, shortLang) || nextJob.text;
    const cacheKey = `${shortLang}:${preferredVoiceGender}:${Math.round(nextRate * 20)}:${expressiveText}`;
    if (neuralAudioBufferCache.has(cacheKey) || prefetchInFlight.has(cacheKey)) return;

    prefetchInFlight.add(cacheKey);
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    activePrefetchAbort = controller;
    const fetchTimer = controller ? setTimeout(() => controller.abort(), 2800) : null;

    (async () => {
      try {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller ? controller.signal : undefined,
          body: JSON.stringify({
            text: expressiveText,
            lang: shortLang,
            gender: preferredVoiceGender,
            rate: nextRate
          })
        });
        if (!res || !res.ok) return;
        const upstream = (res.headers && typeof res.headers.get === 'function' && res.headers.get('x-earflow-tts-upstream')) || '';
        const rawBuf = await res.arrayBuffer();
        if (!rawBuf || rawBuf.byteLength < 300) return;
        const decoded = await withTimeout(ctx.decodeAudioData(rawBuf.slice(0)), 2200);
        neuralAudioBufferCache.set(cacheKey, { buffer: decoded, rateBaked: upstream === 'edge-neural' });
        if (neuralAudioBufferCache.size > 24) {
          const firstKey = neuralAudioBufferCache.keys().next().value;
          if (firstKey) neuralAudioBufferCache.delete(firstKey);
        }
      } catch {
        // Non-fatal prefetch miss; speakViaNeuralWebAudio will fetch on demand
      } finally {
        if (fetchTimer) clearTimeout(fetchTimer);
        if (activePrefetchAbort === controller) activePrefetchAbort = null;
        prefetchInFlight.delete(cacheKey);
      }
    })();
  }

  async function speakViaNeuralWebAudio(job, targetLang, effectiveRate, myRunToken) {
    const ctx = ensureSharedAudioContext();
    if (!ctx || typeof ctx.decodeAudioData !== 'function' || typeof ctx.createBufferSource !== 'function') {
      speakViaSpeechSynthesis(job, targetLang, effectiveRate, myRunToken);
      return;
    }

    const shortLang = targetLang.startsWith('vi') ? 'vi' : 'en';
    const expressiveText = enhanceProsodyText(job.text, shortLang) || job.text;
    const cacheKey = `${shortLang}:${preferredVoiceGender}:${Math.round(effectiveRate * 20)}:${expressiveText}`;

    let cachedAudio = neuralAudioBufferCache.get(cacheKey) || null;
    let fetchTimeoutId = null;

    if (!cachedAudio) {
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      activeTtsAbort = controller;
      fetchTimeoutId = controller ? setTimeout(() => controller.abort(), 2800) : null;
      try {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller ? controller.signal : undefined,
          body: JSON.stringify({
            text: expressiveText,
            lang: shortLang,
            gender: preferredVoiceGender,
            rate: effectiveRate
          })
        });
        if (!res || !res.ok) {
          throw new Error(`TTS HTTP ${res ? res.status : 'error'}`);
        }
        const upstream = (res.headers && typeof res.headers.get === 'function' && res.headers.get('x-earflow-tts-upstream')) || '';
        const rawBuf = await res.arrayBuffer();
        if (!rawBuf || rawBuf.byteLength < 300) {
          throw new Error('Empty TTS audio buffer');
        }
        if (myRunToken !== ttsRunToken) return;
        const decoded = await withTimeout(ctx.decodeAudioData(rawBuf.slice(0)), 2200);
        cachedAudio = { buffer: decoded, rateBaked: upstream === 'edge-neural' };
        neuralAudioBufferCache.set(cacheKey, cachedAudio);
        if (neuralAudioBufferCache.size > 24) {
          const firstKey = neuralAudioBufferCache.keys().next().value;
          if (firstKey) neuralAudioBufferCache.delete(firstKey);
        }
      } catch {
        if (fetchTimeoutId) clearTimeout(fetchTimeoutId);
        if (activeTtsAbort === controller) activeTtsAbort = null;
        if (myRunToken !== ttsRunToken) return;
        // Seamless instant fallback to locked speechSynthesis voice
        speakViaSpeechSynthesis(job, targetLang, effectiveRate, myRunToken);
        return;
      } finally {
        if (fetchTimeoutId) clearTimeout(fetchTimeoutId);
        if (activeTtsAbort === controller) activeTtsAbort = null;
      }
    }

    if (myRunToken !== ttsRunToken) return;

    try {
      if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        await withTimeout(ctx.resume(), 800).catch(() => {});
      }
      if (myRunToken !== ttsRunToken) return;

      const source = ctx.createBufferSource();
      source.buffer = cachedAudio.buffer;
      const catchUpBoost = ttsQueue.length >= 1 ? Math.min(1.22, 1 + ttsQueue.length * 0.05) : 1.0;
      const playRate = cachedAudio.rateBaked
        ? catchUpBoost
        : Math.max(0.85, Math.min(1.45, effectiveRate * (ttsQueue.length >= 2 ? 1.06 : 1.0)));
      source.playbackRate.value = playRate;

      // Anti-chassis-bleed acoustic separation & warm headphone mastering chain
      let gainNode = null;
      if (typeof ctx.createBiquadFilter === 'function' && typeof ctx.createGain === 'function') {
        const highpass = ctx.createBiquadFilter();
        highpass.type = 'highpass';
        highpass.frequency.value = maxSeparationEnabled && speakerOutputMode ? 190 : 90;
        const lowpass = ctx.createBiquadFilter();
        lowpass.type = 'lowpass';
        lowpass.frequency.value = maxSeparationEnabled && speakerOutputMode ? 6200 : 11000;
        const presence = ctx.createBiquadFilter();
        presence.type = 'peaking';
        presence.frequency.value = 2750;
        presence.Q.value = 1.0;
        presence.gain.value = 2.2;
        gainNode = ctx.createGain();
        gainNode.gain.value = 1.0;
        activeTtsGainNode = gainNode;
        source.connect(highpass);
        highpass.connect(lowpass);
        lowpass.connect(presence);
        presence.connect(gainNode);
        gainNode.connect(ctx.destination);
      } else {
        source.connect(ctx.destination);
      }

      activeWebAudioSource = source;
      let finished = false;
      let safetyTimer = null;
      const complete = () => {
        if (finished) return;
        finished = true;
        if (safetyTimer) {
          clearTimeout(safetyTimer);
          if (activeWebAudioSafetyTimer === safetyTimer) activeWebAudioSafetyTimer = null;
          safetyTimer = null;
        }
        if (activeWebAudioSource === source) activeWebAudioSource = null;
        if (activeTtsGainNode === gainNode) activeTtsGainNode = null;
        recordTtsOutput(job.text, false, shortLang);
        if (myRunToken !== ttsRunToken) return;
        ttsSpeaking = false;
        if (typeof job.onEnd === 'function') job.onEnd();
        processTtsQueue();
      };

      const rawDurSec = cachedAudio && cachedAudio.buffer && Number.isFinite(cachedAudio.buffer.duration)
        ? cachedAudio.buffer.duration
        : 3;
      const safetyMs = Math.min(22000, Math.max(2500, Math.round((rawDurSec * 1000) / Math.max(0.7, playRate)) + 1200));
      safetyTimer = setTimeout(complete, safetyMs);
      activeWebAudioSafetyTimer = safetyTimer;

      source.onended = complete;
      recordTtsOutput(job.text, true, shortLang);
      if (typeof job.onStart === 'function') job.onStart(effectiveRate * catchUpBoost);
      source.start(0);
      if (ttsQueue.length > 0) {
        prefetchQueuedNeuralAudio();
      }
    } catch {
      if (myRunToken !== ttsRunToken) return;
      speakViaSpeechSynthesis(job, targetLang, effectiveRate, myRunToken);
    }
  }

  function processTtsQueue() {
    if (ttsSpeaking || ttsQueue.length === 0) return;

    // Never drop sentences during rapid talks; only guard extreme runaway backlog (> 30 sentences)
    if (ttsQueue.length > 30) {
      ttsQueue.splice(0, ttsQueue.length - 30);
    }

    const job = ttsQueue.shift();
    const pendingTotal = ttsQueue.length + 1;
    const effectiveRate = resolvePlaybackRate(job.rate, pendingTotal);
    const targetLang = String(job.lang || '').toLowerCase().startsWith('vi') ? 'vi-VN' : 'en-US';
    const myRunToken = ttsRunToken;

    ttsSpeaking = true;

    if (canUseNeuralWebAudio()) {
      speakViaNeuralWebAudio(job, targetLang, effectiveRate, myRunToken);
      return;
    }

    speakViaSpeechSynthesis(job, targetLang, effectiveRate, myRunToken);
  }

  function stopActivePlaybackOnly() {
    ttsRunToken++;
    if (activeWebAudioSafetyTimer) {
      clearTimeout(activeWebAudioSafetyTimer);
      activeWebAudioSafetyTimer = null;
    }
    if (activeTtsAbort) {
      try {
        activeTtsAbort.abort();
      } catch {
        // ignore
      }
      activeTtsAbort = null;
    }
    if (activePrefetchAbort) {
      try {
        activePrefetchAbort.abort();
      } catch {
        // ignore
      }
      activePrefetchAbort = null;
    }
    if (activeWebAudioSource) {
      try {
        activeWebAudioSource.onended = null;
        activeWebAudioSource.stop();
      } catch {
        // ignore
      }
      activeWebAudioSource = null;
    }
    if (isSpeechSynthesisSupported()) {
      try {
        globalScope.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }

  function speakText(text, lang = 'vi', rate = 'auto', onStart, onEnd, options = {}) {
    const clean = normalizeText(text).replace(/^\[[^\]]+\]\s*/, '').trim();
    if (!clean) {
      if (typeof onEnd === 'function') onEnd();
      return { queued: 0, rate: 1.0 };
    }

    if (options && options.interrupt) {
      ttsQueue.length = 0;
      ttsSpeaking = false;
      stopActivePlaybackOnly();
    }

    ttsQueue.push({
      text: clean,
      lang,
      rate,
      onStart,
      onEnd,
      interrupt: Boolean(options && options.interrupt)
    });

    const queueDepth = ttsQueue.length + (ttsSpeaking ? 1 : 0);
    const previewRate = resolvePlaybackRate(rate, queueDepth);
    processTtsQueue();
    return { queued: queueDepth, rate: previewRate };
  }

  function stopSpeaking() {
    ttsQueue.length = 0;
    ttsSpeaking = false;
    stopActivePlaybackOnly();
  }

  function getTtsQueueLength() {
    return ttsQueue.length + (ttsSpeaking ? 1 : 0);
  }

  // ===== Auto-Device-Permissions Bootstrap & Real Audio Device Enumeration =====
  let wakeLockSentinel = null;
  let sharedAudioContext = null;
  let lastMicGrantState = null;
  let lastStoragePersisted = null;

  const SPEAKER_RE = /\b(speaker(?:s|phone)?|loudspeaker|loa|built-in output|internal speaker|phone speaker)\b/i;
  const BLUETOOTH_RE = /(bluetooth|airpods|buds|headset|wireless)/i;

  function isSpeakerOutput(deviceName) {
    return SPEAKER_RE.test(String(deviceName || '').trim());
  }

  function isWakeLockActive() {
    return Boolean(wakeLockSentinel && !wakeLockSentinel.released);
  }

  async function acquireWakeLock() {
    const nav = typeof navigator !== 'undefined' ? navigator : null;
    if (!nav || !nav.wakeLock || typeof nav.wakeLock.request !== 'function') {
      return false;
    }
    if (isWakeLockActive()) return true;
    try {
      const sentinel = await nav.wakeLock.request('screen');
      wakeLockSentinel = sentinel;
      if (sentinel && typeof sentinel.addEventListener === 'function') {
        sentinel.addEventListener('release', () => {
          if (wakeLockSentinel === sentinel) {
            wakeLockSentinel = null;
          }
        });
      }
      return true;
    } catch {
      wakeLockSentinel = null;
      return false;
    }
  }

  async function releaseWakeLock() {
    if (!wakeLockSentinel) return false;
    const current = wakeLockSentinel;
    wakeLockSentinel = null;
    try {
      if (!current.released && typeof current.release === 'function') {
        await current.release();
      }
      return true;
    } catch {
      return false;
    }
  }

  async function enumerateAudioDevices() {
    const nav = typeof navigator !== 'undefined' ? navigator : null;
    if (!nav || !nav.mediaDevices || typeof nav.mediaDevices.enumerateDevices !== 'function') {
      return { supported: false, audioInputs: [], audioOutputs: [], hasRealDevices: false };
    }

    try {
      const rawDevices = await nav.mediaDevices.enumerateDevices();
      const list = Array.isArray(rawDevices) ? rawDevices : [];
      const audioInputs = [];
      const audioOutputs = [];
      let realCount = 0;

      list.forEach((dev, idx) => {
        if (!dev || (dev.kind !== 'audioinput' && dev.kind !== 'audiooutput')) return;
        const rawLabel = String(dev.label || '').trim();
        const rawId = String(dev.deviceId || '').trim();
        const isGenericId = !rawId || rawId === 'default' || rawId === 'communications';
        const isReal = Boolean(rawLabel) || !isGenericId;
        if (isReal) realCount++;

        const isBluetooth = BLUETOOTH_RE.test(rawLabel);
        const tag = isBluetooth ? 'BLUETOOTH' : isReal ? 'REAL DEVICE' : 'FALLBACK';
        const fallbackLabel =
          dev.kind === 'audiooutput'
            ? rawId === 'default'
              ? 'Default audio output'
              : `Audio output ${audioOutputs.length + 1}`
            : rawId === 'default'
              ? 'Default microphone'
              : `Microphone ${audioInputs.length + 1}`;

        const mapped = {
          deviceId: rawId || `${dev.kind}-${idx}`,
          groupId: String(dev.groupId || ''),
          kind: dev.kind,
          label: rawLabel || fallbackLabel,
          hasLabel: Boolean(rawLabel),
          isReal,
          isBluetooth,
          isSpeaker: dev.kind === 'audiooutput' ? isSpeakerOutput(rawLabel || fallbackLabel) : false,
          tag
        };

        if (dev.kind === 'audioinput') {
          audioInputs.push(mapped);
        } else {
          audioOutputs.push(mapped);
        }
      });

      const realOutputs = audioOutputs.filter(d => d.isReal);
      const hasRealDevices = realCount > 0 && realOutputs.some(d => d.hasLabel);

      return {
        supported: true,
        audioInputs,
        audioOutputs: hasRealDevices ? realOutputs : [],
        hasRealDevices
      };
    } catch {
      return { supported: true, audioInputs: [], audioOutputs: [], hasRealDevices: false };
    }
  }

  async function safeQueryPermission(name) {
    const nav = typeof navigator !== 'undefined' ? navigator : null;
    if (!nav || !nav.permissions || typeof nav.permissions.query !== 'function') {
      return null;
    }
    try {
      const status = await nav.permissions.query({ name });
      return status || null;
    } catch {
      return null;
    }
  }

  function normalizePermState(rawState) {
    if (rawState === 'granted') return 'granted';
    if (rawState === 'denied') return 'denied';
    if (rawState === 'prompt' || rawState === 'default') return 'prompt';
    return 'unsupported';
  }

  async function queryAllDevicePermissions() {
    const nav = typeof navigator !== 'undefined' ? navigator : null;

    // 1. Microphone
    let micState = 'unsupported';
    let micDetail = 'Trình duyệt không hỗ trợ ghi âm Micro';
    const hasGetUserMedia = Boolean(nav && nav.mediaDevices && typeof nav.mediaDevices.getUserMedia === 'function');
    if (hasGetUserMedia) {
      const micStatus = await safeQueryPermission('microphone');
      if (micStatus && micStatus.state) {
        micState = normalizePermState(micStatus.state);
      } else if (lastMicGrantState) {
        micState = lastMicGrantState;
      } else {
        micState = 'prompt';
      }
      micDetail =
        micState === 'granted'
          ? 'Đã cấp quyền thu âm trực tiếp'
          : micState === 'denied'
            ? 'Đang bị chặn — mở cài đặt trình duyệt để cấp lại'
            : 'Chờ cấp quyền khi kích hoạt Mic thật';
    }

    // 2. Audio Devices Enumeration
    const devScan = await enumerateAudioDevices();
    let devicesState = 'unsupported';
    let devicesDetail = 'Trình duyệt không hỗ trợ liệt kê thiết bị âm thanh';
    if (devScan.supported) {
      if (devScan.hasRealDevices) {
        devicesState = 'granted';
        devicesDetail = `Đã nhận ${devScan.audioOutputs.length} đầu ra & ${devScan.audioInputs.length} micro thật`;
      } else if (micState === 'denied') {
        devicesState = 'denied';
        devicesDetail = 'Cần quyền Micro để đọc tên thiết bị Bluetooth thật';
      } else {
        devicesState = 'prompt';
        devicesDetail = 'Dùng danh sách mặc định đến khi cấp quyền Micro';
      }
    }

    // 3. Screen Wake Lock
    let wakeState = 'unsupported';
    let wakeDetail = 'Trình duyệt không hỗ trợ Screen Wake Lock';
    if (nav && nav.wakeLock && typeof nav.wakeLock.request === 'function') {
      if (isWakeLockActive()) {
        wakeState = 'granted';
        wakeDetail = 'Đang giữ màn hình luôn sáng trong phiên dịch';
      } else {
        const wakeStatus = await safeQueryPermission('screen-wake-lock');
        if (wakeStatus && wakeStatus.state) {
          wakeState = normalizePermState(wakeStatus.state);
        } else {
          wakeState = 'prompt';
        }
        wakeDetail =
          wakeState === 'granted'
            ? 'Sẵn sàng giữ màn hình sáng khi dịch liên tục'
            : wakeState === 'denied'
              ? 'Hệ thống đang chặn giữ sáng màn hình'
              : 'Tự kích hoạt giữ sáng khi bấm Cấp quyền hoặc dịch';
      }
    }

    // 4. Persistent Storage
    let storageState = 'unsupported';
    let storageDetail = 'Trình duyệt dùng bộ nhớ cục bộ tiêu chuẩn';
    if (nav && nav.storage && typeof nav.storage.persisted === 'function') {
      let persisted = false;
      try {
        persisted = Boolean(await nav.storage.persisted());
      } catch {
        persisted = Boolean(lastStoragePersisted);
      }
      if (persisted || lastStoragePersisted === true) {
        storageState = 'granted';
        storageDetail = 'Kho từ vựng & lịch sử được bảo vệ khỏi tự xóa';
      } else {
        const storageStatus = await safeQueryPermission('persistent-storage');
        storageState = storageStatus && storageStatus.state ? normalizePermState(storageStatus.state) : 'prompt';
        storageDetail =
          storageState === 'denied'
            ? 'Trình duyệt từ chối lưu trữ bền vững'
            : 'Chưa khóa bền vững — có thể xin lưu trữ ưu tiên';
      }
    }

    // 5. System Notifications
    let notifState = 'unsupported';
    let notifDetail = 'Trình duyệt không hỗ trợ thông báo hệ thống';
    if (typeof globalScope !== 'undefined' && 'Notification' in globalScope && globalScope.Notification) {
      const rawNotif = globalScope.Notification.permission;
      notifState = normalizePermState(rawNotif);
      if (notifState === 'prompt') {
        const notifStatus = await safeQueryPermission('notifications');
        if (notifStatus && notifStatus.state) {
          notifState = normalizePermState(notifStatus.state);
        }
      }
      notifDetail =
        notifState === 'granted'
          ? 'Đã bật thông báo trạng thái phiên dịch'
          : notifState === 'denied'
            ? 'Đã tắt thông báo (EarFlow vẫn dùng toast trong app)'
            : 'Tùy chọn — bật để nhận nhắc nhở khi thu nhỏ tab';
    }

    return {
      microphone: { key: 'microphone', state: micState, label: 'Microphone', detail: micDetail },
      devices: { key: 'devices', state: devicesState, label: 'Thiết bị âm thanh', detail: devicesDetail },
      wakeLock: { key: 'wakeLock', state: wakeState, label: 'Giữ sáng màn hình', detail: wakeDetail },
      storage: { key: 'storage', state: storageState, label: 'Lưu trữ bền vững', detail: storageDetail },
      notifications: { key: 'notifications', state: notifState, label: 'Thông báo hệ thống', detail: notifDetail }
    };
  }

  async function attachPermissionListeners(onChange) {
    if (typeof onChange !== 'function') return [];
    const names = ['microphone', 'notifications', 'persistent-storage', 'screen-wake-lock'];
    const attached = [];
    for (let i = 0; i < names.length; i++) {
      const status = await safeQueryPermission(names[i]);
      if (status) {
        try {
          status.onchange = () => onChange(names[i], status.state);
          attached.push(status);
        } catch {
          // Ignore read-only permission status implementations
        }
      }
    }
    return attached;
  }

  async function requestAllDevicePermissions({ captureProfile = 'clean', forceEchoCancel = false } = {}) {
    const nav = typeof navigator !== 'undefined' ? navigator : null;
    let audioInputs = [];
    let audioOutputs = [];
    let hasRealDevices = false;
    let audioContextState = 'unsupported';
    let wakeLockActive = isWakeLockActive();

    // Step 1: Microphone + Capture Profile -> enumerateAudioDevices() -> stop all tracks immediately
    if (nav && nav.mediaDevices && typeof nav.mediaDevices.getUserMedia === 'function') {
      let stream = null;
      try {
        try {
          stream = await nav.mediaDevices.getUserMedia({
            audio: {
              echoCancellation: true,
              noiseSuppression: captureProfile === 'clean',
              autoGainControl: false,
              channelCount: 1
            }
          });
        } catch (err) {
          if (err && (err.name === 'OverconstrainedError' || err.name === 'TypeError' || err.name === 'NotSupportedError')) {
            stream = await nav.mediaDevices.getUserMedia({ audio: true });
          } else {
            throw err;
          }
        }
        lastMicGrantState = 'granted';
        const scanned = await enumerateAudioDevices();
        audioInputs = scanned.audioInputs;
        audioOutputs = scanned.audioOutputs;
        hasRealDevices = scanned.hasRealDevices;
      } catch (err) {
        if (err && (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError')) {
          lastMicGrantState = 'denied';
        }
        const scanned = await enumerateAudioDevices();
        audioInputs = scanned.audioInputs;
        audioOutputs = scanned.audioOutputs;
        hasRealDevices = scanned.hasRealDevices;
      } finally {
        if (stream && typeof stream.getTracks === 'function') {
          stream.getTracks().forEach(track => {
            try {
              track.stop();
            } catch {
              // ignore
            }
          });
        }
      }
    } else {
      const scanned = await enumerateAudioDevices();
      audioInputs = scanned.audioInputs;
      audioOutputs = scanned.audioOutputs;
      hasRealDevices = scanned.hasRealDevices;
    }

    // Step 2: AudioContext + TTS voices warm-up
    try {
      const AudioCtx =
        typeof globalScope !== 'undefined' && (globalScope.AudioContext || globalScope.webkitAudioContext);
      if (AudioCtx) {
        if (!sharedAudioContext || sharedAudioContext.state === 'closed') {
          sharedAudioContext = new AudioCtx();
        }
        if (sharedAudioContext.state === 'suspended' && typeof sharedAudioContext.resume === 'function') {
          await sharedAudioContext.resume();
        }
        audioContextState = sharedAudioContext.state || 'running';
      }
      loadVoices(true);
    } catch {
      audioContextState = 'error';
    }

    // Step 3: Screen Wake Lock
    try {
      wakeLockActive = await acquireWakeLock();
    } catch {
      wakeLockActive = false;
    }

    // Step 4: System Notifications
    try {
      if (
        typeof globalScope !== 'undefined' &&
        'Notification' in globalScope &&
        globalScope.Notification &&
        globalScope.Notification.permission === 'default' &&
        typeof globalScope.Notification.requestPermission === 'function'
      ) {
        await globalScope.Notification.requestPermission();
      }
    } catch {
      // Ignore notification prompt blocks
    }

    // Step 5: Persistent Storage
    try {
      if (nav && nav.storage && typeof nav.storage.persist === 'function') {
        lastStoragePersisted = Boolean(await nav.storage.persist());
      }
    } catch {
      // Ignore storage persistence errors
    }

    const permissions = await queryAllDevicePermissions();
    const entries = Object.values(permissions);
    const grantedCount = entries.filter(item => item.state === 'granted').length;
    const deniedLabels = entries.filter(item => item.state === 'denied').map(item => item.label);
    const summary =
      deniedLabels.length > 0
        ? `Đã cấp ${grantedCount}/${entries.length} quyền · Đang chặn: ${deniedLabels.join(', ')}`
        : `Đã cấp ${grantedCount}/${entries.length} quyền thiết bị sẵn sàng`;

    return {
      permissions,
      audioInputs,
      audioOutputs,
      hasRealDevices,
      wakeLockActive,
      audioContextState,
      summary
    };
  }

  const EarFlowEngine = {
    FALLBACK_VOCAB_ENTRIES,
    DEMO_SCENARIOS,
    detectLanguage,
    findGlossaryHits,
    translateSegment,
    createSpeechListener,
    isSpeechRecognitionSupported,
    isSpeechSynthesisSupported,
    getBestVoice,
    speakText,
    stopSpeaking,
    getTtsQueueLength,
    enhanceProsodyText,
    predictContextualWords,
    isLikelyTtsEcho,
    unlockAudioForSession,
    setVoicePersona,
    setNeuralVoiceEnabled,
    setMaxSeparationEnabled,
    setOutputRouting,
    startAcousticSeparation,
    stopAcousticSeparation,
    sampleMicVoiceEnergy,
    queryAllDevicePermissions,
    attachPermissionListeners,
    enumerateAudioDevices,
    requestAllDevicePermissions,
    acquireWakeLock,
    releaseWakeLock,
    isWakeLockActive,
    isSpeakerOutput
  };

  if (typeof globalScope !== 'undefined') {
    globalScope.EarFlowEngine = EarFlowEngine;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = EarFlowEngine;
  }
})(typeof window !== 'undefined' ? window : typeof self !== 'undefined' ? self : globalThis);
