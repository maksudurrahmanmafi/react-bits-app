import SplitText from "@/components/SplitText"

export default function App() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-neutral-950 text-white">
      <SplitText
        text="Hello, React Bits!"
        tag="h1"
        className="text-6xl font-semibold"
        splitType="chars"
        delay={50}
        duration={0.6}
        trigger="load"
        textAlign="center"
      />
    </main>
  )
}
