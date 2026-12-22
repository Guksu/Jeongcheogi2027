import { describe, expect, it } from 'vitest'
import {
  allEvents,
  daysUntil,
  eventState,
  examSchedule,
  nextEvent,
  roundEvents,
  roundFits,
  type ExamSchedule,
} from './examSchedule'

const schedule: ExamSchedule = {
  year: 2027,
  verified: false,
  source: '',
  note: '',
  sourceUrl: '',
  rounds: [
    {
      round: 1,
      writtenApply: ['2027-01-18', '2027-01-21'],
      writtenExam: ['2027-02-12', '2027-03-02'],
      writtenResult: '2027-03-10',
      practicalApply: ['2027-03-22', '2027-03-25'],
      practicalExam: ['2027-04-17', '2027-05-04'],
      finalResult: ['2027-06-04', '2027-06-11'],
    },
    {
      round: 2,
      writtenApply: ['2027-04-12', '2027-04-15'],
      writtenExam: ['2027-05-07', '2027-05-26'],
      writtenResult: '2027-06-02',
      practicalApply: ['2027-06-15', '2027-06-18'],
      practicalExam: ['2027-07-10', '2027-07-28'],
      finalResult: ['2027-09-03', '2027-09-10'],
    },
  ],
}

describe('roundEvents', () => {
  it('한 회차의 일정 여섯 가지를 시간 순서대로 돌려준다', () => {
    const events = roundEvents(schedule.rounds[0])
    expect(events.map((e) => e.key)).toEqual([
      'writtenApply',
      'writtenExam',
      'writtenResult',
      'practicalApply',
      'practicalExam',
      'finalResult',
    ])
    expect(events[0]).toMatchObject({ round: 1, from: '2027-01-18', to: '2027-01-21' })
  })

  it('하루짜리 일정은 시작과 끝이 같다', () => {
    const result = roundEvents(schedule.rounds[0])[2]
    expect(result.from).toBe('2027-03-10')
    expect(result.to).toBe('2027-03-10')
    expect(result.either).toBe(false)
  })

  it('최종 합격자 발표는 두 날짜 가운데 하루로 표시한다', () => {
    const final = roundEvents(schedule.rounds[0])[5]
    expect(final).toMatchObject({ from: '2027-06-04', to: '2027-06-11', either: true })
  })
})

describe('allEvents', () => {
  it('회차가 겹쳐도 시작일 순서로 줄 세운다', () => {
    const froms = allEvents(schedule).map((e) => e.from)
    expect(froms).toEqual([...froms].sort())
    // 2회 필기 접수(4.12)는 1회 실기 시험(4.17)보다 앞이다
    const keys = allEvents(schedule).map((e) => `${e.round}-${e.key}`)
    expect(keys.indexOf('2-writtenApply')).toBeLessThan(keys.indexOf('1-practicalExam'))
  })
})

describe('eventState', () => {
  const exam = roundEvents(schedule.rounds[0])[1]
  it('기간 앞이면 upcoming, 기간 안(첫날·마지막 날 포함)이면 now, 지나면 past', () => {
    expect(eventState(exam, '2027-02-11')).toBe('upcoming')
    expect(eventState(exam, '2027-02-12')).toBe('now')
    expect(eventState(exam, '2027-03-02')).toBe('now')
    expect(eventState(exam, '2027-03-03')).toBe('past')
  })
})

describe('nextEvent', () => {
  it('아직 끝나지 않은 가장 가까운 일정을 돌려준다', () => {
    expect(nextEvent(schedule, '2026-12-22')).toMatchObject({ round: 1, key: 'writtenApply' })
    expect(nextEvent(schedule, '2027-01-20')).toMatchObject({ round: 1, key: 'writtenApply' })
    expect(nextEvent(schedule, '2027-01-22')).toMatchObject({ round: 1, key: 'writtenExam' })
  })

  it('모두 지났으면 null', () => {
    expect(nextEvent(schedule, '2027-09-11')).toBeNull()
  })
})

describe('daysUntil', () => {
  const apply = roundEvents(schedule.rounds[0])[0]
  it('시작까지 남은 날 수. 해를 넘겨도 맞다', () => {
    expect(daysUntil(apply, '2026-12-22')).toBe(27)
  })
  it('이미 시작했으면 0', () => {
    expect(daysUntil(apply, '2027-01-19')).toBe(0)
  })
})

describe('roundFits', () => {
  it('로드맵이 끝나는 날과 필기 시험 첫날 사이의 날 수를 회차별로 돌려준다', () => {
    expect(roundFits(schedule, '2027-02-08', '2026-12-22')).toEqual([
      { round: 1, examFrom: '2027-02-12', spareDays: 4 },
      { round: 2, examFrom: '2027-05-07', spareDays: 88 },
    ])
  })

  it('시험 시작 뒤에 끝나면 0이나 음수', () => {
    expect(roundFits(schedule, '2027-02-20', '2026-12-22')[0].spareDays).toBe(-8)
  })

  it('필기 시험이 이미 시작된 회차는 뺀다', () => {
    expect(roundFits(schedule, '2027-04-01', '2027-02-12').map((f) => f.round)).toEqual([2])
  })
})

describe('기본 일정 데이터', () => {
  it('회차마다 일정이 시간 순서대로 이어지고 기간의 첫날이 마지막 날보다 늦지 않다', () => {
    expect(examSchedule.rounds.length).toBeGreaterThan(0)
    for (const round of examSchedule.rounds) {
      const events = roundEvents(round)
      for (const event of events) {
        expect(event.from).toMatch(/^\d{4}-\d{2}-\d{2}$/)
        expect(event.from <= event.to).toBe(true)
      }
      for (let i = 1; i < events.length; i++) {
        expect(events[i - 1].to < events[i].from).toBe(true)
      }
    }
  })
})
