import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// base './' — 에셋을 상대경로로 내보내 어느 서브패스(/apps/parental-leave-pay/ 등)에서도 동작.
// 자체 호스팅 시 `vite build --base=/apps/parental-leave-pay/` 로 덮어써도 된다.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
})
