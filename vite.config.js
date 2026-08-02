import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  // Opt in explicitly; otherwise the real cloud database is always used so a
  // missing env var can never silently downgrade a deploy to local-only data.
  const demoMode = env.VITE_DEMO_MODE === 'true'

  console.log(demoMode ? '🟡 Running in DEMO MODE (localStorage)' : '🟢 Running with real Firebase')

  return {
    plugins: [react()],
    server: {
      allowedHosts: true,
      host: true,
    },
    resolve: demoMode ? {
      alias: {
        'firebase/app':       path.resolve('./src/firebase/mockApp.js'),
        'firebase/auth':      path.resolve('./src/firebase/mockAuth.js'),
        'firebase/firestore': path.resolve('./src/firebase/mockFirestore.js'),
      }
    } : {}
  }
})
