const path = require("path");

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;"
  },
  // Allow LAN access during dev (e.g. testing on a phone via the host's
  // local IP). Without this, Next 15+ logs a cross-origin warning and
  // future versions will block /_next/* requests entirely.
  allowedDevOrigins: ["192.168.0.12", "localhost", "127.0.0.1"],
  outputFileTracingRoot: path.join(__dirname, "../..")
};

module.exports = nextConfig;
