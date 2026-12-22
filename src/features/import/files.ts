/** 글을 JSON 파일로 내려받게 한다 */
export function downloadJson(fileName: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.append(link)
  link.click()
  link.remove()
  // 바로 없애면 내려받기가 시작되기 전에 주소가 사라지는 브라우저가 있다
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
