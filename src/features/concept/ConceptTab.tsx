import { useMemo, useState } from 'react'
import { lazyScreen } from '../../components/lazyScreen'
import { useProgress } from '../../hooks/useProgress'
import { useToday } from '../../hooks/useToday'
import { useWrittenItems } from '../../hooks/useWrittenItems'
import { applyCheckAnswer, builtinConcepts, findConcept, nextUnread } from '../../lib/concepts'
import { examConfig } from '../../lib/examConfig'
import { examSchedule } from '../../lib/examSchedule'
import { applyResultToProgress } from '../../lib/quizSession'
import {
  buildRoadmap,
  completeDay,
  markConceptRead,
  nextReviewGapDays,
  rateReview,
  roadmapStatus,
} from '../../lib/roadmap'
import type { DayPlan } from '../../lib/roadmap'
import { toggleId } from '../../lib/storage'
import type { Concept, WrittenQuestion } from '../../lib/types'
import { ConceptListScreen } from './ConceptListScreen'
import { ConceptViewNav } from './ConceptViewNav'
import type { ConceptView } from './ConceptViewNav'
import { DayQuizScreen } from './DayQuizScreen'
import { ExamScheduleScreen } from './ExamScheduleScreen'
import { ReviewScreen } from './ReviewScreen'
import { RoadmapScreen } from './RoadmapScreen'
import { TodayScreen } from './TodayScreen'
import { unitKey } from './unitKey'

/** 읽기 화면은 카드·코드 문제까지 쓰므로 첫 화면과 따로 받는다 */
const read = lazyScreen(
  () => import('./ConceptReadWithItems').then((module) => module.ConceptReadWithItems),
  'haeyo',
)
const ConceptRead = read.Screen
/** 읽기 화면을 미리 받아 둔다 */
export const preloadConceptRead = read.preload

/** 세 화면 위에 여는 집중 화면. 복습할 개념과 풀 문제는 시작할 때 정해 두어 도중에 바뀌지 않는다 */
type Activity =
  | { kind: 'read'; id: string }
  | { kind: 'review'; concepts: Concept[] }
  | { kind: 'quiz'; day: number; questions: WrittenQuestion[] }

/** 읽기 화면에서 돌아갈 곳의 이름 */
const EXIT_LABELS: Record<ConceptView, { back: string; short: string; finish: string }> = {
  today: { back: '오늘 공부', short: '오늘 공부', finish: '오늘 공부로' },
  roadmap: { back: '로드맵', short: '로드맵', finish: '로드맵으로' },
  all: { back: '개념 목록', short: '목록', finish: '목록으로' },
  // 시험 일정에서는 개념을 열지 않는다
  exam: { back: '오늘 공부', short: '오늘 공부', finish: '오늘 공부로' },
}

