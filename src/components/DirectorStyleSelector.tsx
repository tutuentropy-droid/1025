import type { DirectorStyleType } from '@/types'
import { DIRECTOR_STYLES, getDirectorStyleByType } from '@/data/directorStyles'

interface DirectorStyleSelectorProps {
  selectedStyle: DirectorStyleType
  onStyleChange: (style: DirectorStyleType) => void
  disabled?: boolean
}

export function DirectorStyleSelector({
  selectedStyle,
  onStyleChange,
  disabled = false,
}: DirectorStyleSelectorProps) {
  const currentStyle = getDirectorStyleByType(selectedStyle)

  return (
    <section className="max-w-4xl mx-auto px-6 pb-8 animate-fade-in opacity-0" style={{ animationDelay: '0.4s' }}>
      <div className="relative bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 shadow-2xl">
        <div className="flex items-center gap-3 mb-4">
          <span className="text-2xl">🎭</span>
          <div>
            <h3 className="text-lg font-serif font-medium text-white">导演风格模式</h3>
            <p className="text-xs text-gray-400">选择一种电影风格，自动调整镜头、色调与运镜倾向</p>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {DIRECTOR_STYLES.map((style) => {
            const isSelected = selectedStyle === style.type
            return (
              <button
                key={style.type}
                onClick={() => !disabled && onStyleChange(style.type)}
                disabled={disabled}
                className={`group relative p-4 rounded-xl border transition-all text-left ${
                  isSelected
                    ? 'bg-film-gold/15 border-film-gold/60 shadow-lg shadow-film-gold/10'
                    : 'bg-white/5 border-white/10 hover:border-white/30 hover:bg-white/10'
                } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
              >
                {isSelected && (
                  <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-film-gold flex items-center justify-center">
                    <span className="text-film-indigo text-xs font-bold">✓</span>
                  </div>
                )}

                <div className="text-3xl mb-2">{style.icon}</div>
                <div className={`font-medium text-sm mb-1 ${isSelected ? 'text-film-gold' : 'text-white'}`}>
                  {style.label}
                </div>
                <div className="text-xs text-gray-400 line-clamp-2">{style.description}</div>
              </button>
            )
          })}
        </div>

        {selectedStyle !== 'none' && (
          <div className="mt-4 pt-4 border-t border-white/10">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-sm text-gray-400">风格标签：</span>
              <div className="flex flex-wrap gap-1.5">
                {currentStyle.tags.map((tag, i) => (
                  <span
                    key={i}
                    className="px-2 py-0.5 text-xs rounded-full bg-film-gold/20 text-film-gold border border-film-gold/30"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
