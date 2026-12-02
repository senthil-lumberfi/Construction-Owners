/**
 * Placeholder "event floor" illustration for hub videos and photos that have no
 * image yet (reference `sceneArt`). Deterministic per index; shared component.
 */
const COLORS = ['#EC693B', '#F2B544', '#1C6C75', '#62498A', '#A9442A', '#2D6A4F']

export function SceneArt({ index, id }: { index: number; id: string }) {
  const c = COLORS[index % 6]
  const v = index % 3
  const gid = `sg-${id}-${index}`
  return (
    <svg
      className="art-scene"
      viewBox="0 0 400 225"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#E8EDF3" />
          <stop offset="1" stopColor="#C9D3DF" />
        </linearGradient>
      </defs>
      <rect width="400" height="225" fill={`url(#${gid})`} />
      {v === 0 ? (
        <>
          <rect x="30" y="70" width="110" height="80" rx="4" fill={c} opacity=".55" />
          <rect x="160" y="55" width="120" height="95" rx="4" fill="#fff" opacity=".7" />
          <rect x="300" y="78" width="80" height="72" rx="4" fill={c} opacity=".35" />
        </>
      ) : v === 1 ? (
        <>
          <rect x="60" y="40" width="280" height="110" rx="6" fill="#fff" opacity=".65" />
          <rect x="80" y="55" width="240" height="80" rx="3" fill={c} opacity=".45" />
          <circle cx="60" cy="20" r="30" fill="#fff" opacity=".5" />
          <circle cx="340" cy="20" r="30" fill="#fff" opacity=".5" />
        </>
      ) : (
        <>
          <path d="M0 150 L80 60 L160 150Z" fill={c} opacity=".35" />
          <path d="M140 150 L250 40 L360 150Z" fill="#fff" opacity=".65" />
          <rect x="240" y="90" width="120" height="60" rx="4" fill={c} opacity=".5" />
        </>
      )}
      <rect y="150" width="400" height="75" fill="#13233A" opacity=".08" />
      {Array.from({ length: 7 }, (_, k) => {
        const x = 40 + k * 48 + ((index * 13 + k * 29) % 20)
        const h = 48 + ((k * 17 + index * 7) % 22)
        return (
          <g key={k} fill="#13233A" opacity=".35">
            <circle cx={x} cy={222 - h} r="9" />
            <rect x={x - 11} y={222 - h + 10} width="22" height={h} rx="9" />
          </g>
        )
      })}
    </svg>
  )
}
