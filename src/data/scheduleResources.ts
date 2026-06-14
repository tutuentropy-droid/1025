import type { Actor, Location, Equipment, ScheduleConstraint, TeamMember, CityTravelInfo, WeatherType } from '@/types'

export const DEFAULT_ACTORS: Actor[] = [
  {
    id: 'actor-1',
    name: '张明远',
    role: '男主角',
    color: '#F59E0B',
    dailyRate: 50000,
    availability: ['2026-06-15', '2026-06-16', '2026-06-17', '2026-06-18', '2026-06-19', '2026-06-20', '2026-06-21'],
    skills: ['动作戏', '哭戏', '骑马'],
  },
  {
    id: 'actor-2',
    name: '李雨薇',
    role: '女主角',
    color: '#EC4899',
    dailyRate: 45000,
    availability: ['2026-06-15', '2026-06-16', '2026-06-18', '2026-06-19', '2026-06-20', '2026-06-21'],
    skills: ['情感戏', '舞蹈'],
  },
  {
    id: 'actor-3',
    name: '王建国',
    role: '男配角',
    color: '#10B981',
    dailyRate: 20000,
    availability: ['2026-06-15', '2026-06-16', '2026-06-17', '2026-06-18', '2026-06-19'],
    skills: ['喜剧', '武打'],
  },
  {
    id: 'actor-4',
    name: '陈思琪',
    role: '女配角',
    color: '#8B5CF6',
    dailyRate: 18000,
    availability: ['2026-06-16', '2026-06-17', '2026-06-18', '2026-06-20', '2026-06-21'],
    skills: ['唱歌', '表演'],
  },
  {
    id: 'actor-5',
    name: '刘大海',
    role: '反派',
    color: '#EF4444',
    dailyRate: 25000,
    availability: ['2026-06-15', '2026-06-17', '2026-06-19', '2026-06-20', '2026-06-21'],
    skills: ['动作戏', '反派角色'],
  },
]

export const DEFAULT_LOCATIONS: Location[] = [
  {
    id: 'loc-1',
    name: '现代公寓内景',
    city: '北京',
    address: '朝阳区望京SOHO',
    dailyCost: 8000,
    capacity: 30,
    availableTimes: ['08:00-22:00'],
    indoor: true,
    hasPower: true,
    hasRestroom: true,
  },
  {
    id: 'loc-2',
    name: '城市街道外景',
    city: '北京',
    address: '东城区南锣鼓巷',
    dailyCost: 15000,
    capacity: 50,
    availableTimes: ['06:00-20:00'],
    indoor: false,
    hasPower: false,
    hasRestroom: true,
  },
  {
    id: 'loc-3',
    name: '咖啡馆内景',
    city: '北京',
    address: '海淀区五道口',
    dailyCost: 6000,
    capacity: 20,
    availableTimes: ['09:00-23:00'],
    indoor: true,
    hasPower: true,
    hasRestroom: true,
  },
  {
    id: 'loc-4',
    name: '山顶公园',
    city: '北京',
    address: '石景山区八大处公园',
    dailyCost: 12000,
    capacity: 100,
    availableTimes: ['06:00-18:00'],
    indoor: false,
    hasPower: false,
    hasRestroom: true,
  },
  {
    id: 'loc-5',
    name: '老上海弄堂',
    city: '上海',
    address: '黄浦区田子坊',
    dailyCost: 20000,
    capacity: 40,
    availableTimes: ['07:00-19:00'],
    indoor: false,
    hasPower: true,
    hasRestroom: true,
  },
  {
    id: 'loc-6',
    name: '外滩夜景',
    city: '上海',
    address: '黄浦区外滩',
    dailyCost: 25000,
    capacity: 80,
    availableTimes: ['18:00-23:00'],
    indoor: false,
    hasPower: true,
    hasRestroom: true,
  },
]

