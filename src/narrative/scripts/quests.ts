/** Quest definitions: one main quest per chapter plus the substories. */
import type { QuestKind } from '../../core/types';

export type QuestId =
  | 'main_ch1' | 'main_ch2' | 'main_ch3' | 'main_ch4'
  | 'sub_debt' | 'sub_pager' | 'sub_film' | 'sub_hunggar' | 'sub_karaoke'
  | 'sub_delivery' | 'sub_cat' | 'sub_tail' | 'sub_dice' | 'sub_photo' | 'sub_ring';

export interface QuestStage {
  id: string;
  objectiveZh: string;
}

export interface QuestDef {
  id: QuestId;
  kind: QuestKind;
  titleZh: string;
  titleEn: string;
  descriptionZh: string;
  /** First stage is the objective shown while the quest is available. */
  stages: QuestStage[];
}

export const QUESTS: readonly QuestDef[] = [
  {
    id: 'main_ch1',
    kind: 'main',
    titleZh: '第一章 波斯富街',
    titleEn: 'Chapter 1 · Percy Street',
    descriptionZh: '落大雨嘅夜晚，浩南返到銅鑼灣。山雞約咗喺波斯富街等，話有要緊嘢講。東星嘅人最近喺街口出出入入，好似有啲唔對路。',
    stages: [
      { id: 'find_chicken', objectiveZh: '去波斯富街搵山雞' },
      { id: 'alley', objectiveZh: '去後巷睇吓發生咩事' },
      { id: 'aftermath', objectiveZh: '睇吓魚蛋嬸有冇事' },
    ],
  },
  {
    id: 'main_ch2',
    kind: 'main',
    titleZh: '第二章 避風塘',
    titleEn: 'Chapter 2 · Typhoon Shelter',
    descriptionZh: '烏鴉要插旗銅鑼灣。避風塘嘅蝦叔喺海上撈咗幾十年，東星有咩風吹草動，佢一定知。',
    stages: [
      { id: 'find_shrimp', objectiveZh: '去避風塘搵蝦叔' },
      { id: 'promenade', objectiveZh: '沿住海旁行去碼頭' },
      { id: 'pier', objectiveZh: '去碼頭同蝦叔傾吓' },
      { id: 'lesson', objectiveZh: '接蝦叔幾招詠春' },
    ],
  },
  {
    id: 'main_ch3',
    kind: 'main',
    titleZh: '第三章 內鬼',
    titleEn: 'Chapter 3 · The Mole',
    descriptionZh: '笑面虎一早知道浩南會去避風塘。洪興入面，有人通水畀東星。而山雞，由頭先開始就冇再覆機。',
    stages: [
      { id: 'chicken_page', objectiveZh: '返波斯富街北搵山雞' },
      { id: 'rescue', objectiveZh: '去後巷救山雞' },
      { id: 'tiger', objectiveZh: '去波斯富街北截住笑面虎' },
      { id: 'fai', objectiveZh: '去避風塘海旁搵鬼仔輝' },
      { id: 'truth', objectiveZh: '問清楚鬼仔輝' },
    ],
  },
  {
    id: 'main_ch4',
    kind: 'main',
    titleZh: '第四章 崇光對決',
    titleEn: 'Chapter 4 · Showdown at Sogo',
    descriptionZh: '烏鴉今晚喺崇光門口伏擊大佬B。今次山雞一齊去，兩兄弟要趕喺佢哋動手之前殺到。',
    stages: [
      { id: 'to_sogo', objectiveZh: '去崇光救大佬B' },
      { id: 'plaza', objectiveZh: '入崇光廣場搵烏鴉' },
      { id: 'ending', objectiveZh: '了結同烏鴉嘅恩怨' },
    ],
  },
  {
    id: 'sub_debt',
    kind: 'substory',
    titleZh: '魚蛋佬嘅債',
    titleEn: "The Fishball Man's Debt",
    descriptionZh: '魚蛋嬸個老公借咗東星大耳窿兩千蚊，利疊利，收數佬日日上門。佢一家人就快連檔口都保唔住。',
    stages: [
      { id: 'meet', objectiveZh: '同魚蛋佬傾吓' },
      { id: 'settle', objectiveZh: '幫魚蛋佬解決筆數' },
      { id: 'iou', objectiveZh: '將借據交返畀魚蛋佬' },
    ],
  },
  {
    id: 'sub_pager',
    kind: 'substory',
    titleZh: '失落嘅BB機',
    titleEn: 'The Lost Pager',
    descriptionZh: '軒尼詩道有個女仔唔見咗部BB機，入面有男朋友留畀佢嘅留言。喺呢個年代，唔見咗BB機，即係唔見咗個人。',
    stages: [
      { id: 'meet', objectiveZh: '同軒尼詩道嘅阿芝傾吓' },
      { id: 'find', objectiveZh: '喺附近搵返阿芝部BB機' },
      { id: 'owner', objectiveZh: '搵返BB機嘅主人' },
      { id: 'return', objectiveZh: '將BB機還畀阿芝' },
    ],
  },
  {
    id: 'sub_film',
    kind: 'substory',
    titleZh: '陳導唔夠人',
    titleEn: 'Action!',
    descriptionZh: '軒尼詩道側邊條巷有人開戲。武師食錯嘢集體肚痛，陳導仲有一場打戲未拍，天光之前就要交租還機。',
    stages: [
      { id: 'meet', objectiveZh: '去軒尼詩道側巷搵陳導' },
      { id: 'shoot', objectiveZh: '幫陳導拍完場打戲' },
    ],
  },
  {
    id: 'sub_hunggar',
    kind: 'substory',
    titleZh: '魚蛋嬸嘅手勢',
    titleEn: "Auntie's Iron Palm",
    descriptionZh: '蝦叔話，波斯富街有個人嘅手比佢仲硬。佢日日喺度攪魚蛋，攪咗三十年。',
    stages: [
      { id: 'meet', objectiveZh: '去咖喱魚蛋檔搵魚蛋嬸' },
      { id: 'spar', objectiveZh: '接魚蛋嬸幾招洪拳' },
    ],
  },
  {
    id: 'sub_karaoke',
    kind: 'substory',
    titleZh: '莉莉嘅咪',
    titleEn: "Lily's Microphone",
    descriptionZh: '金曲卡拉OK門口，有個女仔日日唱到聲都沙，但係冇人停低聽。老闆話今晚再冇人客，就唔使返工。',
    stages: [
      { id: 'meet', objectiveZh: '去金曲卡拉OK門口睇吓' },
      { id: 'sing', objectiveZh: '同莉莉唱一首（60分以上）' },
    ],
  },
  {
    id: 'sub_delivery',
    kind: 'substory',
    titleZh: '冰室外賣',
    titleEn: 'Piping Hot',
    descriptionZh: '冰室個外賣仔踩單車跌咗落坑渠，仲有三份外賣等緊送。奶茶凍咗，神仙都唔飲。',
    stages: [
      { id: 'meet', objectiveZh: '去波斯富街冰室搵老闆' },
      { id: 'run', objectiveZh: '趁熱送晒三份外賣' },
    ],
  },
  {
    id: 'sub_cat',
    kind: 'substory',
    titleZh: '波子失蹤記',
    titleEn: 'The Cat Who Hated Thunder',
    descriptionZh: '報紙檔隻肥貓波子，尋晚行雷嚇到走咗去。伯伯話佢最怕人跑埋去，不過一聞到魚乾就會停低。',
    stages: [
      { id: 'meet', objectiveZh: '同軒尼詩道報紙檔伯伯傾吓' },
      { id: 'find', objectiveZh: '聽住貓叫聲搵波子，慢慢行近餵佢' },
      { id: 'home', objectiveZh: '帶波子返報紙檔' },
    ],
  },
  {
    id: 'sub_tail',
    kind: 'substory',
    titleZh: '老公去咗邊',
    titleEn: 'Out for Soy Sauce',
    descriptionZh: '洗衣舖玲姐個老公阿炳，晚晚擦晒鞋話去買豉油，一去兩個鐘，一枝豉油都冇買返嚟。',
    stages: [
      { id: 'meet', objectiveZh: '去波斯富街洗衣舖搵玲姐' },
      { id: 'follow', objectiveZh: '跟住阿炳，睇吓佢晚晚去邊' },
      { id: 'report', objectiveZh: '返洗衣舖話畀玲姐知' },
    ],
  },
  {
    id: 'sub_dice',
    kind: 'substory',
    titleZh: '十賭九騙',
    titleEn: 'Fish, Prawn, Crab',
    descriptionZh: '海旁有人開檔玩魚蝦蟹，街坊輸到喊住返屋企。蝦叔講過，睇骰唔好睇碗，要睇隻手。',
    stages: [
      { id: 'meet', objectiveZh: '去避風塘海旁睇吓檔魚蝦蟹' },
      { id: 'catch', objectiveZh: '玩魚蝦蟹，捉住骰王明出千隻手' },
    ],
  },
  {
    id: 'sub_photo',
    kind: 'substory',
    titleZh: '影低霓虹',
    titleEn: 'Before the Lights Go Out',
    descriptionZh: '霓虹招牌一個一個咁拆。攝影師阿樂想喺啲燈熄晒之前影低佢哋，但係跌親隻腳，仲爭三張。',
    stages: [
      { id: 'meet', objectiveZh: '去軒尼詩道南邊搵攝影師阿樂' },
      { id: 'shoot', objectiveZh: '影低崇光招牌、電車同大帆船' },
      { id: 'return', objectiveZh: '將啲相攞返去畀阿樂睇' },
    ],
  },
  {
    id: 'sub_ring',
    kind: 'substory',
    titleZh: '海旁擂台',
    titleEn: 'Four Ropes, No Rules',
    descriptionZh: '海旁東邊起咗個擂台，冇拳套，冇裁判。七屆擂主鐵膝阿泰，一場都未輸過。',
    stages: [
      { id: 'meet', objectiveZh: '去海旁東邊擂台搵肥波' },
      { id: 'fight', objectiveZh: '喺擂台連贏三場' },
    ],
  },
];

export function questDef(id: QuestId): QuestDef {
  const q = QUESTS.find((d) => d.id === id);
  if (!q) throw new Error(`[narrative] unknown quest ${id}`);
  return q;
}
