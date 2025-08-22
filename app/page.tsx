"use client"

import { useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card } from "@/components/ui/card"
import { motion, AnimatePresence } from "framer-motion"

type Part = { type: "text"; text: string } | { type: string; [key: string]: unknown }
type Msg = { id: string; role: "user" | "assistant"; parts: Part[] }

export default function Page() {
  const [messages, setMessages] = useState<Msg[]>([])
  const [input, setInput] = useState("")
  const [status, setStatus] = useState<"ready" | "submitted" | "streaming" | "error">("ready")
  const scrollerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = scrollerRef.current
    if (!el) return
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" })
  }, [messages, status])

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const text = input.trim()
    if (!text || status !== "ready") return

    const userMsg: Msg = { id: `${Date.now()}-u`, role: "user", parts: [{ type: "text", text }] }
    setMessages(prev => [...prev, userMsg])
    setInput("")
    setStatus("submitted")

    try {
      const res = await fetch("http://127.0.0.1:8000/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: text })
      })
      if (!res.ok) throw new Error("API request failed")
      const data = await res.json()
      const reply = data.response || "No response from API."

      setStatus("streaming")
      let typed = ""
      const chars = reply.split("")
      chars.forEach((char: string, idx: number) => {
        setTimeout(() => {
          typed += char
          setMessages(prev => {
            const last = prev[prev.length - 1]
            if (last && last.role === "assistant") {
              return [...prev.slice(0, -1), { ...last, parts: [{ type: "text", text: typed }] }]
            } else {
              return [...prev, { id: `${Date.now()}-a`, role: "assistant", parts: [{ type: "text", text: typed }] }]
            }
          })
          if (idx === chars.length - 1) setStatus("ready")
        }, idx * 20)
      })
    } catch (err) {
      console.error(err)
      setStatus("error")
    }
  }

  const stopAll = () => setStatus("ready")
  const lastAssistantIndex = (() => {
    for (let i = messages.length - 1; i >= 0; i--) if (messages[i].role === "assistant") return i
    return -1
  })()

  return (
    <div className="relative min-h-[100dvh] overflow-hidden font-sans">
      {/* Animated gradient background */}
      <motion.div
        className="absolute inset-0 bg-gradient-to-br from-indigo-900 via-blue-900 to-purple-900"
        animate={{ backgroundPosition: ["0% 0%", "100% 100%", "0% 0%"] }}
        transition={{ duration: 60, repeat: Infinity, ease: "linear" }}
        style={{ backgroundSize: "400% 400%" }}
      />

      {/* Floating aura & particles */}
      <div className="absolute inset-0 pointer-events-none">
        {[...Array(20)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-2 h-2 bg-amber-400 rounded-full opacity-50"
            animate={{
              x: [Math.random() * 1000 - 500, Math.random() * 1000 - 500],
              y: [Math.random() * 800 - 400, Math.random() * 800 - 400],
              opacity: [0.3, 0.8, 0.3]
            }}
            transition={{ duration: 8 + Math.random() * 5, repeat: Infinity }}
          />
        ))}
      </div>

      {/* Aura circle for Krishna (div, no static image) */}
      <motion.div
        className="absolute top-1/2 left-1/2 w-48 h-48 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-amber-400/30"
        animate={{ scale: [1, 1.2, 1] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
      />

      <header className="relative z-10 pt-10 pb-6 text-center">
        <h1 className="text-3xl sm:text-4xl font-bold text-amber-100 tracking-wide drop-shadow-lg">
          Krishna Vaani – Bhagavad Gita Wisdom
        </h1>
        <p className="text-amber-200 mt-2 text-sm sm:text-base">Ask your question and receive divine guidance in simple words.</p>
      </header>

      <main className="relative z-10 pb-8">
        <div className="mx-auto max-w-3xl px-4">
          <Card className="bg-white/5 border-amber-200/20 backdrop-blur-xl rounded-3xl overflow-hidden shadow-xl">
            <div ref={scrollerRef} className="h-[60vh] overflow-y-auto px-4 py-6 space-y-4">
              <AnimatePresence initial={false}>
                {messages.length === 0 ? <WelcomeMessage /> : messages.map((m, idx) => {
                  const isAssistant = m.role === "assistant"
                  const isLastAssistant = idx === lastAssistantIndex
                  return (
                    <motion.div
                      key={m.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      transition={{ duration: 0.5 }}
                      className={`flex w-full ${isAssistant ? "justify-start" : "justify-end"}`}
                    >
                      <div className={[
                        "relative max-w-[85%] px-5 py-4 rounded-2xl shadow-lg break-words",
                        isAssistant ? "bg-[#0a1f44]/90 border border-amber-300/30 text-amber-100" :
                          "bg-amber-50/95 border-2 border-orange-300/70 text-stone-800",
                        isAssistant && (status === "submitted" || status === "streaming") && isLastAssistant ? "animate-pulse" : ""
                      ].join(" ")}>
                        {m.parts.map((part, i) =>
                          part.type === "text" ? <p key={i} className="text-sm sm:text-base">{(part as any).text}</p> : null
                        )}
                      </div>
                    </motion.div>
                  )
                })}
              </AnimatePresence>
              {status === "error" && (
                <div className="text-center text-red-400 font-medium mt-2">API error. Check backend connection.</div>
              )}
            </div>

            {/* Input composer */}
            <div className="px-4 pb-6 mt-2">
              <form onSubmit={onSubmit} className="flex items-center gap-2">
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Speak from the heart…"
                  className="flex-1 h-14 rounded-full bg-white/90 text-stone-800 placeholder:text-stone-500 shadow-inner"
                />
                <FluteButton
                  disabled={status !== "ready"}
                  isStopping={status === "streaming" || status === "submitted"}
                  onStop={stopAll}
                />
              </form>
            </div>
          </Card>
        </div>
      </main>
    </div>
  )
}

function FluteButton({ disabled, isStopping, onStop }: { disabled?: boolean, isStopping?: boolean, onStop?: () => void }) {
  if (isStopping) {
    return (
      <Button
        type="button"
        onClick={onStop}
        className="h-14 px-6 rounded-full bg-red-600 text-white shadow-lg hover:scale-105 transition-transform duration-200"
      >
        Stop
      </Button>
    )
  }
  return (
    <button
      type="submit"
      disabled={disabled}
      className="h-14 min-w-24 px-10 rounded-full bg-gradient-to-r from-amber-400 via-amber-500 to-amber-400 text-stone-900 font-semibold shadow-lg hover:scale-105 transition-transform duration-200"
    >
      Send
    </button>
  )
}

function WelcomeMessage() {
  return (
    <motion.div
      className="mx-auto max-w-[80%] text-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 1 }}
    >
      <div className="rounded-2xl border border-amber-300/30 bg-[#0a1f44]/80 px-6 py-5 shadow-lg">
        <p className="text-amber-100 text-sm sm:text-base">
          Welcome, dear one. I am Krishna Vaani. Ask with sincerity, and let your heart be light.
        </p>
      </div>
    </motion.div>
  )
}
