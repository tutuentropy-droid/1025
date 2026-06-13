export function Header() {
  return (
    <header className="relative py-12 px-6 text-center overflow-hidden">
      <div className="absolute inset-0 opacity-20">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              'repeating-linear-gradient(90deg, transparent, transparent 38px, rgba(245,158,11,0.15) 38px, rgba(245,158,11,0.15) 40px), repeating-linear-gradient(0deg, transparent, transparent 38px, rgba(245,158,11,0.15) 38px, rgba(245,158,11,0.15) 40px)',
          }}
        />
      </div>

      <div className="relative max-w-4xl mx-auto">
        <div className="inline-flex items-center gap-3 mb-4 animate-fade-in">
          <span className="text-4xl">🎬</span>
          <h1 className="text-4xl md:text-5xl font-serif font-bold bg-gradient-to-r from-film-gold via-film-gold-light to-film-warm bg-clip-text text-transparent">
            电影情绪分镜机
          </h1>
          <span className="text-4xl">🎞️</span>
        </div>

        <p className="text-lg md:text-xl text-gray-300 max-w-2xl mx-auto animate-fade-in opacity-0" style={{ animationDelay: '0.2s' }}>
          把你的故事，拆成每一帧的情绪。输入剧情文本，自动生成分镜卡片
          <br className="hidden md:block" />
          <span className="text-film-gold text-base">情绪标签 · 景别建议 · 色调方案 · 运镜参考</span>
        </p>
      </div>
    </header>
  )
}