/** 개념 탭. 오늘 공부·로드맵·전체 개념·시험 일정을 오가고, 읽기·복습·문제 풀이는 그 위에 연다 */
export function ConceptTab() {
  // 오늘 공부·로드맵·오늘의 문제는 필기 문제만 쓴다
  const items = useWrittenItems()
  const { progress, saveFailed, updateProgress } = useProgress()
  const today = useToday()
  const readIds = progress.readConceptIds

  const days = useMemo(() => buildRoadmap(builtinConcepts, examConfig), [])
  const status = roadmapStatus(days, progress, today)

  const [view, setView] = useState<ConceptView>('today')
  const [activity, setActivity] = useState<Activity | null>(null)
  /** 지금 화면에 어떻게 왔는지. first: 앱을 처음 열었다 / read: 읽다가 돌아왔다 / other: 그 밖 */
  const [arrival, setArrival] = useState<'first' | 'read' | 'other'>('first')
  /** '내일 것 미리 하기'를 고른 날 번호와 그때의 날짜. 그날을 끝내거나 날짜가 바뀌면 힘을 잃는다 */
  const [extra, setExtra] = useState<{ day: number; on: string } | null>(null)
  /** 펼쳐 둔 주차. 손대기 전(null)에는 지금 하는 주만 펼친다 */
  const [openWeeks, setOpenWeeks] = useState<number[] | null>(null)

  const [subjectId, setSubjectId] = useState('all')
  /** 마지막으로 읽은 개념. 목록으로 돌아가면 이 줄로 포커스를 옮긴다 */
  const [lastOpenId, setLastOpenId] = useState<string | null>(null)
  /** 마지막으로 읽은 개념에서 보던 장 (0부터) */
  const [page, setPage] = useState(0)
  /** 펼쳐 둔 주요항목. 처음에는 이어서 읽을 개념이 든 것만 펼친다 */
  const [openUnits, setOpenUnits] = useState<string[]>(() => {
    const next = nextUnread(builtinConcepts, examConfig, readIds, 'all')
    return next ? [unitKey(next)] : []
  })

  const concept = activity?.kind === 'read' ? findConcept(builtinConcepts, activity.id) : null
  const isExtra =
    status.finishedToday &&
    extra !== null &&
    extra.on === today &&
    extra.day === status.current?.day
  const nowLabel = status.finishedToday && !isExtra ? '다음' : '오늘'
  const returnToId = arrival === 'read' ? lastOpenId : null
  const shownWeeks = openWeeks ?? (status.current ? [status.current.week] : [])

  function expandUnitOf(target: Concept | null) {
    if (!target) return
    const key = unitKey(target)
    setOpenUnits((current) => (current.includes(key) ? current : [...current, key]))
  }

  function toggleUnit(key: string) {
    setOpenUnits((current) =>
      current.includes(key) ? current.filter((v) => v !== key) : [...current, key],
    )
  }

  function toggleWeek(week: number) {
    setOpenWeeks(
      shownWeeks.includes(week) ? shownWeeks.filter((v) => v !== week) : [...shownWeeks, week],
    )
  }

  function changeSubject(id: string) {
    setSubjectId(id)
    // 고른 과목의 주요항목이 모두 접혀 있으면 어디를 볼 차례인지 알 수 없다
    expandUnitOf(nextUnread(builtinConcepts, examConfig, readIds, id))
  }

  function changeView(next: ConceptView) {
    setArrival('other')
    setView(next)
  }

  function open(id: string) {
    // 읽다가 목록에 다녀온 개념은 보던 장에서 이어 읽는다
    if (id !== lastOpenId) setPage(0)
    setActivity({ kind: 'read', id })
    setLastOpenId(id)
    // 돌아왔을 때 이 개념의 줄이 접혀 있으면 포커스를 옮길 수 없다
    expandUnitOf(findConcept(builtinConcepts, id))
  }

  /** 집중 화면을 닫고 왔던 화면으로 돌아간다 */
  function close(from: 'read' | 'other') {
    setArrival(from)
    setActivity(null)
  }

  function finishReading() {
    setPage(0)
    close('read')
  }

  function startReview(ids: string[]) {
    const concepts = ids
      .map((id) => findConcept(builtinConcepts, id))
      .filter((found) => found !== null)
    setActivity({ kind: 'review', concepts })
  }

  function startQuiz(plan: DayPlan) {
    setActivity({ kind: 'quiz', day: plan.day.day, questions: plan.quiz })
  }

  function finishDay(day: number) {
    setArrival('other')
    updateProgress((current) => completeDay(current, day, today))
  }

  function startExtra() {
    if (!status.current) return
    setArrival('other')
    setExtra({ day: status.current.day, on: today })
  }

  function renderActivity(current: Activity) {
    if (current.kind === 'review') {
      return (
        <ReviewScreen
          concepts={current.concepts}
          onRate={(id, rating) =>
            updateProgress((latest) => rateReview(latest, id, rating, examConfig, today))
          }
          gapDays={(id, rating) => nextReviewGapDays(progress, id, rating, examConfig)}
          onExit={() => close('other')}
        />
      )
    }
    if (current.kind === 'quiz') {
      return (
        <DayQuizScreen
          title={`${current.day}일째 문제 결과`}
          questions={current.questions}
          bookmarks={progress.bookmarks}
          onToggleBookmark={(id) =>
            updateProgress((latest) => ({
              ...latest,
              bookmarks: toggleId(latest.bookmarks, id),
            }))
          }
          onComplete={(session) => {
            updateProgress((latest) =>
              completeDay(applyResultToProgress(latest, session), current.day, today),
            )
            close('other')
          }}
          onQuit={() => close('other')}
        />
      )
    }
    return (
      concept && (
        // key를 바꿔 개념마다 고른 답과 펼친 정답을 처음 상태로 시작한다
        <ConceptRead
          key={concept.id}
          concept={concept}
          concepts={builtinConcepts}
          readIds={readIds}
          page={page}
          onPageChange={setPage}
          onReadChange={(read) =>
            updateProgress((latest) =>
              markConceptRead(latest, concept.id, read, examConfig, today),
            )
          }
          onAnswer={(question, choice) =>
            updateProgress((latest) => applyCheckAnswer(latest, question, choice))
          }
          onOpen={open}
          exitLabels={EXIT_LABELS[view]}
          showNext={view === 'all'}
          onBack={() => close('read')}
          onFinish={finishReading}
        />
      )
    )
  }

  return (
    <>
      {saveFailed && (
        <p role="alert" className="mb-6 font-semibold text-bad">
          학습 기록을 저장하지 못했어요. 이 창을 닫으면 기록이 사라져요. 브라우저의 저장 공간이나
          사생활 보호 모드를 확인해 주세요.
        </p>
      )}
      {activity !== null ? (
        renderActivity(activity)
      ) : (
        <>
          <ConceptViewNav value={view} onChange={changeView} />
          {view === 'today' && (
            <TodayScreen
              days={days}
              status={status}
              concepts={builtinConcepts}
              items={items}
              progress={progress}
              today={today}
              isExtra={isExtra}
              nowLabel={nowLabel}
              resumeId={page > 0 ? lastOpenId : null}
              focusOnMount={arrival !== 'first'}
              onOpen={open}
              onReview={startReview}
              onQuiz={startQuiz}
              onComplete={finishDay}
              onExtra={startExtra}
              onShowExam={() => changeView('exam')}
            />
          )}
          {view === 'roadmap' && (
            <RoadmapScreen
              days={days}
              status={status}
              concepts={builtinConcepts}
              progress={progress}
              nowLabel={nowLabel}
              openWeeks={shownWeeks}
              onToggleWeek={toggleWeek}
              onOpen={open}
              returnToId={returnToId}
            />
          )}
          {view === 'all' && (
            <ConceptListScreen
              concepts={builtinConcepts}
              readIds={readIds}
              subjectId={subjectId}
              onSubjectChange={changeSubject}
              openUnits={openUnits}
              onToggleUnit={toggleUnit}
              onOpen={open}
              returnToId={returnToId}
            />
          )}
          {view === 'exam' && (
            <ExamScheduleScreen schedule={examSchedule} status={status} today={today} />
          )}
        </>
      )}
    </>
  )
}
