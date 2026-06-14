import type {
  Shot,
  Character,
  CharacterState,
  CharacterStateChange,
  CharacterEmotionType,
  CharacterRelationship,
  RelationshipType,
  ActorStateSystemState,
} from '@/types'

const CHARACTER_COLORS = [
  '#f59e0b',
  '#6366f1',
  '#ef4444',
  '#10b981',
  '#ec4899',
  '#8b5cf6',
  '#06b6d4',
  '#f97316',
]

const DEFAULT_STATE: CharacterState = {
  clothing: '日常服装',
  injury: '无',
  age: 25,
  emotion: 'calm',
  props: [],
}

const INJURY_KEYWORDS: Record<string, string> = {
  '受伤': '轻伤',
  '流血': '外伤出血',
  '骨折': '骨折',
  '刀伤': '刀伤',
  '枪伤': '枪伤',
  '烫伤': '烫伤',
  '擦伤': '擦伤',
  '被打': '淤伤',
  '摔倒': '摔伤',
  '中毒': '中毒',
  '失明': '失明',
  '失忆': '失忆',
}

const CLOTHING_KEYWORDS: Record<string, string> = {
  '军装': '军装',
  '西装': '西装',
  '礼服': '礼服',
  '婚纱': '婚纱',
  '囚服': '囚服',
  '盔甲': '盔甲',
  '斗篷': '斗篷',
  '面具': '面具+暗色服装',
  '警服': '警服',
  '病号服': '病号服',
  '破烂': '破烂衣服',
  '乞丐': '破烂衣服',
  '雨衣': '雨衣',
  '泳装': '泳装',
  '战甲': '战甲',
}

const PROP_KEYWORDS: Record<string, string> = {
  '剑': '剑',
  '刀': '刀',
  '枪': '枪',
  '弓': '弓',
  '盾': '盾',
  '杖': '魔杖',
  '书': '书籍',
  '信': '信件',
  '花': '花束',
  '钥匙': '钥匙',
  '手机': '手机',
  '酒': '酒杯',
  '烟': '烟',
  '伞': '伞',
  '灯': '灯笼',
  '药': '药物',
  '相机': '相机',
  '吉他': '吉他',
  '画': '画作',
  '怀表': '怀表',
  '戒指': '戒指',
  '项链': '项链',
  '地图': '地图',
  '行李': '行李箱',
}

const EMOTION_KEYWORDS: Record<string, CharacterEmotionType> = {
  '笑': 'happy',
  '开心': 'happy',
  '快乐': 'happy',
  '喜悦': 'happy',
  '幸福': 'happy',
  '哭': 'sad',
  '悲伤': 'sad',
  '难过': 'sad',
  '痛苦': 'sad',
  '忧郁': 'sad',
  '怒': 'angry',
  '愤怒': 'angry',
  '生气': 'angry',
  '暴怒': 'angry',
  '怕': 'fearful',
  '恐惧': 'fearful',
  '害怕': 'fearful',
  '惊恐': 'fearful',
  '焦虑': 'anxious',
  '紧张': 'anxious',
  '不安': 'anxious',
  '坚定': 'determined',
  '决心': 'determined',
  '毅力': 'determined',
  '困惑': 'confused',
  '迷茫': 'confused',
  '不解': 'confused',
  '绝望': 'desperate',
  '崩溃': 'desperate',
  '无力': 'desperate',
  '松了口气': 'relieved',
  '如释重负': 'relieved',
  '安心': 'relieved',
}

