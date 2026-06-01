import { forwardRef } from 'react'
import type { CSSProperties } from 'react'
import { colorMap } from '../game/colors'
import neonCocktailGlass from '../assets/neon-cocktail-glass-generated.png'
import type { BottleState, LiquidColor } from '../types'

const LIQUID_LAYER_HEIGHT = 25
const LIQUID_VIEW_WIDTH = 44
const LIQUID_VIEW_HEIGHT = 121
const POUR_SURFACE_SLOPE = 2.05
const POUR_SURFACE_RIGHT_Y = 2
const POUR_PATH_LEFT = -100
const POUR_PATH_RIGHT = 144

interface BottleViewProps {
  bottle: BottleState
  selected: boolean
  serving: boolean
  pouringFrom: boolean
  pouringTo: boolean
  pourPreview?: {
    color: LiquidColor
    progress: number
    amount: number
    mode: 'fill' | 'drain'
  } | null
  style?: CSSProperties
  onClick: () => void
}

export const BottleView = forwardRef<HTMLButtonElement, BottleViewProps>(function BottleView(
  {
    bottle,
    selected,
    serving,
    pouringFrom,
    pouringTo,
    pourPreview,
    style,
    onClick,
  },
  ref,
) {
  const baseGroupedLayers = bottle.layers.reduce<Array<{ color: LiquidColor; size: number }>>(
    (groups, layer) => {
      const lastGroup = groups[groups.length - 1]
      if (lastGroup && lastGroup.color === layer) {
        lastGroup.size += 1
      } else {
        groups.push({ color: layer, size: 1 })
      }
      return groups
    },
    [],
  )

  const previewHeight =
    pourPreview && pourPreview.progress > 0
      ? Math.min(
          pourPreview.mode === 'fill'
            ? (bottle.capacity - bottle.layers.length) * LIQUID_LAYER_HEIGHT
            : pourPreview.amount * LIQUID_LAYER_HEIGHT,
          pourPreview.amount * LIQUID_LAYER_HEIGHT * pourPreview.progress,
        )
      : 0

  const groupedLayers = baseGroupedLayers.map((group) => ({
    color: group.color,
    height: group.size * LIQUID_LAYER_HEIGHT,
  }))

  if (previewHeight > 0 && pourPreview) {
    const lastGroup = groupedLayers[groupedLayers.length - 1]
    if (pourPreview.mode === 'drain') {
      if (lastGroup && lastGroup.color === pourPreview.color) {
        lastGroup.height = Math.max(0, lastGroup.height - previewHeight)
        if (lastGroup.height <= 0) {
          groupedLayers.pop()
        }
      }
    } else {
      if (lastGroup && lastGroup.color === pourPreview.color) {
        lastGroup.height += previewHeight
      } else {
        groupedLayers.push({
          color: pourPreview.color,
          height: previewHeight,
        })
      }
    }
  }

  const totalLiquidHeight = groupedLayers.reduce((height, group) => height + group.height, 0)
  const pourLiquidScale = Math.min(1, 82 / Math.max(totalLiquidHeight, 1))
  const pouringTowardLeft = style?.['--pour-rotation' as keyof CSSProperties]
    ?.toString()
    .startsWith('-')

  function getPourSurfaceY(x: number, offset: number) {
    return (
      POUR_SURFACE_RIGHT_Y +
      (pouringTowardLeft ? x : LIQUID_VIEW_WIDTH - x) * POUR_SURFACE_SLOPE +
      offset
    )
  }

  return (
    <button
      ref={ref}
      type="button"
      className={[
        'bottle',
        selected ? 'is-selected' : '',
        bottle.completed ? 'is-completed' : '',
        bottle.locked ? 'is-locked' : '',
        bottle.served && serving ? 'is-served' : '',
        serving ? 'is-serving' : '',
        pouringFrom ? 'is-pouring-from' : '',
        pouringTo ? 'is-pouring-to' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={style}
      onClick={onClick}
      disabled={bottle.served && !serving}
    >
      <span className="bottle-glass">
        <svg
          className={[
            'bottle-liquid',
            pourPreview?.mode === 'drain' ? 'is-draining' : '',
            pourPreview?.mode === 'fill' ? 'is-filling' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          viewBox={`0 0 ${LIQUID_VIEW_WIDTH} ${LIQUID_VIEW_HEIGHT}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <clipPath id={`liquid-clip-${bottle.id}`}>
              <path d="M 0 0 H 44 V 103 A 18 18 0 0 1 26 121 H 18 A 18 18 0 0 1 0 103 Z" />
            </clipPath>
            <linearGradient id={`liquid-surface-${bottle.id}`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="rgba(255, 255, 255, 0.58)" />
              <stop
                offset="42%"
                stopColor={colorMap[groupedLayers[groupedLayers.length - 1]?.color ?? 'cyan']}
              />
              <stop offset="100%" stopColor="rgba(0, 0, 0, 0.14)" />
            </linearGradient>
          </defs>
          <g clipPath={`url(#liquid-clip-${bottle.id})`}>
            <g className="liquid-stack-shape liquid-stack-static">
              {groupedLayers.map((group, index) => {
                const layersBelow = groupedLayers
                  .slice(0, index)
                  .reduce((height, item) => height + item.height, 0)
                const surfaceY = LIQUID_VIEW_HEIGHT - layersBelow - group.height
                const bottomY = surfaceY + group.height

                return (
                  <path
                    key={`${bottle.id}-${group.color}-${index}`}
                    className="liquid-layer-shape"
                    d={[
                      `M 0 ${surfaceY}`,
                      `Q ${LIQUID_VIEW_WIDTH / 2} ${surfaceY + 5.5} ${LIQUID_VIEW_WIDTH} ${surfaceY}`,
                      `L ${LIQUID_VIEW_WIDTH} ${bottomY}`,
                      `Q ${LIQUID_VIEW_WIDTH / 2} ${bottomY + 5.5} 0 ${bottomY}`,
                      'Z',
                    ].join(' ')}
                    fill={colorMap[group.color]}
                  />
                )
              })}
              {groupedLayers.length > 0 ? (
                <ellipse
                  className="liquid-top-surface"
                  cx={LIQUID_VIEW_WIDTH / 2}
                  cy={
                    LIQUID_VIEW_HEIGHT -
                    groupedLayers.reduce((height, item) => height + item.height, 0)
                  }
                  rx={LIQUID_VIEW_WIDTH / 2}
                  ry="4.5"
                  fill={`url(#liquid-surface-${bottle.id})`}
                  style={{
                    ['--surface-wave-strength' as string]: `${
                      pourPreview ? Math.min(1, 0.35 + pourPreview.progress * 0.65) : 0
                    }`,
                  }}
                />
              ) : null}
            </g>
            <g
              className="liquid-stack-shape liquid-stack-pour"
            >
              {groupedLayers.map((group, index) => {
                const layersAbove = groupedLayers
                  .slice(index + 1)
                  .reduce((height, item) => height + item.height, 0)
                const surfaceOffset = layersAbove * pourLiquidScale
                const bottomOffset =
                  surfaceOffset +
                  group.height * pourLiquidScale +
                  (index === 0 ? LIQUID_VIEW_HEIGHT : 0)

                return (
                  <path
                    key={`pour-${bottle.id}-${group.color}-${index}`}
                    className="liquid-pour-layer-shape"
                    d={[
                      `M ${POUR_PATH_LEFT} ${getPourSurfaceY(POUR_PATH_LEFT, surfaceOffset)}`,
                      `L ${POUR_PATH_RIGHT} ${getPourSurfaceY(POUR_PATH_RIGHT, surfaceOffset)}`,
                      `L ${POUR_PATH_RIGHT} ${getPourSurfaceY(POUR_PATH_RIGHT, bottomOffset)}`,
                      `L ${POUR_PATH_LEFT} ${getPourSurfaceY(POUR_PATH_LEFT, bottomOffset)}`,
                      'Z',
                    ].join(' ')}
                    fill={colorMap[group.color]}
                  />
                )
              })}
            </g>
          </g>
        </svg>
        <img className="bottle-frame-art" src={neonCocktailGlass} alt="" aria-hidden="true" />
      </span>
      {bottle.locked ? <span className="bottle-lock">冰封</span> : null}
    </button>
  )
})
