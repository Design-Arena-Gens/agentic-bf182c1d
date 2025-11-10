import NamePredictor from "@/components/NamePredictor";

export default function Home() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <main className="flex min-h-screen w-full max-w-3xl flex-col items-start gap-6 py-16 px-6 md:py-24 md:px-10 bg-white dark:bg-black">
        <NamePredictor />
      </main>
    </div>
  );
}