const RELATIONSHIP_KEYWORDS: Record<string, { type: RelationshipType; intensity: number }> = {
  '爱': { type: 'lover', intensity: 80 },
  '喜欢': { type: 'lover', intensity: 60 },
  '吻': { type: 'lover', intensity: 90 },
  '拥抱': { type: 'ally', intensity: 70 },
  '帮': { type: 'ally', intensity: 50 },
  '救': { type: 'ally', intensity: 85 },
  '保护': { type: 'ally', intensity: 75 },
  '信任': { type: 'ally', intensity: 70 },
  '恨': { type: 'enemy', intensity: 85 },
  '杀': { type: 'enemy', intensity: 95 },
  '打': { type: 'rival', intensity: 60 },
  '争': { type: 'rival', intensity: 55 },
  '对抗': { type: 'rival', intensity: 70 },
  '背叛': { type: 'enemy', intensity: 80 },
  '父': { type: 'family', intensity: 75 },
  '母': { type: 'family', intensity: 75 },
  '兄': { type: 'family', intensity: 70 },
  '弟': { type: 'family', intensity: 70 },
  '姐': { type: 'family', intensity: 70 },
  '妹': { type: 'family', intensity: 70 },
  '子': { type: 'family', intensity: 75 },
  '女': { type: 'family', intensity: 75 },
  '师': { type: 'mentor', intensity: 65 },
  '教导': { type: 'mentor', intensity: 60 },
  '指引': { type: 'mentor', intensity: 55 },
}

const CHINESE_NAME_PATTERN = /[\u4e00-\u9fff]{2,4}/g

const CHINESE_SURNAMES = new Set([
  '李', '王', '张', '刘', '陈', '杨', '赵', '黄', '周', '吴',
  '徐', '孙', '胡', '朱', '高', '林', '何', '郭', '马', '罗',
  '梁', '宋', '郑', '谢', '韩', '唐', '冯', '于', '董', '萧',
  '程', '曹', '袁', '邓', '许', '傅', '沈', '曾', '彭', '吕',
  '苏', '卢', '蒋', '蔡', '贾', '丁', '魏', '薛', '叶', '阎',
  '余', '潘', '杜', '戴', '夏', '钟', '汪', '田', '任', '姜',
  '范', '方', '石', '姚', '谭', '廖', '邹', '熊', '金', '陆',
  '郝', '孔', '白', '崔', '康', '毛', '邱', '秦', '江', '史',
  '顾', '侯', '邵', '孟', '龙', '万', '段', '雷', '钱', '汤',
  '尹', '黎', '易', '常', '武', '乔', '贺', '赖', '龚', '文',
  '欧阳', '太史', '端木', '上官', '司马', '东方', '独孤', '南宫',
  '万俟', '闻人', '夏侯', '诸葛', '尉迟', '公羊', '赫连', '澹台',
  '皇甫', '宗政', '濮阳', '淳于', '单于', '太叔', '申屠', '公孙',
  '仲孙', '轩辕', '令狐', '钟离', '宇文', '长孙', '慕容', '鲜于',
  '闾丘', '司徒', '司空', '亓官', '司寇', '仉', '督', '子车',
])

const NAME_ACTION_VERBS = [
  '说', '道', '喊', '叫', '问', '答', '想', '看', '望', '瞧',
  '走', '跑', '冲', '站', '坐', '躺', '跪', '爬', '跳', '扑',
  '拿', '抓', '握', '举', '扔', '推', '拉', '拍', '打', '砍',
  '刺', '劈', '挥', '摇', '点', '抬', '摸', '抱', '搂', '吻',
  '哭', '笑', '吼', '叫', '骂', '哼', '叹', '喘', '咳', '吐',
  '出', '进', '来', '去', '到', '回', '离', '开', '上', '下',
  '穿', '戴', '脱', '换', '洗', '擦', '梳', '剃', '画', '写',
  '听', '闻', '尝', '觉', '感', '知', '懂', '明', '知', '记',
  '死', '活', '伤', '病', '愈', '睡', '醒', '梦', '醉', '醒',
  '转身', '回头', '低头', '抬头', '挺身', '弯腰', '屈膝', '跪地',
  '快步', '缓步', '疾行', '狂奔', '飞驰', '冲来', '跑去',
  '拔出', '抽出', '插入', '挑起', '劈开', '挡住', '架住',
  '脸色', '眼中', '目光', '神色', '神情', '表情', '面容',
  '心想', '暗道', '暗想', '暗忖', '思索', '沉思', '寻思',
  '决定', '答应', '拒绝', '同意', '反对', '点头', '摇头',
]

