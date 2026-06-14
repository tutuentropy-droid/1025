import type {
  Shot,
  ShotScheduleInfo,
  ScheduleDay,
  ScheduledShot,
  Actor,
  Location,
  Equipment,
  ScheduleConstraint,
  ResourceConflict,
  WeatherType,
  TimeOfDayType,
  TeamMember,
} from '@/types'

function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

function minutesToTime(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`
}

function addDays(dateStr: string, days: number): string {
  const date = new Date(dateStr)
  date.setDate(date.getDate() + days)
  return date.toISOString().split('T')[0]
}

function getDayOfWeek(dateStr: string): string {
  const days = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  const date = new Date(dateStr)
  return days[date.getDay()]
}

function getDateRange(startDate: string, endDate: string): string[] {
  const dates: string[] = []
  let current = startDate
  while (current <= endDate) {
    dates.push(current)
    current = addDays(current, 1)
  }
  return dates
}

function generateWeather(date: string): WeatherType {
  const seed = date.split('-').reduce((acc, val) => acc + parseInt(val), 0)
  const weathers: WeatherType[] = ['sunny', 'sunny', 'sunny', 'cloudy', 'cloudy', 'rainy', 'foggy']
  return weathers[seed % weathers.length]
}

function isWeatherGood(weather: WeatherType): boolean {
  return weather === 'sunny' || weather === 'cloudy'
}

function estimateShotDuration(shot: Shot): number {
  const baseDuration = 45
  const contentFactor = Math.min(shot.content.length / 20, 3) * 15
  const emotionIntensityFactor = shot.emotionIntensity * 10
  return Math.round(baseDuration + contentFactor + emotionIntensityFactor)
}

function guessTimeOfDay(shot: Shot): TimeOfDayType {
  const content = shot.content
  if (content.includes('夜') || content.includes('晚') || content.includes('月光') || content.includes('星空') || content.includes('路灯')) {
    return 'night'
  }
  if (content.includes('黄昏') || content.includes('日落') || content.includes('傍晚') || content.includes('夕阳')) {
    return 'evening'
  }
  if (content.includes('上午') || content.includes('清晨') || content.includes('早晨') || content.includes('朝阳')) {
    return 'morning'
  }
  if (content.includes('下午') || content.includes('午后') || content.includes('烈日')) {
    return 'afternoon'
  }
  return 'any'
}

function isWeatherSensitive(shot: Shot, _locations: Location[]): boolean {
  const size = shot.shotSize
  if (size === 'long' || size === 'extremeLong') return true
  const content = shot.content
  if (content.includes('雨') || content.includes('雪') || content.includes('风')) return true
  return false
}

function guessActors(shot: Shot, allActors: Actor[]): string[] {
  const actors: string[] = []
  const content = shot.content

  const actorMapping: Record<string, string[]> = {
    'actor-1': ['他', '男人', '男主', '张明远', '远'],
    'actor-2': ['她', '女人', '女主', '李雨薇', '薇'],
    'actor-3': ['他', '配角', '王建国', '建'],
    'actor-4': ['她', '女配', '陈思琪', '琪'],
    'actor-5': ['反派', '坏人', '刘大海', '海'],
  }

  for (const actor of allActors) {
    const keywords = actorMapping[actor.id] || []
    if (keywords.some((kw) => content.includes(kw))) {
      actors.push(actor.id)
    }
  }

  if (actors.length === 0) {
    actors.push(allActors[0]?.id || 'actor-1')
  }

  return actors
}

function guessLocation(shot: Shot, locations: Location[]): string {
  const content = shot.content
  const indoor = content.includes('房间') || content.includes('屋') || content.includes('室内') || content.includes('咖啡馆') || content.includes('公寓') || content.includes('家')

  if (content.includes('咖啡馆') || content.includes('咖啡')) {
    const cafe = locations.find((l) => l.name.includes('咖啡'))
    if (cafe) return cafe.id
  }

  if (content.includes('街') || content.includes('路') || content.includes('街道')) {
    const street = locations.find((l) => l.name.includes('街道'))
    if (street) return street.id
  }

  if (content.includes('山顶') || content.includes('公园') || content.includes('山')) {
    const park = locations.find((l) => l.name.includes('山顶') || l.name.includes('公园'))
    if (park) return park.id
  }

  if (content.includes('弄堂') || content.includes('上海')) {
    const alley = locations.find((l) => l.name.includes('弄堂'))
    if (alley) return alley.id
  }

  if (content.includes('外滩') || (content.includes('夜景') && content.includes('上海'))) {
    const bund = locations.find((l) => l.name.includes('外滩'))
    if (bund) return bund.id
  }

  if (indoor) {
    const apartment = locations.find((l) => l.name.includes('公寓'))
    if (apartment) return apartment.id
  }

  return locations[0]?.id || 'loc-1'
}

function guessEquipment(shot: Shot, equipment: Equipment[]): string[] {
  const eq: string[] = []
  const size = shot.shotSize

  eq.push(equipment.find((e) => e.category === 'camera')?.id || 'cam-1')
  eq.push(equipment.find((e) => e.id === 'sound-1')?.id || 'sound-1')
  eq.push(equipment.find((e) => e.id === 'sound-2')?.id || 'sound-2')

  if (size === 'long' || size === 'extremeLong') {
    eq.push(equipment.find((e) => e.id === 'grip-3')?.id || 'grip-3')
  }

  if (shot.shotSize === 'medium') {
    eq.push(equipment.find((e) => e.id === 'grip-1')?.id || 'grip-1')
  }

  if (shot.emotionIntensity > 0.7) {
    eq.push(equipment.find((e) => e.id === 'light-1')?.id || 'light-1')
    eq.push(equipment.find((e) => e.id === 'light-2')?.id || 'light-2')
  }

  const ledLight = equipment.find((e) => e.id === 'light-3')
  if (ledLight) eq.push(ledLight.id)

  return [...new Set(eq)]
}

function getPriority(shot: Shot): 'high' | 'medium' | 'low' {
  if (shot.emotionIntensity > 0.8) return 'high'
  if (shot.emotionIntensity > 0.5) return 'medium'
  return 'low'
}

export function generateShotScheduleInfo(shots: Shot[], actors: Actor[], locations: Location[], equipment: Equipment[]): ShotScheduleInfo[] {
  return shots.map((shot) => {
    const estimatedDuration = estimateShotDuration(shot)
    return {
      shotId: shot.id,
      shotIndex: shot.index,
      content: shot.content,
      estimatedDuration,
      actors: guessActors(shot, actors),
      locationId: guessLocation(shot, locations),
      equipment: guessEquipment(shot, equipment),
      timeOfDay: guessTimeOfDay(shot),
      weatherSensitive: isWeatherSensitive(shot, locations),
      priority: getPriority(shot),
      setupTime: Math.max(15, Math.round(estimatedDuration * 0.3)),
    }
  })
}

export function detectConflicts(scheduleDays: ScheduleDay[], actors: Actor[], locations: Location[], equipment: Equipment[]): ResourceConflict[] {
  const conflicts: ResourceConflict[] = []

  for (const day of scheduleDays) {
    for (let i = 0; i < day.shots.length; i++) {
      for (let j = i + 1; j < day.shots.length; j++) {
        const shotA = day.shots[i]
        const shotB = day.shots[j]

        const aStart = timeToMinutes(shotA.startTime)
        const aEnd = timeToMinutes(shotA.endTime)
        const bStart = timeToMinutes(shotB.startTime)
        const bEnd = timeToMinutes(shotB.endTime)

        const timeOverlap = aStart < bEnd && bStart < aEnd

        if (!timeOverlap) continue

        for (const actorId of shotA.actors) {
          if (shotB.actors.includes(actorId)) {
            const actor = actors.find((a) => a.id === actorId)
            conflicts.push({
              type: 'actor',
              resourceId: actorId,
              resourceName: actor?.name || actorId,
              shotA: { shotId: shotA.shotId, shotIndex: shotA.shotIndex, time: shotA.startTime },
              shotB: { shotId: shotB.shotId, shotIndex: shotB.shotIndex, time: shotB.startTime },
              severity: 'error',
              description: `演员 ${actor?.name || actorId} 在同一时间出现在两个场景中`,
            })
          }
        }

        if (shotA.locationId === shotB.locationId) {
          const location = locations.find((l) => l.id === shotA.locationId)
          conflicts.push({
            type: 'location',
            resourceId: shotA.locationId,
            resourceName: location?.name || shotA.locationId,
            shotA: { shotId: shotA.shotId, shotIndex: shotA.shotIndex, time: shotA.startTime },
            shotB: { shotId: shotB.shotId, shotIndex: shotB.shotIndex, time: shotB.startTime },
            severity: 'error',
            description: `场地 ${location?.name || shotA.locationId} 被两个场景同时占用`,
          })
        }

        for (const eqId of shotA.equipment) {
          if (shotB.equipment.includes(eqId)) {
            const eq = equipment.find((e) => e.id === eqId)
            const eqItem = equipment.find((e) => e.id === eqId)
            if (eqItem && eqItem.quantity <= 1) {
              conflicts.push({
                type: 'equipment',
                resourceId: eqId,
                resourceName: eq?.name || eqId,
                shotA: { shotId: shotA.shotId, shotIndex: shotA.shotIndex, time: shotA.startTime },
                shotB: { shotId: shotB.shotId, shotIndex: shotB.shotIndex, time: shotB.startTime },
                severity: 'warning',
                description: `设备 ${eq?.name || eqId} 可能存在资源紧张`,
              })
            }
          }
        }
      }
    }
  }

  return conflicts
}

function isActorAvailable(actorId: string, date: string, actors: Actor[]): boolean {
  const actor = actors.find((a) => a.id === actorId)
  if (!actor) return true
  return actor.availability.includes(date)
}

function canShootInTimeOfDay(shot: ShotScheduleInfo, dayPart: 'morning' | 'afternoon' | 'evening' | 'night'): boolean {
  if (shot.timeOfDay === 'any') return true
  if (shot.timeOfDay === dayPart) return true
  if (shot.timeOfDay === 'morning' && dayPart === 'morning') return true
  if (shot.timeOfDay === 'afternoon' && dayPart === 'afternoon') return true
  if (shot.timeOfDay === 'evening' && dayPart === 'evening') return true
  if (shot.timeOfDay === 'night' && dayPart === 'night') return true
  return false
}

export function generateSchedule(
  shotInfos: ShotScheduleInfo[],
  actors: Actor[],
  locations: Location[],
  equipment: Equipment[],
  constraints: ScheduleConstraint,
): { scheduleDays: ScheduleDay[]; conflicts: ResourceConflict[] } {
  const dateRange = getDateRange(constraints.startDate, constraints.endDate)
  const scheduleDays: ScheduleDay[] = []
  const remainingShots = [...shotInfos].sort((a, b) => {
    const priorityOrder = { high: 0, medium: 1, low: 2 }
    return priorityOrder[a.priority] - priorityOrder[b.priority]
  })

  let currentCity = locations.find((l) => l.id === remainingShots[0]?.locationId)?.city || locations[0]?.city || '北京'

  for (const date of dateRange) {
    if (remainingShots.length === 0) break

    const weather = generateWeather(date)
    const dayOfWeek = getDayOfWeek(date)
    const workStart = timeToMinutes(constraints.workStartTime)
    const workEnd = timeToMinutes(constraints.workEndTime)
    const lunchStart = timeToMinutes(constraints.lunchBreak.start)
    const lunchEnd = lunchStart + constraints.lunchBreak.duration

    const dayShots: ScheduledShot[] = []
    let currentTime = workStart
    let shotsScheduled = 0

    const availableShots = remainingShots.filter((shot) => {
      const allActorsAvailable = shot.actors.every((actorId) => isActorAvailable(actorId, date, actors))
      if (!allActorsAvailable) return false

      if (constraints.considerWeather && shot.weatherSensitive && !isWeatherGood(weather)) {
        return false
      }

      return true
    })

    const locationGroups = new Map<string, ShotScheduleInfo[]>()
    for (const shot of availableShots) {
      const loc = locations.find((l) => l.id === shot.locationId)
      if (!loc) continue
      if (!locationGroups.has(shot.locationId)) {
        locationGroups.set(shot.locationId, [])
      }
      locationGroups.get(shot.locationId)!.push(shot)
    }

    const sortedLocationIds = Array.from(locationGroups.entries())
      .sort((a, b) => b[1].length - a[1].length)
      .map(([locId]) => locId)

    for (const locId of sortedLocationIds) {
      if (shotsScheduled >= constraints.maxShotsPerDay) break
      if (remainingShots.length === 0) break

      const loc = locations.find((l) => l.id === locId)
      if (!loc) continue

      if (loc.city !== currentCity) {
        currentCity = loc.city
        currentTime += constraints.travelTimeBetweenCities
        if (currentTime >= workEnd) break
      }

      const groupShots = locationGroups.get(locId) || []
      const sortedGroupShots = [...groupShots].sort((a, b) => {
        const priorityOrder = { high: 0, medium: 1, low: 2 }
        return priorityOrder[a.priority] - priorityOrder[b.priority]
      })

      for (const shot of sortedGroupShots) {
        if (shotsScheduled >= constraints.maxShotsPerDay) break
        if (!remainingShots.find((s) => s.shotId === shot.shotId)) continue

        const totalDuration = shot.setupTime + shot.estimatedDuration

        if (currentTime + totalDuration > workEnd) continue

        const shotEndTime = currentTime + totalDuration
        if (currentTime < lunchEnd && shotEndTime > lunchStart) {
          currentTime = lunchEnd
        }

        if (currentTime + totalDuration > workEnd) continue

        const midTime = currentTime + shot.setupTime + shot.estimatedDuration / 2
        let dayPart: 'morning' | 'afternoon' | 'evening' | 'night' = 'morning'
        if (midTime >= timeToMinutes('18:00')) dayPart = 'evening'
        else if (midTime >= timeToMinutes('17:00')) dayPart = 'afternoon'
        else if (midTime >= timeToMinutes('12:00')) dayPart = 'afternoon'
        else if (midTime >= timeToMinutes('06:00')) dayPart = 'morning'

        if (!canShootInTimeOfDay(shot, dayPart)) continue

        const scheduledShot: ScheduledShot = {
          shotId: shot.shotId,
          shotIndex: shot.shotIndex,
          startTime: minutesToTime(currentTime),
          endTime: minutesToTime(currentTime + totalDuration),
          duration: totalDuration,
          content: shot.content,
          locationId: shot.locationId,
          actors: shot.actors,
          equipment: shot.equipment,
          setupStartTime: minutesToTime(currentTime),
          notes: shot.notes,
        }

        dayShots.push(scheduledShot)
        currentTime += totalDuration
        shotsScheduled++

        const idx = remainingShots.findIndex((s) => s.shotId === shot.shotId)
        if (idx > -1) {
          remainingShots.splice(idx, 1)
        }
      }
    }

    const totalMinutes = dayShots.length > 0 ? timeToMinutes(dayShots[dayShots.length - 1].endTime) - workStart : 0

    scheduleDays.push({
      date,
      dayOfWeek,
      weather,
      sunrise: '05:30',
      sunset: '19:30',
      shots: dayShots,
      totalHours: Math.round(totalMinutes / 60 * 10) / 10,
      city: currentCity,
    })
  }

  const conflicts = detectConflicts(scheduleDays, actors, locations, equipment)

  return { scheduleDays, conflicts }
}

export function reorderShotInDay(
  scheduleDays: ScheduleDay[],
  date: string,
  fromIndex: number,
  toIndex: number,
  constraints: ScheduleConstraint,
): ScheduleDay[] {
  const newDays = [...scheduleDays]
  const dayIdx = newDays.findIndex((d) => d.date === date)
  if (dayIdx === -1) return newDays

  const day = { ...newDays[dayIdx] }
  const shots = [...day.shots]

  if (fromIndex < 0 || fromIndex >= shots.length || toIndex < 0 || toIndex >= shots.length) {
    return newDays
  }

  const [removed] = shots.splice(fromIndex, 1)
  shots.splice(toIndex, 0, removed)

  let currentTime = timeToMinutes(constraints.workStartTime)
  const lunchStart = timeToMinutes(constraints.lunchBreak.start)
  const lunchEnd = lunchStart + constraints.lunchBreak.duration

  for (let i = 0; i < shots.length; i++) {
    const shot = { ...shots[i] }
    const duration = shot.duration

    if (currentTime + duration > lunchStart && currentTime < lunchEnd) {
      currentTime = lunchEnd
    }

    shot.startTime = minutesToTime(currentTime)
    shot.endTime = minutesToTime(currentTime + duration)
    shot.setupStartTime = minutesToTime(currentTime)
    shots[i] = shot

    currentTime += duration
  }

  day.shots = shots
  newDays[dayIdx] = day

  return newDays
}

export function moveShotToDay(
  scheduleDays: ScheduleDay[],
  shotId: string,
  fromDate: string,
  toDate: string,
  toIndex: number,
  constraints: ScheduleConstraint,
  locations: Location[],
): ScheduleDay[] {
  let newDays = [...scheduleDays]
  const fromDayIdx = newDays.findIndex((d) => d.date === fromDate)
  const toDayIdx = newDays.findIndex((d) => d.date === toDate)

  if (fromDayIdx === -1 || toDayIdx === -1) return newDays

  const fromDay = { ...newDays[fromDayIdx] }
  const fromShots = [...fromDay.shots]
  const shotIdx = fromShots.findIndex((s) => s.shotId === shotId)
  if (shotIdx === -1) return newDays

  const [shot] = fromShots.splice(shotIdx, 1)
  fromDay.shots = fromShots
  newDays[fromDayIdx] = fromDay

  const toDay = { ...newDays[toDayIdx] }
  const toShots = [...toDay.shots]
  toShots.splice(Math.min(toIndex, toShots.length), 0, shot)
  toDay.shots = toShots
  newDays[toDayIdx] = toDay

  const fromLoc = locations.find((l) => l.id === shot.locationId)
  const firstToShot = toShots[0]
  if (firstToShot && fromLoc) {
    const firstLoc = locations.find((l) => l.id === firstToShot.locationId)
    if (firstLoc && firstLoc.city !== fromLoc.city) {
      toDay.city = fromLoc.city
    }
  }

  newDays = recalculateDayTimes(newDays, toDate, constraints)
  newDays = recalculateDayTimes(newDays, fromDate, constraints)

  return newDays
}

function recalculateDayTimes(scheduleDays: ScheduleDay[], date: string, constraints: ScheduleConstraint): ScheduleDay[] {
  const newDays = [...scheduleDays]
  const dayIdx = newDays.findIndex((d) => d.date === date)
  if (dayIdx === -1) return newDays

  const day = { ...newDays[dayIdx] }
  const shots = [...day.shots]

  let currentTime = timeToMinutes(constraints.workStartTime)
  const lunchStart = timeToMinutes(constraints.lunchBreak.start)
  const lunchEnd = lunchStart + constraints.lunchBreak.duration

  for (let i = 0; i < shots.length; i++) {
    const shot = { ...shots[i] }
    const duration = shot.duration

    if (currentTime + duration > lunchStart && currentTime < lunchEnd) {
      currentTime = lunchEnd
    }

    shot.startTime = minutesToTime(currentTime)
    shot.endTime = minutesToTime(currentTime + duration)
    shot.setupStartTime = minutesToTime(currentTime)
    shots[i] = shot

    currentTime += duration
  }

  const workStart = timeToMinutes(constraints.workStartTime)
  const totalMinutes = shots.length > 0 ? timeToMinutes(shots[shots.length - 1].endTime) - workStart : 0
  day.shots = shots
  day.totalHours = Math.round(totalMinutes / 60 * 10) / 10
  newDays[dayIdx] = day

  return newDays
}

export function getResourceUtilization(scheduleDays: ScheduleDay[], resourceType: 'actor' | 'location' | 'equipment', resourceId: string): { date: string; hours: number; shotCount: number }[] {
  const utilization: { date: string; hours: number; shotCount: number }[] = []

  for (const day of scheduleDays) {
    let hours = 0
    let shotCount = 0

    for (const shot of day.shots) {
      let hasResource = false
      if (resourceType === 'actor') {
        hasResource = shot.actors.includes(resourceId)
      } else if (resourceType === 'location') {
        hasResource = shot.locationId === resourceId
      } else if (resourceType === 'equipment') {
        hasResource = shot.equipment.includes(resourceId)
      }

      if (hasResource) {
        const start = timeToMinutes(shot.startTime)
        const end = timeToMinutes(shot.endTime)
        hours += (end - start) / 60
        shotCount++
      }
    }

    utilization.push({ date: day.date, hours: Math.round(hours * 10) / 10, shotCount })
  }

  return utilization
}

export function assignTeamMembersToShots(scheduleDays: ScheduleDay[], teamMembers: TeamMember[]): TeamMember[] {
  const updatedMembers = teamMembers.map((m) => ({ ...m, assignedShots: [] as string[] }))

  for (const day of scheduleDays) {
    for (const shot of day.shots) {
      for (const member of updatedMembers) {
        if (member.department !== 'acting') {
          member.assignedShots.push(shot.shotId)
        }
      }
    }
  }

  return updatedMembers
}

export function getCrossCityShootingInfo(scheduleDays: ScheduleDay[], _locations: Location[]): {
  cities: string[]
  transitions: { fromDate: string; toDate: string; fromCity: string; toCity: string }[]
  totalTravelDays: number
} {
  const cities = new Set<string>()
  const transitions: { fromDate: string; toDate: string; fromCity: string; toCity: string }[] = []

  let prevCity: string | null = null
  let prevDate: string | null = null

  for (const day of scheduleDays) {
    cities.add(day.city)

    if (prevCity && prevCity !== day.city) {
      transitions.push({
        fromDate: prevDate!,
        toDate: day.date,
        fromCity: prevCity,
        toCity: day.city,
      })
    }

    prevCity = day.city
    prevDate = day.date
  }

  return {
    cities: Array.from(cities),
    transitions,
    totalTravelDays: transitions.length,
  }
}
