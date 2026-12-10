import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // 식품안전나라 레시피 이미지. 원본 주소는 http지만 https로 바꿔 쓴다.
    remotePatterns: [new URL("https://www.foodsafetykorea.go.kr/uploadimg/**")],
  },
};

export default nextConfig;
