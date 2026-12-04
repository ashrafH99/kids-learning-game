/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // The local JSON database lives on disk; keep fs-based modules server-only.
  serverExternalPackages: [],
};
export default nextConfig;
