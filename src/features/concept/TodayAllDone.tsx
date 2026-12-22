import type { ReactNode } from 'react'
import { BottomBar } from '../../components/BottomBar'
import { Button } from '../../components/Button'
import { Columns } from '../../components/Columns'
import { PageHeader } from '../../components/PageHeader'
import { Surface } from '../../components/Surface'
import { TodayDoneTitle } from './TodayDoneTitle'
import { TodayReviewTask } from './TodayReviewTask'
import { useArrivalTitle } from './useArrivalTitle'

interface TodayAllDoneProps {
  /** 로드맵의 전체 날 수 */
  total: number
  reviewIds: string[]
  aside: ReactNode
  /** 제목 오른쪽 끝의 시험 일정 칩 */
  examChip: ReactNode
  focusOnMount: boolean
  onReview: (ids: string[]) => void
}

/** 로드맵을 모두 끝낸 뒤의 화면. 복습은 날짜가 돌아오는 대로 계속한다 */
export function TodayAllDone({
  total,
  reviewIds,
  aside,
  examChip,
  focusOnMount,
  onReview,
}: TodayAllDoneProps) {
  const titleRef = useArrivalTitle(focusOnMount)

  return (
    <Columns aside={aside} asideNarrow="hide">
      <PageHeader
        title={<TodayDoneTitle>{total}일 완주</TodayDoneTitle>}
        subtitle="다시 읽을 개념은 전체 개념에, 실력 확인은 필기 CBT에 있어요."
        action={examChip}
        titleRef={titleRef}
      />
      {reviewIds.length > 0 && (
        <>
          <Surface className="py-2! lg:py-3!">
            <TodayReviewTask left={reviewIds.length} />
          </Surface>
          <BottomBar>
            <Button
              variant="primary"
              className="w-full lg:w-auto lg:min-w-40"
              onClick={() => onReview(reviewIds)}
            >
              복습하기
            </Button>
          </BottomBar>
        </>
      )}
    </Columns>
  )
}
