"use strict";

// Các thẻ được ghi theo thứ tự câu. Mỗi thẻ có chữ Hán và phiên âm.
const lessonTopics = [
  {
    label: "Chào hỏi",
    phrases: [
      {
        cards: [["你", "nǐ"], ["好", "hǎo"]],
        meaning: "Xin chào!",
        pinyin: "Nǐ hǎo!",
        punctuation: "！",
        explanation: "你好 là câu chào khi bạn gặp một người.",
        blank: 1,
        distractor: ["见", "jiàn"]
      },
      {
        cards: [["早上", "zǎoshang"], ["好", "hǎo"]],
        meaning: "Chào buổi sáng!",
        pinyin: "Zǎoshang hǎo!",
        punctuation: "！",
        explanation: "早上 nghĩa là buổi sáng. Bạn có thể dùng 早上好 để chào vào đầu ngày.",
        blank: 0,
        distractor: ["现在", "xiànzài"]
      },
      {
        cards: [["再", "zài"], ["见", "jiàn"]],
        meaning: "Tạm biệt!",
        pinyin: "Zàijiàn!",
        punctuation: "！",
        explanation: "再见 là lời tạm biệt, với ý hẹn gặp lại.",
        blank: 1,
        distractor: ["喝", "hē"]
      }
    ]
  },
  {
    label: "Nói về mình",
    phrases: [
      {
        cards: [["我", "wǒ"], ["很好", "hěn hǎo"]],
        meaning: "Tôi khỏe.",
        pinyin: "Wǒ hěn hǎo.",
        explanation: "我 nghĩa là “tôi”. 很好 là cách nói mình rất ổn hoặc khỏe.",
        blank: 1,
        distractor: ["很忙", "hěn máng"]
      },
      {
        cards: [["我", "wǒ"], ["是", "shì"], ["学生", "xuésheng"]],
        meaning: "Tôi là học sinh.",
        pinyin: "Wǒ shì xuésheng.",
        explanation: "是 nghĩa là “là”, còn 学生 nghĩa là học sinh hoặc sinh viên.",
        blank: 2,
        distractor: ["老师", "lǎoshī"]
      },
      {
        cards: [["我", "wǒ"], ["想", "xiǎng"], ["喝水", "hē shuǐ"]],
        meaning: "Tôi muốn uống nước.",
        pinyin: "Wǒ xiǎng hē shuǐ.",
        explanation: "想 đứng trước việc bạn muốn làm. 喝水 nghĩa là uống nước.",
        blank: 2,
        distractor: ["吃饭", "chī fàn"]
      }
    ]
  },
  {
    label: "Ở quán nước",
    phrases: [
      {
        cards: [["我", "wǒ"], ["要", "yào"], ["茶", "chá"]],
        meaning: "Tôi muốn gọi trà.",
        pinyin: "Wǒ yào chá.",
        explanation: "Khi gọi món, bạn có thể nói 我要 rồi thêm tên món mình muốn.",
        blank: 2,
        distractor: ["水", "shuǐ"]
      },
      {
        cards: [["这个", "zhège"], ["多少钱", "duōshao qián"]],
        meaning: "Cái này bao nhiêu tiền?",
        pinyin: "Zhège duōshao qián?",
        punctuation: "？",
        explanation: "Chỉ vào món đồ và nói 这个多少钱 để hỏi giá.",
        blank: 1,
        distractor: ["怎么样", "zěnmeyàng"]
      },
      {
        cards: [["请", "qǐng"], ["坐", "zuò"]],
        meaning: "Mời ngồi.",
        pinyin: "Qǐng zuò.",
        explanation: "请 đứng trước hành động khi bạn muốn mời hoặc nhờ ai đó một cách lịch sự.",
        blank: 1,
        distractor: ["看", "kàn"]
      }
    ]
  }
];
