import type { SceneScaleType, LightingDemandType, CostumeComplexityType, VFXDemandType, ShotSizeType, CameraMoveType } from '@/types'

export const SCENE_SCALE_CONFIG: Record<SceneScaleType, { label: string; multiplier: number; description: string }> = {
  small: { label: '小型场景', multiplier: 1.0, description: '室内小空间、单间、简单外景' },
  medium: { label: '中型场景', multiplier: 1.8, description: '多房间、街道、小型外景' },
  large: { label: '大型场景', multiplier: 3.0, description: '大型外景、建筑群、复杂布景' },
  epic: { label: '史诗场景', multiplier: 5.0, description: '千人群演、大型特效、特殊场地' },
}

export const LIGHTING_DEMAND_CONFIG: Record<LightingDemandType, { label: string; multiplier: number; description: string }> = {
  basic: { label: '基础灯光', multiplier: 1.0, description: '自然光、简单三点布光' },
  standard: { label: '标准灯光', multiplier: 1.8, description: '专业灯光组、多灯位布置' },
  professional: { label: '专业灯光', multiplier: 3.0, description: '电影级灯光、特效灯光、动态布光' },
  cinematic: { label: '电影级灯光', multiplier: 5.0, description: '大规模灯光阵列、特殊效果、气氛灯光' },
}

export const COSTUME_COMPLEXITY_CONFIG: Record<CostumeComplexityType, { label: string; multiplier: number; description: string }> = {
  simple: { label: '简单服装', multiplier: 1.0, description: '现代日常服装、无需定制' },
  moderate: { label: '中等复杂度', multiplier: 2.0, description: '年代服装、简单定制、少量配饰' },
  complex: { label: '复杂服装', multiplier: 4.0, description: '奇幻/科幻服装、大量定制、特殊材质' },
  elaborate: { label: '精细服装', multiplier: 7.0, description: '历史还原、盔甲战袍、高端定制、大量装饰' },
}

export const VFX_DEMAND_CONFIG: Record<VFXDemandType, { label: string; multiplier: number; description: string }> = {
  none: { label: '无特效', multiplier: 1.0, description: '纯实拍，无需后期特效' },
  minimal: { label: '基础特效', multiplier: 1.5, description: '简单合成、调色、基础擦除' },
  moderate: { label: '中等特效', multiplier: 3.0, description: '绿幕合成、简单CG元素、粒子效果' },
  heavy: { label: '重度特效', multiplier: 8.0, description: '大量CG角色、复杂场景构建、流体/动力学模拟' },
}

export const SHOT_SIZE_COST_IMPACT: Record<ShotSizeType, number> = {
  extremeCloseUp: 1.0,
  closeUp: 1.1,
  medium: 1.3,
  long: 1.6,
  extremeLong: 2.0,
}

export const CAMERA_MOVE_COST_IMPACT: Record<CameraMoveType, number> = {
  static: 1.0,
  pan: 1.1,
  tilt: 1.1,
  dolly: 1.4,
  tracking: 1.6,
  crane: 2.0,
  handheld: 1.1,
  zoom: 1.2,
  aerial: 2.5,
}

export const BASE_COSTS = {
  actorPerPerson: 3000,
  locationBase: 8000,
  lightingBase: 5000,
  costumeBase: 2000,
  vfxBase: 3000,
  crewBase: 12000,
  equipmentBase: 6000,
}

export const SCENE_KEYWORDS = {
  small: ['房间', '室内', '办公室', '卧室', '厨房', '浴室', '车内', '电梯', '小房间', '单间'],
  medium: ['街道', '客厅', '餐厅', '商店', '学校', '医院', '公园', '院子', '走廊', '大厅'],
  large: ['广场', '机场', '车站', '森林', '山脉', '沙漠', '海洋', '城市', '建筑群', '工厂'],
  epic: ['战场', '皇宫', '太空', '异世界', '千军', '人群', '爆炸', '灾难', '世界', '宇宙'],
}

export const LIGHTING_KEYWORDS = {
  basic: ['白天', '自然光', '窗边', '明亮', '日光'],
  standard: ['夜晚', '室内灯光', '场景灯光', '黄昏', '黎明'],
  professional: ['月光', '霓虹灯', '烛光', '火光', '闪电', '投影', '阴影'],
  cinematic: ['逆光', '剪影', '烟雾', '丁达尔', '光效', '极光', '魔法光', '圣光'],
}

export const COSTUME_KEYWORDS = {
  simple: ['T恤', '牛仔裤', '西装', '衬衫', '裙子', '日常', '现代'],
  moderate: ['旗袍', '军装', '古装', '校服', '制服', '年代', '复古'],
  complex: ['盔甲', '龙袍', '婚纱', '礼服', '科幻服', '超级英雄', '魔法袍'],
  elaborate: ['皇冠', '王冠', '机甲', '翅膀', '变身', '神祇', '精灵', '妖怪'],
}

export const VFX_KEYWORDS = {
  none: ['实拍', '真实', '日常'],
  minimal: ['回忆', '闪回', '慢动作', '快进', '调色'],
  moderate: ['爆炸', '火焰', '烟雾', '魔法', '超能力', '绿幕', '合成'],
  heavy: ['巨龙', '怪兽', '宇宙飞船', '机器人', '世界末日', '时空穿越', '平行宇宙', '毁天灭地'],
}

export const ACTOR_KEYWORDS = [
  '看着', '说', '对话', '走进', '跑出', '站着', '坐下', '转身', '走向',
  '拿起', '递给', '凝视', '微笑', '皱眉', '哭泣', '微笑', '喊道',
]

export const BUDGET_SUGGESTION_TEMPLATES = {
  actor: [
    { pattern: '减少演员数量', impact: 'medium' as const, savingPercent: 0.2 },
    { pattern: '使用非专业演员', impact: 'high' as const, savingPercent: 0.4 },
    { pattern: '合并角色', impact: 'medium' as const, savingPercent: 0.25 },
  ],
  location: [
    { pattern: '改用更便宜的场地', impact: 'low' as const, savingPercent: 0.3 },
    { pattern: '选择免费外景', impact: 'low' as const, savingPercent: 0.5 },
    { pattern: '使用绿幕替代实景', impact: 'medium' as const, savingPercent: 0.4 },
  ],
  lighting: [
    { pattern: '利用自然光', impact: 'low' as const, savingPercent: 0.4 },
    { pattern: '简化灯光布置', impact: 'medium' as const, savingPercent: 0.3 },
    { pattern: '调整拍摄时间', impact: 'low' as const, savingPercent: 0.25 },
  ],
  costume: [
    { pattern: '使用现有服装', impact: 'low' as const, savingPercent: 0.5 },
    { pattern: '简化服装设计', impact: 'medium' as const, savingPercent: 0.35 },
    { pattern: '租赁替代定制', impact: 'medium' as const, savingPercent: 0.4 },
  ],
  vfx: [
    { pattern: '减少特效镜头', impact: 'high' as const, savingPercent: 0.6 },
    { pattern: '使用实拍替代CG', impact: 'high' as const, savingPercent: 0.5 },
    { pattern: '简化特效效果', impact: 'medium' as const, savingPercent: 0.35 },
  ],
  crew: [
    { pattern: '精简工作人员', impact: 'medium' as const, savingPercent: 0.2 },
    { pattern: '使用学生团队', impact: 'high' as const, savingPercent: 0.5 },
    { pattern: '延长拍摄周期', impact: 'low' as const, savingPercent: 0.15 },
  ],
}
