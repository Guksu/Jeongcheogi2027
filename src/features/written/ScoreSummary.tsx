import type { ReactNode } from 'react'
import { SectionHeader } from '../../components/SectionHeader'
import { Surface } from '../../components/Surface'
import { examConfig } from '../../lib/examConfig'
import type { ScoreReport, SubjectScore, SubjectStatus } from '../../lib/scoring'

const { subjects, subjectFailBelowPercent, passAveragePercent, minQuestionsForVerdict } =
  examConfig.written
const FULL_QUESTION_COUNT = subjects.reduce((sum, s) => sum + s.questionCount, 0)

const STATUS_LABEL: Record<SubjectStatus, string> = {
  ok: '기준 이상',
  fail: '과락',
  insufficient: '판정 보류',
}

/** 과락 여부를 문장으로. 보류한 과목이 있으면 그 사실을 함께 적는다 */
function failSentence(scores: SubjectScore[]): string {
  const failed = scores.filter((s) => s.status === 'fail')
  if (failed.length > 0) return `과락 과목이 있습니다: ${failed.map((s) => s.name).join(', ')}`
  const held = scores.filter((s) => s.status === 'insufficient')
  if (held.length === scores.length) return '문제 수가 적어 과락 여부는 판정하지 않았습니다.'
  if (held.length > 0) return '판정을 보류한 과목을 빼면 과락 과목은 없습니다.'
  return '이 묶음 기준으로는 과락 과목이 없습니다.'
}

interface ScoreSummaryProps {
  report: ScoreReport
  /** 점수 아래에 덧붙일 안내 */
  children?: ReactNode
}

/** 점수, 과락·평균 안내, 과목별 표 */
export function ScoreSummary({ report, children }: ScoreSummaryProps) {
  return (
    <>
      <Surface>
        <p className="text-[2.5rem] leading-[3rem] font-bold tabular-nums">{report.percent}%</p>
        <p className="mt-2">
          {report.total}문제 가운데 {report.correct}문제를 맞혔습니다.
        </p>

        <ul className="mt-6 grid gap-1">
          <li className={report.hasFail ? 'font-semibold text-bad' : ''}>
            {failSentence(report.subjects)}
          </li>
          <li className={`font-semibold ${report.meetsAverage ? 'text-good' : 'text-bad'}`}>
            이 묶음 기준으로는 전체 정답률이 평균 기준({passAveragePercent}%)
            {report.meetsAverage ? ' 이상입니다.' : '보다 낮습니다.'}
          </li>
        </ul>
        {report.total < FULL_QUESTION_COUNT && (
          <p className="mt-2 text-sub text-ink-sub">
            실제 시험은 {FULL_QUESTION_COUNT}문제입니다. 문제 수가 달라 실제 합격 여부와는 다를 수
            있습니다.
          </p>
        )}
        {children}
      </Surface>

      <Surface className="mt-4">
        <SectionHeader title="과목별 결과" />
        <table className="w-full text-left text-sub max-[360px]:text-caption">
          <thead className="text-caption text-ink-sub">
            <tr className="border-b border-line-strong">
              <th scope="col" className="py-2 pr-1 font-medium sm:pr-2">
                과목
              </th>
              <th scope="col" className="px-1 py-2 text-right font-medium sm:px-2">
                맞힌 수
              </th>
              <th scope="col" className="px-1 py-2 text-right font-medium sm:px-2">
                정답률
              </th>
              <th scope="col" className="py-2 pl-1 font-medium sm:pl-2">
                판정
              </th>
            </tr>
          </thead>
          <tbody>
            {report.subjects.map((s) => (
              <tr key={s.subjectId} className="border-b border-line">
                <th scope="row" className="py-3 pr-1 font-medium sm:pr-2">
                  {s.name}
                </th>
                <td className="px-1 py-3 text-right whitespace-nowrap tabular-nums sm:px-2">
                  {s.correct} / {s.total}
                </td>
                <td className="px-1 py-3 text-right tabular-nums sm:px-2">{s.percent}%</td>
                <td
                  className={`py-3 pl-1 sm:pl-2 ${
                    s.status === 'fail'
                      ? 'font-bold text-bad'
                      : s.status === 'insufficient'
                        ? 'text-ink-sub'
                        : 'font-semibold text-good'
                  }`}
                >
                  {STATUS_LABEL[s.status]}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-3 text-sub text-ink-sub">
          <p>과락은 과목 정답률이 {subjectFailBelowPercent}%보다 낮은 경우입니다.</p>
          {report.subjects.some((s) => s.status === 'insufficient') && (
            <p>문제가 {minQuestionsForVerdict}개보다 적은 과목은 과락 판정을 보류합니다.</p>
          )}
        </div>
      </Surface>
    </>
  )
}
