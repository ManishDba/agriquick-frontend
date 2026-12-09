import { HealthStatus } from "@/modules/health";
import { isFeatureEnabled } from "@/config/features";

// app/ folder sirf pages/routing ke liye. Asli kaam modules mein hota hai.
export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-6 py-16">
      <h1 className="text-3xl font-semibold">AgriQuick</h1>
      {isFeatureEnabled("health") && <HealthStatus />}
    </main>
  );
}
