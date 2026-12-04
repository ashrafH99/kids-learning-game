/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Question bank and vocabulary files are read at runtime; ship them with the serverless function.
  outputFileTracingIncludes: { "/api/[...path]": ["./content/**/*"] },
};
export default nextConfig;
