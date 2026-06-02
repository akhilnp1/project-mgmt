/** @type {import('next').NextConfig} */
const nextConfig = {
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000',
  },
  // Disable font optimization to avoid build-time network failures in Docker
  optimizeFonts: false,
}

module.exports = nextConfig
