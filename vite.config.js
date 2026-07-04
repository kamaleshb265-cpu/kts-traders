import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const demoMode = !env.VITE_FIREBASE_API_KEY || env.VITE_FIREBASE_API_KEY === 'YOUR_API_KEY'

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
        'firebase/storage':   path.resolve('./src/firebase/mockStorage.js'),
      }
    } : {}
  }
})
