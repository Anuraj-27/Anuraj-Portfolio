import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { readSupabaseConfig } from './src/supabaseConfig.ts'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_SUPABASE_')
  readSupabaseConfig(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY)
  return {
    plugins: [react(), tailwindcss()],
    build: {
      rolldownOptions: {
        output: { codeSplitting: { groups: [{ name: 'supabase', test: /[\\/]node_modules[\\/]@supabase[\\/]/ }] } },
      },
    },
  }
})
