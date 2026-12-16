import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  // Relativ base så appen fungerer både lokalt og på GitHub Pages (/storhamar2015_trening/)
  base: './',
  plugins: [react(), tailwindcss()],
})