const NAME_PREFIX_PATTERNS = [
  /^小[\u4e00-\u9fff]/,
  /^老[\u4e00-\u9fff]/,
  /^大[\u4e00-\u9fff]/,
  /^阿[\u4e00-\u9fff]/,
]

const STRONG_NON_NAME_WORDS = new Set([
  '深夜', '街道', '大雨', '路灯', '手里', '收到', '眼泪', '雨水',
  '滑落', '抬头', '看着', '远处', '离去', '车灯', '嘴唇', '微微',
  '颤抖', '最终', '紧紧', '抱在', '胸口', '转身', '消失', '雨幕',
  '机场', '出口', '人来人往', '男孩', '拖着', '行李', '行李箱',
  '四处张望', '突然', '目光', '定格', '不远处', '那个', '熟悉',
  '身影', '正在', '朝他', '挥手', '扔下', '飞奔', '过去', '两人',
  '紧紧拥抱', '在一起', '周围', '一切', '仿佛', '静止',
  '昏暗', '走廊', '脚步声', '由远及近', '侦探', '小心翼翼', '推开',
  '手电筒', '光束', '划破', '黑暗', '房间', '空无一人', '只有',
  '窗帘', '风吹', '轻轻', '摆动', '身后', '传来', '一声', '异响',
  '猛地', '转身', '照射', '墙上', '映出', '一个', '巨大', '影子',
  '山顶', '有些', '年轻人', '独自', '坐在', '岩石', '望着',
  '远方', '地平线', '第一缕', '阳光', '穿透', '云层', '金色',
  '疲惫', '脸庞', '深深', '吸了', '一口气', '嘴角', '泛起',
  '微笑', '站起身', '朝着', '初升', '太阳', '张开', '双臂',
  '明月', '高悬', '竹林', '深处', '剑客', '手持', '长剑',
  '静静', '等待', '宿敌', '到来', '一阵风', '吹过', '竹叶',
  '沙沙', '作响', '身披', '黑色', '斗篷', '弯刀', '雾中',
  '缓缓', '走出', '目光', '相交', '杀意', '凛然', '先出手',
  '游龙', '直刺', '对方', '咽喉', '侧身', '闪避', '顺势',
  '划出', '一道', '寒光', '激烈', '交锋', '手臂', '鲜血',
  '渗出', '愤怒', '咆哮', '攻势', '更加', '凶猛', '心中',
  '一惊', '面色', '依旧', '坚定', '最终', '一剑', '挑飞',
  '狼狈', '跪倒', '在地', '眼中', '满是', '不甘', '收剑',
  '入鞘', '离去', '留下', '原地', '攥紧', '拳头',
  '时间', '地点', '人物', '事件', '开始', '结束',
  '我们', '你们', '他们', '她们', '它们', '自己', '大家',
  '这里', '那里', '这个', '那个', '什么', '怎么', '为什么',
  '一点', '一些', '一下', '一直', '一起', '一样', '一切',
  '现在', '刚才', '正在', '已经', '曾经', '即将', '突然',
  '然后', '接着', '最后', '首先', '其次', '终于', '顿时',
  '因为', '所以', '但是', '而且', '或者', '虽然', '如果',
  '可以', '应该', '必须', '需要', '可能', '一定', '也许',
  '非常', '特别', '十分', '极其', '相当', '比较', '更',
  '不是', '而是', '没有', '还有', '就是', '只是', '只有',
  '出来', '进去', '起来', '下去', '过来', '过去', '回来',
  '知道', '明白', '了解', '清楚', '记得', '忘记', '想起',
  '觉得', '感觉', '发现', '看到', '听到', '闻到', '尝到',
  '出现', '消失', '存在', '发生', '进行', '开始', '停止',
  '继续', '完成', '结束', '成功', '失败', '努力', '尝试',
  '希望', '失望', '快乐', '悲伤', '愤怒', '恐惧', '害怕',
  '紧张', '放松', '安静', '热闹', '美丽', '丑陋', '美好',
  '不同', '相同', '正确', '错误', '真实', '虚假', '安全',
  '危险', '复杂', '简单', '容易', '困难', '重要', '必要',
])

