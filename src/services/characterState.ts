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

function extractCharacterNames(shots: Shot[]): string[] {
  const nameSet = new Set<string>()
  const filteredNames = new Set(['的', '了', '在', '是', '和', '与', '被', '把', '让', '从', '到', '向', '对', '这', '那', '他', '她', '它', '们', '我', '你', '又', '也', '都', '就', '才', '但', '而', '又', '不', '没', '有', '着', '过', '很', '非常', '已经', '正在', '可以', '应该', '必须', '然后', '但是', '因为', '所以', '如果', '虽然', '或者', '还是', '还是', '什么', '怎么', '为什么', '哪里', '这个', '那个', '一个', '自己', '别人', '我们', '你们', '他们', '她们', '它们', '大家', '一切', '所有', '一些', '很多', '许多', '时候', '地方', '东西', '样子', '故事', '世界', '事情'])

  for (const shot of shots) {
    const matches = shot.content.match(CHINESE_NAME_PATTERN)
    if (matches) {
      for (const name of matches) {
        if (name.length >= 2 && name.length <= 4 && !filteredNames.has(name)) {
          nameSet.add(name)
        }
      }
    }
  }

  return Array.from(nameSet).slice(0, 8)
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
