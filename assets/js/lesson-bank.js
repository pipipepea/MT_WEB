"use strict";

// 24 câu giao tiếp HSK 1 gần gũi cho người mới, chia theo 6 chủ đề thực tế.
const lessonTopics = [
  {
    label: "Chào hỏi & lịch sự",
    phrases: [
      {
        cards: [["你", "nǐ"], ["好", "hǎo"]],
        meaning: "Xin chào!",
        pinyin: "Nǐ hǎo!",
        punctuation: "！",
        explanation: "你好 là câu chào quen thuộc nhất khi gặp bất kỳ ai.",
        blank: 1,
        distractors: [["见", "jiàn"], ["吗", "ma"]]
      },
      {
        cards: [["早上", "zǎoshang"], ["好", "hǎo"]],
        meaning: "Chào buổi sáng!",
        pinyin: "Zǎoshang hǎo!",
        punctuation: "！",
        explanation: "早上 nghĩa là buổi sáng. Thêm 好 ở sau để chúc buổi sáng tốt lành.",
        blank: 0,
        distractors: [["现在", "xiànzài"], ["晚上", "wǎnshang"]]
      },
      {
        cards: [["谢谢", "xièxie"], ["你", "nǐ"]],
        meaning: "Cảm ơn bạn!",
        pinyin: "Xièxie nǐ!",
        punctuation: "！",
        explanation: "谢谢 dùng để cảm ơn. Thêm 你 sẽ nghe thân mật và chân thành hơn.",
        blank: 0,
        distractors: [["请问", "qǐngwèn"], ["再见", "zàijiàn"]]
      },
      {
        cards: [["再", "zài"], ["见", "jiàn"]],
        meaning: "Tạm biệt!",
        pinyin: "Zàijiàn!",
        punctuation: "！",
        explanation: "再 là lại, 见 là gặp — ghép thành lời chào tạm biệt hẹn gặp lại.",
        blank: 1,
        distractors: [["喝", "hē"], ["坐", "zuò"]]
      }
    ]
  },
  {
    label: "Giới thiệu bản thân",
    phrases: [
      {
        cards: [["我", "wǒ"], ["很好", "hěn hǎo"]],
        meaning: "Tôi rất khỏe.",
        pinyin: "Wǒ hěn hǎo.",
        explanation: "我 là “tôi”. Người Trung thường dùng 很好 để đáp lại khi được hỏi thăm.",
        blank: 1,
        distractors: [["很忙", "hěn máng"], ["很贵", "hěn guì"]]
      },
      {
        cards: [["我", "wǒ"], ["是", "shì"], ["学生", "xuésheng"]],
        meaning: "Tôi là học sinh.",
        pinyin: "Wǒ shì xuésheng.",
        explanation: "Cấu trúc “A 是 B” dùng để giới thiệu nghề nghiệp, vai trò của mình.",
        blank: 2,
        distractors: [["老师", "lǎoshī"], ["朋友", "péngyou"]]
      },
      {
        cards: [["我", "wǒ"], ["是", "shì"], ["越南人", "Yuènán rén"]],
        meaning: "Tôi là người Việt Nam.",
        pinyin: "Wǒ shì Yuènán rén.",
        explanation: "Chỉ cần thêm 人 sau tên quốc gia 越南 là thành “người Việt Nam”.",
        blank: 2,
        distractors: [["中国人", "Zhōngguó rén"], ["老师", "lǎoshī"]]
      },
      {
        cards: [["很高兴", "hěn gāoxìng"], ["认识", "rènshi"], ["你", "nǐ"]],
        meaning: "Rất vui được làm quen với bạn.",
        pinyin: "Hěn gāoxìng rènshi nǐ.",
        explanation: "Câu “ghi điểm” cực tốt khi lần đầu trò chuyện với bạn mới hoặc đối tác.",
        blank: 1,
        distractors: [["喜欢", "xǐhuan"], ["知道", "zhīdào"]]
      }
    ]
  },
  {
    label: "Quán ăn & trà sữa",
    phrases: [
      {
        cards: [["我要", "wǒ yào"], ["一杯", "yì bēi"], ["奶茶", "nǎichá"]],
        meaning: "Cho tôi một ly trà sữa.",
        pinyin: "Wǒ yào yì bēi nǎichá.",
        explanation: "Đi quán nước chỉ cần nói 我要一杯 + tên đồ uống là gọi món chuẩn ngay.",
        blank: 2,
        distractors: [["咖啡", "kāfēi"], ["米饭", "mǐfàn"]]
      },
      {
        cards: [["我", "wǒ"], ["想", "xiǎng"], ["喝水", "hē shuǐ"]],
        meaning: "Tôi muốn uống nước.",
        pinyin: "Wǒ xiǎng hē shuǐ.",
        explanation: "想 đứng trước động từ khi muốn nói mình mong muốn làm gì đó.",
        blank: 2,
        distractors: [["吃饭", "chī fàn"], ["回家", "huí jiā"]]
      },
      {
        cards: [["这个", "zhège"], ["很好吃", "hěn hǎochī"]],
        meaning: "Món này ngon quá!",
        pinyin: "Zhège hěn hǎochī!",
        punctuation: "！",
        explanation: "Khen món ăn ngon hãy dùng 好吃 (hǎochī); còn khen đồ uống ngon là 好喝.",
        blank: 1,
        distractors: [["太贵了", "tài guì le"], ["很大", "hěn dà"]]
      },
      {
        cards: [["买单", "mǎidān"], ["谢谢", "xièxie"]],
        meaning: "Tính tiền nhé, cảm ơn.",
        pinyin: "Mǎidān, xièxie.",
        explanation: "Ăn xong chỉ cần giơ tay nhẹ và nói 买单 để gọi nhân viên tính tiền.",
        blank: 0,
        distractors: [["请问", "qǐngwèn"], ["请坐", "qǐng zuò"]]
      }
    ]
  },
  {
    label: "Mua sắm & hỏi giá",
    phrases: [
      {
        cards: [["这个", "zhège"], ["多少钱", "duōshao qián"]],
        meaning: "Cái này bao nhiêu tiền?",
        pinyin: "Zhège duōshao qián?",
        punctuation: "？",
        explanation: "Chỉ vào món đồ muốn mua và hỏi 这个多少钱 là người bán hiểu ngay.",
        blank: 1,
        distractors: [["怎么样", "zěnmeyàng"], ["在哪儿", "zài nǎr"]]
      },
      {
        cards: [["太", "tài"], ["贵", "guì"], ["了", "le"]],
        meaning: "Đắt quá rồi!",
        pinyin: "Tài guì le!",
        punctuation: "！",
        explanation: "Cấu trúc “太…了” dùng để nhấn mạnh cảm xúc: đắt quá, đẹp quá, tuyệt quá.",
        blank: 1,
        distractors: [["好", "hǎo"], ["多", "duō"]]
      },
      {
        cards: [["便宜", "piányi"], ["一点", "yìdiǎn"], ["吧", "ba"]],
        meaning: "Bớt chút đi mà.",
        pinyin: "Piányi yìdiǎn ba.",
        explanation: "Câu trả giá mềm mỏng dễ thương: 便宜 là rẻ, 一点 là một chút.",
        blank: 0,
        distractors: [["好看", "hǎokàn"], ["高兴", "gāoxìng"]]
      },
      {
        cards: [["我", "wǒ"], ["要", "yào"], ["这个", "zhège"]],
        meaning: "Tôi lấy cái này.",
        pinyin: "Wǒ yào zhège.",
        explanation: "Chốt đơn nhanh gọn: chỉ vào sản phẩm và nói 我要这个.",
        blank: 2,
        distractors: [["那个", "nàge"], ["什么", "shénme"]]
      }
    ]
  },
  {
    label: "Du lịch & hỏi đường",
    phrases: [
      {
        cards: [["请问", "qǐngwèn"], ["洗手间", "xǐshǒujiān"], ["在哪儿", "zài nǎr"]],
        meaning: "Xin hỏi, nhà vệ sinh ở đâu ạ?",
        pinyin: "Qǐngwèn, xǐshǒujiān zài nǎr?",
        punctuation: "？",
        explanation: "Mở đầu bằng 请问 (xin hỏi) rất lịch sự; 在哪儿 nghĩa là “ở đâu”.",
        blank: 1,
        distractors: [["火车站", "huǒchēzhàn"], ["医院", "yīyuàn"]]
      },
      {
        cards: [["请", "qǐng"], ["坐", "zuò"]],
        meaning: "Mời ngồi.",
        pinyin: "Qǐng zuò.",
        explanation: "请 đứng đầu câu biến lời đề nghị thành câu mời lịch sự, nhẹ nhàng.",
        blank: 1,
        distractors: [["看", "kàn"], ["走", "zǒu"]]
      },
      {
        cards: [["我", "wǒ"], ["想去", "xiǎng qù"], ["中国", "Zhōngguó"]],
        meaning: "Tôi muốn đi Trung Quốc.",
        pinyin: "Wǒ xiǎng qù Zhōngguó.",
        explanation: "想去 + địa điểm dùng để nói nơi bạn muốn đến du lịch hoặc học tập.",
        blank: 2,
        distractors: [["北京", "Běijīng"], ["学校", "xuéxiào"]]
      },
      {
        cards: [["这里", "zhèlǐ"], ["很", "hěn"], ["漂亮", "piàoliang"]],
        meaning: "Chỗ này đẹp quá!",
        pinyin: "Zhèlǐ hěn piàoliang!",
        punctuation: "！",
        explanation: "这里 là “nơi này/chỗ này”, 漂亮 dùng để khen cảnh đẹp hoặc món đồ xinh.",
        blank: 2,
        distractors: [["热", "rè"], ["大", "dà"]]
      }
    ]
  },
  {
    label: "Giao tiếp hằng ngày",
    phrases: [
      {
        cards: [["没", "méi"], ["关系", "guānxi"]],
        meaning: "Không sao đâu.",
        pinyin: "Méi guānxi.",
        explanation: "Khi ai đó nói xin lỗi (对不起), bạn đáp lại ngay bằng 没关系 nhé.",
        blank: 1,
        distractors: [["问题", "wèntí"], ["时间", "shíjiān"]]
      },
      {
        cards: [["我", "wǒ"], ["喜欢", "xǐhuan"], ["学中文", "xué Zhōngwén"]],
        meaning: "Tôi thích học tiếng Trung.",
        pinyin: "Wǒ xǐhuan xué Zhōngwén.",
        explanation: "喜欢 là “thích”, 学中文 nghĩa là học tiếng Trung — câu mở đầu đầy cảm hứng!",
        blank: 1,
        distractors: [["会", "huì"], ["看", "kàn"]]
      },
      {
        cards: [["太", "tài"], ["棒", "bàng"], ["了", "le"]],
        meaning: "Tuyệt vời quá!",
        pinyin: "Tài bàng le!",
        punctuation: "！",
        explanation: "Câu khen cực tự nhiên khi bạn thấy điều gì đó rất hay hoặc làm tốt.",
        blank: 1,
        distractors: [["远", "yuǎn"], ["慢", "màn"]]
      },
      {
        cards: [["加", "jiā"], ["油", "yóu"]],
        meaning: "Cố lên!",
        pinyin: "Jiāyóu!",
        punctuation: "！",
        explanation: "Nghĩa đen là “thêm dầu”, người Trung dùng câu này mỗi khi cổ vũ ai đó.",
        blank: 1,
        distractors: [["水", "shuǐ"], ["茶", "chá"]]
      }
    ]
  }
];
