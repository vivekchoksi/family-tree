import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // `npm run dev` forwards API calls to `npx wrangler pages dev` on port 8788.
  server: { proxy: { '/api': 'http://localhost:8788' } },
})
