import { useState } from 'react'
import { EXAMPLE_TEXTS } from '@/data/examples'

interface TextInputAreaProps {
  value: string
  onChange: (text: string) => void
  onGenerate: () => void
  loading: boolean
}

export function TextInputArea({ value, onChange, onGenerate, loading }: TextInputAreaProps) {
  const [activeExample, setActiveExample] = useState<number | null>(null)

  const handleExampleClick = (index: number) => {
    setActiveExample(index)
    onChange(EXAMPLE_TEXTS[index].text)
  }

  const charCount = value.length

  return (
    <section className="max-w-4xl mx-auto px-6 pb-8 animate-slide-up opacity-0" style={{ animationDelay: '0.3s' }}>
      <div className="relative bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 shadow-2xl">
        <div className="absolute top-3 right-4 flex gap-1">
          <span className="w-3 h-3 rounded-full bg-red-500/70" />
          <span className="w-3 h-3 rounded-full bg-yellow-500/70" />
          <span className="w-3 h-3 rounded-full bg-green-500/70" />
        </div>

        <label className="block text-sm font-medium text-gray-400 mb-3 mt-2">
          📝 输入你的剧情文本
        </label>

        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="例如：深夜的街道下着大雨。女孩站在路灯下，手里攥着刚收到的信..."
          className="w-full h-48 bg-film-indigo/60 text-gray-100 placeholder-gray-500 border border-white/10 rounded-xl p-4 resize-none focus:outline-none focus:ring-2 focus:ring-film-gold/50 focus:border-film-gold/30 transition-all font-sans text-base leading-relaxed"
          style={{ caretColor: '#f59e0b' }}
        />

        <div className="flex flex-wrap items-center justify-between gap-4 mt-4">
          <div className="flex flex-wrap gap-2">
            <span className="text-xs text-gray-500 self-center mr-1">试试示例：</span>
            {EXAMPLE_TEXTS.map((ex, i) => (
              <button
                key={i}
                onClick={() => handleExampleClick(i)}
                className={`px-3 py-1.5 text-xs rounded-full border transition-all ${
                  activeExample === i
                    ? 'bg-film-gold/20 border-film-gold/50 text-film-gold'
                    : 'bg-white/5 border-white/10 text-gray-400 hover:border-film-gold/30 hover:text-film-gold-light'
                }`}
              >
                {ex.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-4">
            <span className={`text-xs ${charCount > 500 ? 'text-film-danger' : 'text-gray-500'}`}>
              {charCount} 字
            </span>
            <button
              onClick={onGenerate}
              disabled={loading || !value.trim()}
              className="group relative px-8 py-3 bg-gradient-to-r from-film-gold to-film-warm text-film-indigo font-semibold rounded-xl shadow-lg shadow-film-gold/20 hover:shadow-film-gold/40 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none overflow-hidden"
            >
              <span className="relative z-10 flex items-center gap-2">
                {loading ? (
                  <>
                    <span className="inline-block animate-clap">🎬</span>
                    生成中...
                  </>
                ) : (
                  <>
                    <span>🎬</span>
                    生成分镜
                  </>
                )}
              </span>
              <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform" />
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
