import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  devIndicators: false,
  // Parent folder par alag package-lock ho to Next galat root pick karta hai — isse project folder fix rehta hai.
  turbopack: {
    root: path.join(process.cwd()),
  },
};

export default nextConfig;
