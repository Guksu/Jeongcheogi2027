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
  noticeNo: '',
  rounds: [
    {
      round: 1,
      writtenApply: ['2027-01-18', '2027-01-21'],
      writtenExam: ['2027-02-12', '2027-03-02'],
      writtenResult: '2027-03-10',
      documentSubmit: ['2027-02-12', '2027-03-19'],
      practicalApply: ['2027-03-22', '2027-03-25'],
      practicalExam: '2027-04-18',
      finalResult: '2027-06-11',
    },
    {
      round: 2,
      writtenApply: ['2027-04-12', '2027-04-15'],
      writtenExam: ['2027-05-07', '2027-05-26'],
      writtenResult: '2027-06-02',
      documentSubmit: ['2027-05-07', '2027-06-11'],
      practicalApply: ['2027-06-15', '2027-06-18'],
      practicalExam: '2027-07-10',
      finalResult: '2027-09-10',
    },
  ],
}

describe('roundEvents', () => {
  it('한 회차의 일정 일곱 가지를 순서대로 돌려준다', () => {
    const events = roundEvents(schedule.rounds[0])
    expect(events.map((e) => e.key)).toEqual([
      'writtenApply',
      'writtenExam',
      'writtenResult',
      'documentSubmit',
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
  })

  it('서류 제출은 필기 발표와 실기 접수 사이에 기간으로 나온다', () => {
    expect(roundEvents(schedule.rounds[0])[3]).toMatchObject({
      key: 'documentSubmit',
      label: '응시자격 서류 제출',
      from: '2027-02-12',
      to: '2027-03-19',
    })
  })

  it('실기 시험과 최종 합격자 발표는 하루짜리다', () => {
    const [practical, final] = roundEvents(schedule.rounds[0]).slice(5)
    expect(practical).toMatchObject({ key: 'practicalExam', from: '2027-04-18', to: '2027-04-18' })
    expect(final).toMatchObject({ key: 'finalResult', from: '2027-06-11', to: '2027-06-11' })
  })
})

describe('allEvents', () => {
  it('회차가 겹쳐도 시작일 순서로 줄 세운다', () => {
    const froms = allEvents(schedule).map((e) => e.from)
    expect(froms).toEqual([...froms].sort())
    // 2회 필기 접수(4.12)는 1회 실기 시험(4.18)보다 앞이다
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

  it('서류 제출 기간이어도 서류 제출을 고르지 않는다', () => {
    // 필기 시험이 끝난 다음 날에는 서류 제출이 진행 중이지만 필기 발표가 다음이다
    expect(nextEvent(schedule, '2027-03-03')).toMatchObject({ round: 1, key: 'writtenResult' })
    expect(nextEvent(schedule, '2027-03-11')).toMatchObject({ round: 1, key: 'practicalApply' })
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
      // 서류 제출만 필기 시험·발표와 기간이 겹친다
      const inOrder = events.filter((event) => event.key !== 'documentSubmit')
      for (let i = 1; i < inOrder.length; i++) {
        expect(inOrder[i - 1].to < inOrder[i].from).toBe(true)
      }
    }
  })

  it('서류 제출은 필기 시험 첫날에 시작해 필기 발표 뒤, 실기 접수 전에 끝난다', () => {
    for (const round of examSchedule.rounds) {
      const [from, to] = round.documentSubmit
      expect(from).toBe(round.writtenExam[0])
      expect(to > round.writtenResult).toBe(true)
      expect(to < round.practicalApply[0]).toBe(true)
    }
  })

  it('실기 시험일과 최종 발표일은 공고에서 확인한 정보처리기사의 날짜다', () => {
    expect(examSchedule.rounds.map((r) => [r.practicalExam, r.finalResult])).toEqual([
      ['2027-04-18', '2027-06-11'],
      ['2027-07-10', '2027-09-10'],
      ['2027-11-06', '2027-12-31'],
    ])
  })
})