const LOCATION_NOUNS = new Set([
  '街道', '马路', '公路', '铁路', '机场', '车站', '码头', '港口',
  '公园', '花园', '森林', '树林', '竹林', '山脉', '山顶', '山谷',
  '河流', '湖泊', '海洋', '海边', '沙滩', '沙漠', '草原', '田野',
  '城市', '乡村', '村庄', '小镇', '学校', '医院', '银行', '商店',
  '餐厅', '酒店', '旅馆', '电影院', '剧院', '图书馆', '博物馆',
  '房间', '大厅', '走廊', '楼梯', '电梯', '门口', '窗户', '墙壁',
  '屋顶', '天花板', '地板', '地面', '天空', '夜空', '星空', '月亮',
  '太阳', '星星', '白云', '云彩', '雨点', '雪花', '冰雹', '露水',
])

const OBJECT_NOUNS = new Set([
  '路灯', '灯笼', '手电筒', '长剑', '弯刀', '斗篷', '面具', '盔甲',
  '戒指', '项链', '手镯', '耳环', '帽子', '鞋子', '袜子', '手套',
  '桌子', '椅子', '沙发', '床', '柜子', '箱子', '盒子', '袋子',
  '杯子', '碗', '筷子', '勺子', '盘子', '瓶子', '罐子', '壶',
  '书', '纸', '笔', '墨水', '画', '照片', '地图', '信件',
  '花', '草', '树', '叶子', '根', '果实', '种子', '花朵',
  '汽车', '火车', '飞机', '轮船', '自行车', '摩托车', '公交车',
  '手机', '电脑', '电视', '收音机', '相机', '手表', '时钟',
  '钥匙', '锁', '门', '窗户', '窗帘', '地毯', '枕头', '被子',
  '行李', '行李箱', '背包', '手提包', '钱包', '雨伞', '拐杖',
])

const ACTION_NOUNS = new Set([
  '声音', '脚步声', '雨声', '风声', '铃声', '钟声', '鼓声', '琴声',
  '歌声', '笑声', '哭声', '喊声', '叫声', '掌声', '脚步声',
  '表情', '神情', '神色', '笑容', '面容', '脸色', '目光', '眼神',
  '动作', '姿势', '姿态', '手势', '表情', '反应', '回答', '问题',
  '想法', '念头', '心思', '心情', '情绪', '感觉', '印象', '记忆',
  '故事', '事情', '事件', '情况', '状态', '问题', '困难', '麻烦',
  '机会', '运气', '命运', '未来', '过去', '现在', '时刻', '时候',
  '地方', '位置', '方向', '距离', '高度', '深度', '宽度', '长度',
  '速度', '温度', '湿度', '亮度', '声音', '音量', '音调', '音色',
])

const ALL_NON_NAMES = new Set([
  ...STRONG_NON_NAME_WORDS,
  ...LOCATION_NOUNS,
  ...OBJECT_NOUNS,
  ...ACTION_NOUNS,
])

