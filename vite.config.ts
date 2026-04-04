import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Expose to local network
    host: true,
    // Allow ALL hosts (including ngrok) - use boolean, not string
    allowedHosts: true, 
  },
})