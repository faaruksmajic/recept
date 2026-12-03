import { APP_NAME } from "@/config/app";

export default function HomePage() {
  return (
    <main className="py-8">
      <h1 className="text-2xl font-semibold">{APP_NAME}</h1>
    </main>
  );
}
