import type { Metadata } from "next";
import { Geist, Geist_Mono, Inter } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

const inter = Inter({subsets:['latin'],variable:'--font-sans'});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// 서버와 클라이언트가 같은 값을 쓰도록 난수 대신 고정 계산식으로 눈송이를 만든다.
const SNOWFLAKES = Array.from({ length: 24 }, (_, i) => ({
  x: (i * 37) % 100,
  size: 10 + ((i * 7) % 12),
  duration: 9 + ((i * 5) % 9),
  delay: (i * 3) % 14,
  drift: ((i % 2 === 0 ? 1 : -1) * (20 + ((i * 11) % 60))),
}));

export const metadata: Metadata = {
  title: "우리집 냉장고 요리 추천",
  description:
    "냉장고 재료로 만들 수 있는 레시피를 찾고, 가족 구성원별 나트륨·열량 부담을 함께 봅니다.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className={cn("h-full", "antialiased", geistSans.variable, geistMono.variable, "font-sans", inter.variable)}
    >
      <body className="min-h-full flex flex-col">
        <div className="snow" aria-hidden="true">
          {SNOWFLAKES.map((flake, index) => (
            <i
              key={index}
              style={
                {
                  "--x": `${flake.x}%`,
                  "--s": `${flake.size}px`,
                  "--d": `${flake.duration}s`,
                  "--delay": `-${flake.delay}s`,
                  "--drift": `${flake.drift}px`,
                } as React.CSSProperties
              }
            >
              ❄
            </i>
          ))}
        </div>
        <div className="garland" aria-hidden="true" />
        <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6">
          <header className="flex items-center justify-between gap-3">
            <Link
              href="/"
              className="font-heading text-xl font-semibold tracking-tight text-xmas-red"
            >
              <span aria-hidden="true">🎄 </span>
              우리집 냉장고 요리 추천
            </Link>
            <span
              aria-hidden="true"
              className="rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground"
            >
              🎁 Happy Holidays
            </span>
          </header>
          <main className="flex flex-1 flex-col">{children}</main>
          <Separator />
          <footer className="flex flex-col gap-2 pb-4 text-xs text-muted-foreground">
            <p>
              영양 정보는 참고용이며 의료나 영양 상담을 대신하지 않습니다.
            </p>
            <p>
              레시피 데이터: 식품의약품안전처 조리식품의 레시피 DB(식품안전나라).
              하루 기준: 보건복지부·한국영양학회 2025 한국인 영양소 섭취기준(나트륨
              만성질환위험감소섭취량, 에너지 필요추정량).
            </p>
          </footer>
        </div>
      </body>
    </html>
  );
}
