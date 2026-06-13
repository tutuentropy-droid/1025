export function LoadingSpinner() {
  return (
    <div className="flex flex-col items-center justify-center py-20 animate-fade-in">
      <div className="relative mb-6">
        <div className="w-20 h-20 border-4 border-white/10 rounded-full" />
        <div className="absolute inset-0 w-20 h-20 border-4 border-transparent border-t-film-gold rounded-full animate-spin" />
        <div className="absolute inset-0 flex items-center justify-center text-3xl animate-clap">
          🎬
        </div>
      </div>
      <h3 className="text-lg font-medium text-white mb-2">正在拆解分镜...</h3>
      <p className="text-sm text-gray-400">分析剧情语义、匹配情绪标签、生成创作建议</p>
    </div>
  )
}
