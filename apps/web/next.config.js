const path = require("path");

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    formats: ["image/avif", "image/webp"]
  },
  outputFileTracingRoot: path.join(__dirname, "../..")
};

module.exports = nextConfig;