function isLikelyPersonName(word: string, allShots: Shot[]): { score: number; reasons: string[] } {
  let score = 0
  const reasons: string[] = []

  if (word.length < 2 || word.length > 4) {
    return { score: -100, reasons: ['长度不在2-4之间'] }
  }

  if (ALL_NON_NAMES.has(word)) {
    return { score: -100, reasons: ['在非人名集合中'] }
  }

  const surname = word.length >= 2 ? word[0] : ''
  const twoCharSurname = word.length >= 3 ? word.slice(0, 2) : ''
  if (CHINESE_SURNAMES.has(twoCharSurname)) {
    score += 40
    reasons.push(`复姓「${twoCharSurname}」`)
  } else if (CHINESE_SURNAMES.has(surname)) {
    score += 25
    reasons.push(`姓氏「${surname}」`)
  }

  for (const pattern of NAME_PREFIX_PATTERNS) {
    if (pattern.test(word)) {
      score += 15
      reasons.push(`符合前缀模式「${word[0]}」`)
    }
  }

  let actionContextCount = 0
  for (const shot of allShots) {
    for (const verb of NAME_ACTION_VERBS) {
      if (shot.content.includes(word + verb)) {
        actionContextCount++
        if (actionContextCount >= 3) break
      }
    }
  }
  if (actionContextCount > 0) {
    score += Math.min(actionContextCount * 15, 45)
    reasons.push(`${actionContextCount}次动作上下文`)
  }

  let mentionCount = 0
  for (const shot of allShots) {
    if (shot.content.includes(word)) {
      mentionCount++
    }
  }
  if (mentionCount >= 3) {
    score += Math.min(mentionCount * 5, 20)
    reasons.push(`在${mentionCount}个镜头出现`)
  } else if (mentionCount < 2) {
    score -= 10
  }

  const explicitIndicators = [
    { pattern: /([\u4e00-\u9fff]{2,4})同志/g, bonus: 30 },
    { pattern: /([\u4e00-\u9fff]{2,4})先生/g, bonus: 30 },
    { pattern: /([\u4e00-\u9fff]{2,4})小姐/g, bonus: 30 },
    { pattern: /([\u4e00-\u9fff]{2,4})老师/g, bonus: 25 },
    { pattern: /([\u4e00-\u9fff]{2,4})医生/g, bonus: 25 },
    { pattern: /([\u4e00-\u9fff]{2,4})警官/g, bonus: 25 },
    { pattern: /大侠([\u4e00-\u9fff]{2,4})/g, bonus: 30 },
    { pattern: /少侠([\u4e00-\u9fff]{2,4})/g, bonus: 30 },
    { pattern: /([\u4e00-\u9fff]{2,4})大侠/g, bonus: 30 },
    { pattern: /([\u4e00-\u9fff]{2,4})少侠/g, bonus: 30 },
    { pattern: /剑客([\u4e00-\u9fff]{2,4})/g, bonus: 30 },
    { pattern: /刀客([\u4e00-\u9fff]{2,4})/g, bonus: 30 },
    { pattern: /([\u4e00-\u9fff]{2,4})剑客/g, bonus: 30 },
    { pattern: /([\u4e00-\u9fff]{2,4})刀客/g, bonus: 30 },
    { pattern: /宿敌([\u4e00-\u9fff]{2,4})/g, bonus: 25 },
    { pattern: /师父([\u4e00-\u9fff]{2,4})/g, bonus: 30 },
    { pattern: /徒儿([\u4e00-\u9fff]{2,4})/g, bonus: 30 },
    { pattern: /公主([\u4e00-\u9fff]{2,4})/g, bonus: 30 },
    { pattern: /王子([\u4e00-\u9fff]{2,4})/g, bonus: 30 },
    { pattern: /皇帝([\u4e00-\u9fff]{2,4})/g, bonus: 30 },
  ]

  const fullText = allShots.map((s) => s.content).join('')
  for (const indicator of explicitIndicators) {
    let match
    const regex = new RegExp(indicator.pattern.source, 'g')
    while ((match = regex.exec(fullText)) !== null) {
      if (match[1] === word) {
        score += indicator.bonus
        reasons.push(`称谓匹配`)
        break
      }
    }
  }

  const badPatterns = [
    /的$/, /了$/, /在$/, /是$/, /和$/, /与$/, /被$/, /把$/, /让$/,
    /从$/, /到$/, /向$/, /对$/, /这$/, /那$/, /有$/, /没$/, /不$/,
    /也$/, /都$/, /就$/, /才$/, /但$/, /而$/, /又$/, /很$/, /非常$/,
    /^一/, /^这/, /^那/, /^哪/, /^每/, /^某/, /^各/, /^其/, /^此/,
  ]
  for (const pattern of badPatterns) {
    if (pattern.test(word)) {
      score -= 30
      reasons.push(`禁用词缀「${pattern.source}」`)
    }
  }

  if (/[\u4e00-\u9fff]+([的了在是和与被把让从到向对这那有没有也都就才但而又很非常一这那哪每各其此])/.test(word)) {
    score -= 50
    reasons.push('包含功能字')
  }

  return { score, reasons }
}

