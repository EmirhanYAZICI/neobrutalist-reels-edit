import React from 'react';
import {AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {SURFACE_MODE} from '../config';
import {BORDER, C, CARD_SHADOW, FONT_DISPLAY, FONT_MONO, HARD, SOFT_BORDER, hexRgba, trUpper} from '../theme';

/**
 * Centered headline card positioned neatly above the hero media window.
 * Never renders oval kicker pills above the headline.
 */
export const NewsHeadline: React.FC<{
  text: string;
  at?: number;
  top?: number;
  kicker?: string;
  accentBg?: string;
  fontSize?: number;
}> = ({text, at = 0, top, accentBg = C.yellow, fontSize = 48}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const local = frame - at;
  if (local < 0) return null;

  const isSoft = SURFACE_MODE === 'soft';
  const resolvedTop = top ?? (isSoft ? 518 : 448);
  const s = spring({frame: local, fps, config: {stiffness: 210, damping: 20, mass: 0.7}});
  const ty = interpolate(s, [0, 1], [28, 0]);
  const sc = interpolate(s, [0, 1], [0.95, 1]);
  const op = interpolate(local, [0, 5], [0, 1], {
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  const parts = text.split(/(\{[^}]+\})/).filter(Boolean);
  const darkTextOnAccent = accentBg === C.yellow || accentBg === C.volt || accentBg === C.acid;

  return (
    <div
      style={{
        position: 'absolute',
        top: resolvedTop,
        left: 40,
        width: 1000,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        transform: `translateY(${ty}px) scale(${sc})`,
        opacity: op,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          backgroundColor: isSoft ? 'rgba(10, 15, 24, 0.80)' : C.concrete,
          border: isSoft ? SOFT_BORDER(0.14) : BORDER(),
          borderRadius: isSoft ? 16 : 0,
          boxShadow: isSoft ? `${CARD_SHADOW}, 0 0 32px ${hexRgba(accentBg, 0.10)}` : HARD(),
          backdropFilter: isSoft ? 'blur(14px)' : undefined,
          padding: '12px 26px',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          alignItems: 'center',
          gap: '6px 12px',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {parts.map((part, idx) => {
          const isHot = part.startsWith('{') && part.endsWith('}');
          const clean = trUpper(isHot ? part.slice(1, -1) : part);
          const wipe = isHot
            ? interpolate(local, [0, 5], [0, 1], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
                easing: Easing.out(Easing.cubic),
              })
            : 0;
          if (!isHot) {
            return (
              <span
                key={idx}
                style={{
                  position: 'relative',
                  fontFamily: FONT_DISPLAY,
                  fontWeight: 900,
                  fontSize,
                  lineHeight: 1.12,
                  color: C.white,
                  padding: '3px 0',
                  whiteSpace: 'nowrap',
                }}
              >
                {clean}
              </span>
            );
          }
          return (
            <span
              key={idx}
              style={{
                position: 'relative',
                display: 'inline-block',
                fontFamily: FONT_DISPLAY,
                fontWeight: 900,
                fontSize,
                lineHeight: 1.12,
                borderRadius: isSoft ? 9 : 0,
                padding: '3px 14px',
                overflow: 'hidden',
                backgroundColor: 'rgba(255,255,255,0.08)',
                whiteSpace: 'nowrap',
              }}
            >
              <span
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: `${wipe * 100}%`,
                  backgroundColor: accentBg,
                  borderRadius: isSoft ? 9 : 0,
                }}
              />
              <span
                style={{
                  position: 'relative',
                  color: wipe > 0.45 ? (darkTextOnAccent ? C.black : C.white) : C.white,
                }}
              >
                {clean}
              </span>
            </span>
          );
        })}
      </div>
    </div>
  );
};

/** Compact frosted or brutalist source tag badge. */
export const SourceTag: React.FC<{
  label: string;
  at?: number;
  top?: number;
  left?: number;
  right?: number;
}> = ({label, at = 2, top = 1236, left = 44, right}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const local = frame - at;
  if (local < 0) return null;

  const isSoft = SURFACE_MODE === 'soft';
  const s = spring({frame: local, fps, config: {stiffness: 200, damping: 20}});
  const ty = interpolate(s, [0, 1], [14, 0]);

  return (
    <div
      style={{
        position: 'absolute',
        top,
        left: right !== undefined ? undefined : left,
        right,
        display: 'flex',
        alignItems: 'center',
        borderRadius: isSoft ? 10 : 0,
        overflow: 'hidden',
        border: isSoft ? SOFT_BORDER(0.14) : BORDER(4),
        boxShadow: isSoft ? '0 10px 26px rgba(0, 0, 0, 0.48)' : HARD(6, 6),
        backdropFilter: isSoft ? 'blur(12px)' : undefined,
        transform: `translateY(${ty}px)`,
        opacity: interpolate(local, [0, 4], [0, 1], {extrapolateRight: 'clamp'}),
        pointerEvents: 'none',
      }}
    >
      <span
        style={{
          backgroundColor: 'rgba(247, 245, 239, 0.94)',
          color: C.black,
          fontFamily: FONT_MONO,
          fontWeight: 800,
          fontSize: 17,
          padding: '5px 12px',
          letterSpacing: 1.2,
        }}
      >
        KAYNAK
      </span>
      <span
        style={{
          backgroundColor: isSoft ? 'rgba(11, 17, 27, 0.84)' : C.concrete,
          color: C.white,
          fontFamily: FONT_MONO,
          fontWeight: 700,
          fontSize: 17,
          padding: '5px 14px',
          letterSpacing: 1,
        }}
      >
        {trUpper(label)}
      </span>
    </div>
  );
};

/** Tabular rolling stat counter card supporting any numeric unit and theme palette. */
export const RollingStat: React.FC<{
  at: number;
  to: number;
  unit: string;
  label?: string;
  bg?: string;
  color?: string;
  top?: number;
  right?: number;
  left?: number;
  durationFrames?: number;
}> = ({
  at,
  to,
  unit,
  label,
  bg = C.yellow,
  color = C.black,
  top = 1236,
  right,
  left,
  durationFrames = 24,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame - at;
  if (t < 0) return null;

  const isSoft = SURFACE_MODE === 'soft';
  const s = spring({frame: t, fps, config: {stiffness: 200, damping: 18}});
  const p = interpolate(t, [0, durationFrames], [0, 1], {extrapolateRight: 'clamp'});
  const eased = 1 - Math.pow(1 - p, 3);
  const val = Math.round(to * eased);
  const formatted = val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const op = interpolate(t, [0, 4], [0, 1], {extrapolateRight: 'clamp'});

  return (
    <div
      style={{
        position: 'absolute',
        top,
        left,
        right,
        opacity: op,
        transform: `scale(${interpolate(s, [0, 1], [0.82, 1])})`,
        background: isSoft ? `linear-gradient(145deg, ${bg} 0%, ${hexRgba(bg, 0.88)} 100%)` : bg,
        border: isSoft ? SOFT_BORDER(0.24) : BORDER(6),
        borderRadius: isSoft ? 16 : 0,
        boxShadow: isSoft ? `0 18px 42px rgba(0, 0, 0, 0.56), 0 0 28px ${hexRgba(bg, 0.25)}` : HARD(10, 10),
        padding: '10px 24px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        pointerEvents: 'none',
      }}
    >
      {label ? (
        <span
          style={{
            fontFamily: FONT_MONO,
            fontWeight: 800,
            fontSize: 17,
            letterSpacing: 2,
            color,
            opacity: 0.82,
          }}
        >
          {trUpper(label)}
        </span>
      ) : null}
      <div style={{display: 'flex', alignItems: 'baseline', gap: 10}}>
        <span
          style={{
            fontFamily: FONT_MONO,
            fontWeight: 900,
            fontSize: 66,
            lineHeight: 1.0,
            color,
            fontVariantNumeric: 'tabular-nums',
            letterSpacing: -2,
          }}
        >
          {formatted}
        </span>
        <span style={{fontFamily: FONT_DISPLAY, fontWeight: 900, fontSize: 30, color}}>
          {trUpper(unit)}
        </span>
      </div>
    </div>
  );
};

/** Centered freeze-frame pause timecode pill with oversized floating question mark. */
export const FreezeQuestion: React.FC<{
  at: number;
  timeLabel?: string;
  winTop?: number;
  winHeight?: number;
}> = ({at, timeLabel = '00:05', winTop = 655, winHeight = 562}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame - at;
  if (t < 0) return null;

  const isSoft = SURFACE_MODE === 'soft';
  const s = spring({frame: t, fps, config: {stiffness: 220, damping: 14, mass: 0.85}});
  const rot = Math.sin(t * 0.28) * 2.2;
  const centerY = winTop + winHeight / 2;

  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div
        style={{
          position: 'absolute',
          top: winTop + 20,
          right: 62,
          backgroundColor: 'rgba(10, 15, 24, 0.82)',
          border: isSoft ? `1.5px solid ${hexRgba(C.yellow, 0.55)}` : BORDER(4),
          borderRadius: isSoft ? 10 : 0,
          backdropFilter: isSoft ? 'blur(10px)' : undefined,
          boxShadow: isSoft ? '0 8px 24px rgba(0, 0, 0, 0.5)' : HARD(6, 6),
          padding: '6px 14px',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          fontFamily: FONT_MONO,
          fontWeight: 800,
          fontSize: 20,
          color: C.white,
        }}
      >
        <span style={{color: C.red}}>❚❚</span>
        <span>{timeLabel}</span>
      </div>

      <div
        style={{
          position: 'absolute',
          top: centerY - 210,
          left: 0,
          width: 1080,
          textAlign: 'center',
          transform: `rotate(${rot}deg) scale(${interpolate(s, [0, 1], [0.35, 1])})`,
          fontFamily: FONT_DISPLAY,
          fontWeight: 900,
          fontSize: 420,
          lineHeight: 0.9,
          color: C.yellow,
          filter: `drop-shadow(0px 18px 46px rgba(0, 0, 0, 0.88)) drop-shadow(0px 0px 32px ${hexRgba(C.yellow, 0.35)})`,
        }}
      >
        ?
      </div>
    </AbsoluteFill>
  );
};

export type TimelineMilestone = {year: string; sub: string; at: number};

/** Configurable horizontal milestone strip with animated progress connector. */
export const HistoryTimelineStrip: React.FC<{
  milestones: TimelineMilestone[];
  top?: number;
}> = ({milestones, top = 1236}) => {
  const frame = useCurrentFrame();
  const isSoft = SURFACE_MODE === 'soft';

  let activeIdx = -1;
  for (let i = 0; i < milestones.length; i++) {
    if (frame >= milestones[i].at) activeIdx = i;
  }
  const progress =
    milestones.length <= 1 || activeIdx < 0
      ? 0
      : Math.max(0.08, activeIdx / (milestones.length - 1));

  return (
    <div
      style={{
        position: 'absolute',
        top,
        left: 40,
        width: 1000,
        height: 144,
        backgroundColor: isSoft ? 'rgba(11, 17, 27, 0.84)' : C.concrete,
        border: isSoft ? SOFT_BORDER(0.14) : BORDER(),
        borderRadius: isSoft ? 18 : 0,
        boxShadow: isSoft ? CARD_SHADOW : HARD(),
        backdropFilter: isSoft ? 'blur(14px)' : undefined,
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-around',
        padding: '0 24px',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: 140,
          right: 140,
          top: '50%',
          height: 3,
          marginTop: -1.5,
          backgroundColor: 'rgba(255, 255, 255, 0.12)',
          borderRadius: isSoft ? 4 : 0,
        }}
      >
        <div
          style={{
            width: `${progress * 100}%`,
            height: '100%',
            background: C.yellow,
            boxShadow: isSoft ? `0 0 12px ${hexRgba(C.yellow, 0.6)}` : undefined,
          }}
        />
      </div>

      {milestones.map((n, i) => {
        const active = frame >= n.at;
        const local = frame - n.at;
        const sc = active
          ? interpolate(Math.min(1, local / 8), [0, 1], [1.14, 1], {easing: Easing.out(Easing.cubic)})
          : 0.94;
        return (
          <div
            key={i}
            style={{
              position: 'relative',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              padding: '10px 24px',
              borderRadius: isSoft ? 14 : 0,
              backgroundColor: active ? C.yellow : 'rgba(16, 24, 38, 0.92)',
              border: active
                ? isSoft
                  ? `1.5px solid ${hexRgba(C.white, 0.35)}`
                  : BORDER(4)
                : isSoft
                  ? SOFT_BORDER(0.14)
                  : BORDER(4),
              boxShadow:
                active && isSoft
                  ? `0 10px 26px rgba(0, 0, 0, 0.45), 0 0 22px ${hexRgba(C.yellow, 0.35)}`
                  : 'none',
              transform: `scale(${sc})`,
              opacity: active ? 1 : 0.48,
            }}
          >
            <span
              style={{
                fontFamily: FONT_MONO,
                fontWeight: 900,
                fontSize: 42,
                lineHeight: 1.0,
                color: active ? C.black : C.white,
              }}
            >
              {n.year}
            </span>
            <span
              style={{
                fontFamily: FONT_MONO,
                fontWeight: 800,
                fontSize: 15,
                letterSpacing: 1,
                color: active ? C.black : C.white,
                marginTop: 4,
              }}
            >
              {trUpper(n.sub)}
            </span>
          </div>
        );
      })}
    </div>
  );
};
