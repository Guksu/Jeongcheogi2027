import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// GitHub Pages는 저장소 이름 아래(guksu.github.io/Jeongcheogi2027/)에서 열린다.
// 빌드와 빌드 결과 미리보기(vite preview)만 이 경로를 쓰고, 개발 서버는 뿌리 경로를 그대로 쓴다.
const PAGES_BASE = '/Jeongcheogi2027/'

export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? PAGES_BASE : '/',
  plugins: [react(), tailwindcss()],
  build: {
    // 문제와 개념 데이터(JSON)가 한 묶음에 함께 들어가 기본 기준(500kB)을 넘는다
    chunkSizeWarningLimit: 1200,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
}))