function extractCharacterNames(shots: Shot[]): string[] {
  const fullText = shots.map((s) => s.content).join('')
  const matches = fullText.match(CHINESE_NAME_PATTERN)
  if (!matches) return []

  const uniqueCandidates = Array.from(new Set(matches))
  const scoredCandidates: Array<{ name: string; score: number; reasons: string[] }> = []

  for (const candidate of uniqueCandidates) {
    const { score, reasons } = isLikelyPersonName(candidate, shots)
    if (score >= 15) {
      scoredCandidates.push({ name: candidate, score, reasons })
    }
  }

  const nameContexts: Map<string, Set<string>> = new Map()
  for (const candidate of scoredCandidates) {
    nameContexts.set(candidate.name, new Set())
    for (const shot of shots) {
      if (shot.content.includes(candidate.name)) {
        for (const other of scoredCandidates) {
          if (other.name !== candidate.name && shot.content.includes(other.name)) {
            nameContexts.get(candidate.name)!.add(other.name)
          }
        }
      }
    }
  }

  const finalNames = new Map<string, number>()
  for (const candidate of scoredCandidates) {
    let finalScore = candidate.score
    const contextSize = nameContexts.get(candidate.name)?.size ?? 0
    if (contextSize >= 2) {
      finalScore += contextSize * 5
    }
    finalNames.set(candidate.name, finalScore)
  }

  const sorted = Array.from(finalNames.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)

  return sorted.map(([name]) => name)
}

function detectStateChanges(content: string, currentState: CharacterState, _characterName: string): Partial<CharacterState> {
  const changes: Partial<CharacterState> = {}

  for (const [keyword, injury] of Object.entries(INJURY_KEYWORDS)) {
    if (content.includes(keyword)) {
      changes.injury = currentState.injury === '无' ? injury : `${currentState.injury}、${injury}`
    }
  }

  for (const [keyword, clothing] of Object.entries(CLOTHING_KEYWORDS)) {
    if (content.includes(keyword)) {
      changes.clothing = clothing
    }
  }

  const newProps: string[] = []
  for (const [keyword, prop] of Object.entries(PROP_KEYWORDS)) {
    if (content.includes(keyword) && !currentState.props.includes(prop)) {
      newProps.push(prop)
    }
  }
  if (newProps.length > 0) {
    changes.props = [...currentState.props, ...newProps]
  }

  for (const [keyword, emotion] of Object.entries(EMOTION_KEYWORDS)) {
    if (content.includes(keyword)) {
      changes.emotion = emotion
    }
  }

  return changes
}

function detectRelationships(
  content: string,
  characterNames: string[],
): Array<{ charA: string; charB: string; type: RelationshipType; intensity: number }> {
  const found: Array<{ charA: string; charB: string; type: RelationshipType; intensity: number }> = []

  const presentChars = characterNames.filter((name) => content.includes(name))
  if (presentChars.length < 2) return found

  let detectedRel: { type: RelationshipType; intensity: number } | null = null
  for (const [keyword, rel] of Object.entries(RELATIONSHIP_KEYWORDS)) {
    if (content.includes(keyword)) {
      detectedRel = rel
      break
    }
  }

  if (!detectedRel) {
    detectedRel = { type: 'stranger', intensity: 20 }
  }

  for (let i = 0; i < presentChars.length; i++) {
    for (let j = i + 1; j < presentChars.length; j++) {
      found.push({
        charA: presentChars[i],
        charB: presentChars[j],
        type: detectedRel.type,
        intensity: detectedRel.intensity,
      })
    }
  }

  return found
}

export function createInitialState(): ActorStateSystemState {
  return {
    characters: [],
    stateChanges: [],
    relationships: [],
  }
}