export const DEFAULT_EQUIPMENT: Equipment[] = [
  { id: 'cam-1', name: 'ARRI Alexa Mini', category: 'camera', dailyCost: 3500, quantity: 2, available: true },
  { id: 'cam-2', name: 'RED Epic-W', category: 'camera', dailyCost: 2800, quantity: 1, available: true },
  { id: 'light-1', name: 'ARRI M18 灯', category: 'lighting', dailyCost: 800, quantity: 4, available: true },
  { id: 'light-2', name: 'Kino Flo 4尺', category: 'lighting', dailyCost: 500, quantity: 6, available: true },
  { id: 'light-3', name: 'LED 补光灯', category: 'lighting', dailyCost: 200, quantity: 10, available: true },
  { id: 'sound-1', name: 'Sound Devices 688', category: 'sound', dailyCost: 600, quantity: 1, available: true },
  { id: 'sound-2', name: 'Sennheiser MKH416', category: 'sound', dailyCost: 300, quantity: 2, available: true },
  { id: 'grip-1', name: '轨道车', category: 'grip', dailyCost: 400, quantity: 1, available: true },
  { id: 'grip-2', name: '斯坦尼康', category: 'grip', dailyCost: 800, quantity: 1, available: true },
  { id: 'grip-3', name: '摇臂', category: 'grip', dailyCost: 1200, quantity: 1, available: true },
]

export const DEFAULT_CONSTRAINTS: ScheduleConstraint = {
  startDate: '2026-06-15',
  endDate: '2026-06-21',
  workStartTime: '07:00',
  workEndTime: '19:00',
  lunchBreak: { start: '12:00', duration: 60 },
  maxShotsPerDay: 8,
  minSetupTime: 30,
  preferSameLocationGrouping: true,
  considerWeather: true,
  travelTimeBetweenCities: 180,
}

export const DEFAULT_TEAM_MEMBERS: TeamMember[] = [
  { id: 'tm-1', name: '张导', role: '导演', department: 'direction', phone: '13800000001', email: 'director@film.com', callTime: '06:30', wrapTime: '20:00', assignedShots: [] },
  { id: 'tm-2', name: '李摄影', role: '摄影指导', department: 'cinematography', phone: '13800000002', email: 'dp@film.com', callTime: '06:00', wrapTime: '19:30', assignedShots: [] },
  { id: 'tm-3', name: '王录音', role: '录音师', department: 'sound', phone: '13800000003', email: 'sound@film.com', callTime: '06:30', wrapTime: '19:00', assignedShots: [] },
  { id: 'tm-4', name: '赵美术', role: '美术指导', department: 'art', phone: '13800000004', email: 'art@film.com', callTime: '06:00', wrapTime: '19:00', assignedShots: [] },
  { id: 'tm-5', name: '陈制片', role: '制片主任', department: 'production', phone: '13800000005', email: 'producer@film.com', callTime: '05:30', wrapTime: '21:00', assignedShots: [] },
]

export const CITY_TRAVEL_INFO: CityTravelInfo[] = [
  { fromCity: '北京', toCity: '上海', travelTime: 150, travelCost: 800, travelMethod: 'flight' },
  { fromCity: '上海', toCity: '北京', travelTime: 150, travelCost: 800, travelMethod: 'flight' },
]

export const WEATHER_ICONS: Record<WeatherType, string> = {
  sunny: '☀️',
  cloudy: '☁️',
  rainy: '🌧️',
  snowy: '❄️',
  windy: '💨',
  foggy: '🌫️',
}

export const WEATHER_LABELS: Record<WeatherType, string> = {
  sunny: '晴天',
  cloudy: '多云',
  rainy: '雨天',
  snowy: '雪天',
  windy: '大风',
  foggy: '雾天',
}

export const TIME_OF_DAY_LABELS: Record<string, string> = {
  morning: '上午',
  afternoon: '下午',
  evening: '傍晚',
  night: '夜晚',
  any: '任意时间',
}
