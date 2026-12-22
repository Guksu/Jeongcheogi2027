import type { ReactNode } from 'react'
import { BottomBar } from '../../components/BottomBar'
import { Button } from '../../components/Button'
import { Columns } from '../../components/Columns'
import { PageHeader } from '../../components/PageHeader'
import { TodayReviewTask } from './TodayReviewTask'
import { TodayTask } from './TodayTask'
import { useArrivalTitle } from './useArrivalTitle'

interface TodayAllDoneProps {
  /** 로드맵의 전체 날 수 */
  total: number
  reviewIds: string[]
  reviewedToday: number
  aside: ReactNode
  focusOnMount: boolean
  onReview: (ids: string[]) => void
}

/** 로드맵을 모두 끝낸 뒤의 화면. 되살리기는 날짜가 돌아오는 대로 계속한다 */
export function TodayAllDone({
  total,
  reviewIds,
  reviewedToday,
  aside,
  focusOnMount,
  onReview,
}: TodayAllDoneProps) {
  const titleRef = useArrivalTitle(focusOnMount)
  const hasReview = reviewIds.length > 0

  return (
    <>
      <Columns aside={aside}>
        <PageHeader
          title="로드맵을 모두 끝냈어요"
          subtitle={`축하해요. ${total}일치 공부를 다 해냈어요.`}
          titleRef={titleRef}
        />
        <div className="grid grid-cols-1 gap-3">
          <TodayReviewTask left={reviewIds.length} done={reviewedToday}>
            {hasReview && (
              <Button
                variant="primary"
                className="mt-4 min-w-40 max-lg:hidden"
                onClick={() => onReview(reviewIds)}
              >
                되살리기 시작
              </Button>
            )}
          </TodayReviewTask>
          <TodayTask title="이제 이렇게 공부해요">
            <p className="text-ink-sub">
              다시 보고 싶은 글은 위의 ‘전체 개념’에서 찾을 수 있어요. 필기 CBT 탭에서는 모의고사로
              실력을 확인할 수 있어요.
            </p>
          </TodayTask>
        </div>
      </Columns>
      {hasReview && (
        <div className="lg:hidden">
          <BottomBar>
            <Button variant="primary" className="w-full" onClick={() => onReview(reviewIds)}>
              되살리기 시작
            </Button>
          </BottomBar>
        </div>
      )}
    </>
  )
}