export function buildActorStateFromShots(shots: Shot[]): ActorStateSystemState {
  if (shots.length === 0) return createInitialState()

  const characterNames = extractCharacterNames(shots)
  if (characterNames.length === 0) {
    return createInitialState()
  }

  const characters: Character[] = characterNames.map((name, i) => ({
    id: `char_${i}_${name}`,
    name,
    color: CHARACTER_COLORS[i % CHARACTER_COLORS.length],
    initialState: { ...DEFAULT_STATE },
    statesByShot: new Map<string, CharacterState>(),
  }))

  const stateChanges: CharacterStateChange[] = []
  const relationshipMap = new Map<string, CharacterRelationship>()

  for (const shot of shots) {
    for (const character of characters) {
      if (!shot.content.includes(character.name)) continue

      const prevState = getCharacterStateAtShot(character, shot.id, shots)
      const detectedChanges = detectStateChanges(shot.content, prevState, character.name)

      if (Object.keys(detectedChanges).length > 0) {
        const newState: CharacterState = {
          clothing: detectedChanges.clothing ?? prevState.clothing,
          injury: detectedChanges.injury ?? prevState.injury,
          age: detectedChanges.age ?? prevState.age,
          emotion: detectedChanges.emotion ?? prevState.emotion,
          props: detectedChanges.props ?? prevState.props,
        }

        character.statesByShot.set(shot.id, newState)

        const changeDesc: string[] = []
        if (detectedChanges.clothing) changeDesc.push(`服装变为${detectedChanges.clothing}`)
        if (detectedChanges.injury) changeDesc.push(`新增${detectedChanges.injury}`)
        if (detectedChanges.emotion) changeDesc.push(`情绪变为${detectedChanges.emotion}`)
        if (detectedChanges.props && detectedChanges.props.length > prevState.props.length) {
          const newPropNames = detectedChanges.props.filter((p) => !prevState.props.includes(p))
          changeDesc.push(`获得道具: ${newPropNames.join('、')}`)
        }

        stateChanges.push({
          shotId: shot.id,
          shotIndex: shot.index,
          characterId: character.id,
          previousState: { ...prevState },
          newState: { ...newState },
          changeDescription: changeDesc.join('；'),
          timestamp: Date.now(),
        })
      }

      const rels = detectRelationships(shot.content, characterNames)
      for (const rel of rels) {
        if (rel.charA === character.name || rel.charB === character.name) {
          const charA = characters.find((c) => c.name === rel.charA)
          const charB = characters.find((c) => c.name === rel.charB)
          if (!charA || !charB) continue

          const key = [charA.id, charB.id].sort().join('_')
          const existing = relationshipMap.get(key)

          if (existing) {
            existing.intensity = Math.min(100, existing.intensity + Math.floor(rel.intensity * 0.3))
            existing.interactions += 1
            existing.lastInteractionShotId = shot.id
            if (rel.type !== 'stranger') {
              existing.type = rel.type
            }
          } else {
            relationshipMap.set(key, {
              characterA: charA.id,
              characterB: charB.id,
              type: rel.type,
              intensity: rel.intensity,
              interactions: 1,
              lastInteractionShotId: shot.id,
            })
          }
        }
      }
    }
  }

  return {
    characters,
    stateChanges,
    relationships: Array.from(relationshipMap.values()),
  }
}

export function getCharacterStateAtShot(
  character: Character,
  shotId: string,
  shots: Shot[],
): CharacterState {
  if (character.statesByShot.has(shotId)) {
    return character.statesByShot.get(shotId)!
  }

  const shotIndex = shots.findIndex((s) => s.id === shotId)
  if (shotIndex === -1) return { ...character.initialState }

  for (let i = shotIndex - 1; i >= 0; i--) {
    const prevShotId = shots[i].id
    if (character.statesByShot.has(prevShotId)) {
      return { ...character.statesByShot.get(prevShotId)! }
    }
  }

  return { ...character.initialState }
}

