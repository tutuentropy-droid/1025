import type { ScheduleDay, Actor, Location, Equipment, ExportOption, TeamMember } from '@/types'
import { WEATHER_LABELS } from '@/data/scheduleResources'

export function exportScheduleToCSV(
  scheduleDays: ScheduleDay[],
  actors: Actor[],
  locations: Location[],
  equipment: Equipment[],
  _teamMembers: TeamMember[],
  options: ExportOption,
): string {
  const rows: string[] = []
  const headers: string[] = ['日期', '星期', '天气', '时间', '场景序号', '内容', '场地', '城市']

  if (options.includeActors) headers.push('演员')
  if (options.includeEquipment) headers.push('设备')
  if (options.dailySummary) {
    rows.push(headers.join(','))
  }

  for (const day of scheduleDays) {
    if (day.shots.length === 0) continue

    if (options.dailySummary) {
      rows.push('')
      rows.push(`【${day.date} ${day.dayOfWeek}】 ${WEATHER_LABELS[day.weather]} | 拍摄${day.shots.length}场 | ${day.totalHours}小时`)
      rows.push(headers.join(','))
    }

    for (const shot of day.shots) {
      const row: string[] = [
        day.date,
        day.dayOfWeek,
        WEATHER_LABELS[day.weather],
        `${shot.startTime}-${shot.endTime}`,
        `#${shot.shotIndex + 1}`,
        `"${shot.content.replace(/"/g, '""')}"`,
        locations.find((l) => l.id === shot.locationId)?.name || shot.locationId,
        locations.find((l) => l.id === shot.locationId)?.city || '',
      ]

      if (options.includeActors) {
        const actorNames = shot.actors
          .map((aId) => actors.find((a) => a.id === aId)?.name || aId)
          .join('、')
        row.push(actorNames)
      }

      if (options.includeEquipment) {
        const eqNames = shot.equipment
          .map((eId) => equipment.find((e) => e.id === eId)?.name || eId)
          .join('、')
        row.push(eqNames)
      }

      rows.push(row.join(','))
    }
  }

  return rows.join('\n')
}

export function exportTeamRosterToCSV(teamMembers: TeamMember[], _scheduleDays: ScheduleDay[]): string {
  const rows: string[] = ['姓名', '职位', '部门', '电话', '邮箱', '出工时间', '收工时间', '分配场景数']

  for (const member of teamMembers) {
    const shotCount = member.assignedShots.length
    rows.push([
      member.name,
      member.role,
      getDepartmentLabel(member.department),
      member.phone,
      member.email,
      member.callTime,
      member.wrapTime,
      shotCount.toString(),
    ].join(','))
  }

  return rows.join('\n')
}

function getDepartmentLabel(dept: string): string {
  const labels: Record<string, string> = {
    direction: '导演组',
    cinematography: '摄影组',
    sound: '录音组',
    art: '美术组',
    production: '制片组',
    acting: '演员组',
  }
  return labels[dept] || dept
}

export function downloadCSV(content: string, filename: string): void {
  const BOM = '\uFEFF'
  const blob = new Blob([BOM + content], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export function generateScheduleSummary(scheduleDays: ScheduleDay[], locations: Location[]): {
  totalDays: number
  shootingDays: number
  totalShots: number
  totalHours: number
  locationsUsed: string[]
  cities: string[]
  avgShotsPerDay: number
} {
  const shootingDays = scheduleDays.filter((d) => d.shots.length > 0)
  const totalShots = shootingDays.reduce((sum, d) => sum + d.shots.length, 0)
  const totalHours = shootingDays.reduce((sum, d) => sum + d.totalHours, 0)

  const locationSet = new Set<string>()
  const citySet = new Set<string>()

  for (const day of shootingDays) {
    for (const shot of day.shots) {
      locationSet.add(shot.locationId)
      const loc = locations.find((l) => l.id === shot.locationId)
      if (loc) citySet.add(loc.city)
    }
  }

  const locationsUsed = Array.from(locationSet).map(
    (id) => locations.find((l) => l.id === id)?.name || id,
  )

  return {
    totalDays: scheduleDays.length,
    shootingDays: shootingDays.length,
    totalShots,
    totalHours: Math.round(totalHours * 10) / 10,
    locationsUsed,
    cities: Array.from(citySet),
    avgShotsPerDay: shootingDays.length > 0 ? Math.round(totalShots / shootingDays.length * 10) / 10 : 0,
  }
}

export function generateDailyCallSheet(day: ScheduleDay, actors: Actor[], locations: Location[], teamMembers: TeamMember[]): string {
  const lines: string[] = []

  lines.push('========================================')
  lines.push('          每日拍摄通告单')
  lines.push('========================================')
  lines.push('')
  lines.push(`日期: ${day.date} ${day.dayOfWeek}`)
  lines.push(`天气: ${WEATHER_LABELS[day.weather]}`)
  lines.push(`拍摄城市: ${day.city}`)
  lines.push(`拍摄场数: ${day.shots.length} 场`)
  lines.push(`预计工时: ${day.totalHours} 小时`)
  lines.push('')
  lines.push('----------------------------------------')
  lines.push('拍摄计划')
  lines.push('----------------------------------------')

  for (let i = 0; i < day.shots.length; i++) {
    const shot = day.shots[i]
    const loc = locations.find((l) => l.id === shot.locationId)
    const actorNames = shot.actors
      .map((aId) => actors.find((a) => a.id === aId)?.name || aId)
      .join('、')

    lines.push('')
    lines.push(`【第${i + 1}场】 #${shot.shotIndex + 1}`)
    lines.push(`时间: ${shot.startTime} - ${shot.endTime}`)
    lines.push(`场地: ${loc?.name || shot.locationId}`)
    lines.push(`地址: ${loc?.address || ''}`)
    lines.push(`内容: ${shot.content}`)
    lines.push(`演员: ${actorNames}`)
    lines.push(`时长: ${shot.duration} 分钟`)
  }

  lines.push('')
  lines.push('----------------------------------------')
  lines.push('团队成员')
  lines.push('----------------------------------------')

  const departments = ['direction', 'cinematography', 'sound', 'art', 'production']
  for (const dept of departments) {
    const deptMembers = teamMembers.filter((m) => m.department === dept)
    if (deptMembers.length > 0) {
      lines.push('')
      lines.push(getDepartmentLabel(dept) + ':')
      for (const m of deptMembers) {
        lines.push(`  ${m.name} (${m.role}) - ${m.phone}`)
      }
    }
  }

  lines.push('')
  lines.push('========================================')

  return lines.join('\n')
}
