import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {C, hexRgba} from '../theme';

export type TransitionType =
  | 'none'
  | 'dissolve'
  | 'whipLeft'
  | 'whipRight'
  | 'zoomIn'
  | 'zoomOut'
  | 'slideUp'
  | 'slideDown'
  | 'wipeRight';

export type TransitionSlotProps = {
  /** Exact spoken duration in frames (before adding outOverlap tail). */
  exactFrames: number;
  inType?: TransitionType;
  outType?: TransitionType;
  inFrames?: number;
  outFrames?: number;
  flareColor?: string;
  children: (ctx: {
    backdropOpacity: number;
    fgStyle: React.CSSProperties;
    overlayOpacity: number;
  }) => React.ReactNode;
};

/** Soft optical anamorphic light-leak sweep rendered across dynamic transitions. */
export const TransitionFlare: React.FC<{
  at?: number;
  frames?: number;
  color?: string;
  angle?: number;
}> = ({at = 0, frames = 14, color = C.yellow, angle = -18}) => {
  const frame = useCurrentFrame();
  const local = frame - at;
  if (local < 0 || local > frames) return null;
  const p = interpolate(local, [0, frames], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  const x = interpolate(p, [0, 1], [-1200, 1400]);
  const op = Math.sin(p * Math.PI) * 0.42;

  return (
    <AbsoluteFill style={{pointerEvents: 'none', overflow: 'hidden'}}>
      <div
        style={{
          position: 'absolute',
          top: -200,
          left: x,
          width: 480,
          height: 2400,
          transform: `rotate(${angle}deg)`,
          background: `linear-gradient(90deg, transparent 0%, ${hexRgba(color, 0.38)} 45%, rgba(255,255,255,0.55) 50%, ${hexRgba(color, 0.38)} 55%, transparent 100%)`,
          filter: 'blur(38px)',
          opacity: op,
          mixBlendMode: 'screen',
        }}
      />
    </AbsoluteFill>
  );
};

/**
 * Premiere-style transition wrapper:
 * - Cross-dissolves V1 backdrop smoothly
 * - Animates V2 window/cards with motion blur + cubic-bezier easing
 * - Fades outgoing cards rapidly during outFrames overlap so titles never collide
 */
export const TransitionSlot: React.FC<TransitionSlotProps> = ({
  exactFrames,
  inType = 'whipLeft',
  outType = 'dissolve',
  inFrames = 9,
  outFrames = 9,
  flareColor,
  children,
}) => {
  const frame = useCurrentFrame();
  const inEnd = Math.max(1, inFrames);
  const outStart = exactFrames;
  const outEnd = exactFrames + Math.max(1, outFrames);

  const backdropOpacity =
    inType === 'none'
      ? 1
      : interpolate(frame, [0, inEnd], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.inOut(Easing.quad),
        });

  const overlayOpacity =
    outType === 'none'
      ? 1
      : interpolate(frame, [outStart, outStart + 5], [1, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.out(Easing.quad),
        });

  let tx = 0;
  let ty = 0;
  let sx = 1;
  let sy = 1;
  let blur = 0;
  let fgOpacity = 1;
  let clipPath: string | undefined;

  if (inType !== 'none' && frame < inEnd) {
    const p = interpolate(frame, [0, inEnd], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.bezier(0.16, 1, 0.3, 1),
    });
    const opP = interpolate(frame, [0, Math.max(3, Math.round(inEnd * 0.75))], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.quad),
    });

    switch (inType) {
      case 'whipLeft':
        tx = interpolate(p, [0, 1], [1080, 0]);
        sx = interpolate(p, [0, 0.4, 1], [1.06, 1.03, 1]);
        sy = interpolate(p, [0, 1], [0.95, 1]);
        blur = interpolate(p, [0, 0.75, 1], [12, 3, 0]);
        fgOpacity = opP;
        break;
      case 'whipRight':
        tx = interpolate(p, [0, 1], [-1080, 0]);
        sx = interpolate(p, [0, 0.4, 1], [1.06, 1.03, 1]);
        sy = interpolate(p, [0, 1], [0.95, 1]);
        blur = interpolate(p, [0, 0.75, 1], [12, 3, 0]);
        fgOpacity = opP;
        break;
      case 'zoomIn': {
        const s = interpolate(p, [0, 1], [1.34, 1]);
        sx = s;
        sy = s;
        blur = interpolate(p, [0, 0.7, 1], [10, 2, 0]);
        fgOpacity = opP;
        break;
      }
      case 'zoomOut': {
        const s = interpolate(p, [0, 1], [0.74, 1]);
        sx = s;
        sy = s;
        blur = interpolate(p, [0, 0.65, 1], [7, 1.5, 0]);
        fgOpacity = opP;
        break;
      }
      case 'slideUp':
        ty = interpolate(p, [0, 1], [580, 0]);
        blur = interpolate(p, [0, 0.7, 1], [7, 1.5, 0]);
        fgOpacity = opP;
        break;
      case 'slideDown':
        ty = interpolate(p, [0, 1], [-580, 0]);
        blur = interpolate(p, [0, 0.7, 1], [7, 1.5, 0]);
        fgOpacity = opP;
        break;
      case 'wipeRight': {
        const pct = Math.max(0, 100 - p * 100);
        clipPath = `inset(0 ${pct.toFixed(1)}% 0 0)`;
        fgOpacity = 1;
        break;
      }
      case 'dissolve':
        fgOpacity = p;
        break;
    }
  } else if (outType !== 'none' && frame >= outStart) {
    const p = interpolate(frame, [outStart, outEnd], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.in(Easing.cubic),
    });
    switch (outType) {
      case 'whipLeft':
        tx = interpolate(p, [0, 1], [0, -560]);
        blur = interpolate(p, [0, 1], [0, 8]);
        fgOpacity = interpolate(p, [0, 1], [1, 0]);
        break;
      case 'whipRight':
        tx = interpolate(p, [0, 1], [0, 560]);
        blur = interpolate(p, [0, 1], [0, 8]);
        fgOpacity = interpolate(p, [0, 1], [1, 0]);
        break;
      case 'zoomIn': {
        const s = interpolate(p, [0, 1], [1, 1.24]);
        sx = s;
        sy = s;
        blur = interpolate(p, [0, 1], [0, 7]);
        fgOpacity = interpolate(p, [0, 1], [1, 0]);
        break;
      }
      case 'zoomOut': {
        const s = interpolate(p, [0, 1], [1, 0.80]);
        sx = s;
        sy = s;
        blur = interpolate(p, [0, 1], [0, 6]);
        fgOpacity = interpolate(p, [0, 1], [1, 0]);
        break;
      }
      case 'slideUp':
        ty = interpolate(p, [0, 1], [0, -340]);
        fgOpacity = interpolate(p, [0, 1], [1, 0]);
        break;
      case 'slideDown':
        ty = interpolate(p, [0, 1], [0, 340]);
        fgOpacity = interpolate(p, [0, 1], [1, 0]);
        break;
      default:
        fgOpacity = interpolate(p, [0, 1], [1, 0]);
        break;
    }
  }

  const fgStyle: React.CSSProperties = {
    transform: `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`,
    filter: blur > 0.2 ? `blur(${blur.toFixed(1)}px)` : undefined,
    opacity: fgOpacity,
    clipPath,
  };

  return (
    <AbsoluteFill>
      {children({backdropOpacity, fgStyle, overlayOpacity})}
      {flareColor && inType !== 'none' && inType !== 'dissolve' ? (
        <TransitionFlare at={0} frames={14} color={flareColor} />
      ) : null}
    </AbsoluteFill>
  );
};
