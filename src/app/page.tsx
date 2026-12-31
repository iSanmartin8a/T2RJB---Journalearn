import { Analytics } from "@vercel/analytics/next";
import Journal from "@/components/Journal";

export default function Home() {
  return (
    <>
      <Journal />
      <Analytics />
    </>
  );
}