export function updateCharacterState(
  systemState: ActorStateSystemState,
  characterId: string,
  shotId: string,
  shotIndex: number,
  newState: CharacterState,
  changeDescription: string,
  allShots: Shot[],
): ActorStateSystemState {
  const character = systemState.characters.find((c) => c.id === characterId)
  if (!character) return systemState

  const prevState = getCharacterStateAtShot(character, shotId, allShots)
  character.statesByShot.set(shotId, newState)

  propagateStateForward(character, shotId, newState, allShots)

  const newChange: CharacterStateChange = {
    shotId,
    shotIndex,
    characterId,
    previousState: prevState,
    newState: { ...newState },
    changeDescription,
    timestamp: Date.now(),
  }

  return {
    ...systemState,
    characters: systemState.characters.map((c) =>
      c.id === characterId ? { ...c, statesByShot: new Map(c.statesByShot) } : c,
    ),
    stateChanges: [...systemState.stateChanges, newChange],
  }
}

function propagateStateForward(
  character: Character,
  fromShotId: string,
  newState: CharacterState,
  allShots: Shot[],
): void {
  character.statesByShot.set(fromShotId, newState)

  const fromIndex = allShots.findIndex((s) => s.id === fromShotId)
  if (fromIndex === -1) return

  for (let i = fromIndex + 1; i < allShots.length; i++) {
    const nextShotId = allShots[i].id

    const existingState = character.statesByShot.get(nextShotId)
    if (!existingState) {
      character.statesByShot.set(nextShotId, { ...newState })
    } else {
      const shouldUpdateField: { field: keyof CharacterState; value: unknown }[] = [
        { field: 'clothing', value: newState.clothing },
        { field: 'injury', value: newState.injury },
        { field: 'age', value: newState.age },
      ]

      let updated = false
      const merged = { ...existingState }
      for (const { field, value } of shouldUpdateField) {
        if (existingState[field] !== value) {
          ;(merged as Record<string, unknown>)[field] = value
          updated = true
        }
      }

      if (updated) {
        character.statesByShot.set(nextShotId, merged)
      } else {
        break
      }
    }
  }
}

export function getCharacterTimeline(
  character: Character,
  shots: Shot[],
): Array<{ shotId: string; shotIndex: number; state: CharacterState; change?: CharacterStateChange }> {
  const timeline: Array<{ shotId: string; shotIndex: number; state: CharacterState; change?: CharacterStateChange }> = []

  for (const shot of shots) {
    if (!shot.content.includes(character.name)) continue

    const state = getCharacterStateAtShot(character, shot.id, shots)
    const change = undefined
    timeline.push({ shotId: shot.id, shotIndex: shot.index, state, change })
  }

  return timeline
}

export function getRelationshipLabel(type: RelationshipType): string {
  const labels: Record<RelationshipType, string> = {
    ally: '盟友',
    rival: '对手',
    lover: '恋人',
    family: '家人',
    mentor: '师徒',
    stranger: '陌生',
    enemy: '敌对',
  }
  return labels[type]
}

export function getRelationshipColor(type: RelationshipType): string {
  const colors: Record<RelationshipType, string> = {
    ally: '#10b981',
    rival: '#f97316',
    lover: '#ec4899',
    family: '#6366f1',
    mentor: '#8b5cf6',
    stranger: '#6b7280',
    enemy: '#ef4444',
  }
  return colors[type]
}

export function getEmotionLabel(emotion: CharacterEmotionType): string {
  const labels: Record<CharacterEmotionType, string> = {
    calm: '平静',
    happy: '开心',
    sad: '悲伤',
    angry: '愤怒',
    fearful: '恐惧',
    anxious: '焦虑',
    determined: '坚定',
    confused: '困惑',
    desperate: '绝望',
    relieved: '释然',
  }
  return labels[emotion]
}

export function getEmotionColor(emotion: CharacterEmotionType): string {
  const colors: Record<CharacterEmotionType, string> = {
    calm: '#94a3b8',
    happy: '#fbbf24',
    sad: '#6366f1',
    angry: '#ef4444',
    fearful: '#8b5cf6',
    anxious: '#f97316',
    determined: '#10b981',
    confused: '#06b6d4',
    desperate: '#dc2626',
    relieved: '#34d399',
  }
  return colors[emotion]
}
