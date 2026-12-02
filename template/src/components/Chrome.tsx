import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {FOOTER_TAG, SLATE_TAG, SURFACE_MODE} from '../config';
import {C, CHROME, FONT_MONO, HARD, SOFT_BORDER} from '../theme';

const TOP = 236;
const BOT = 1286;
const L = 40;
const R = 1040;
const TICK = 22;

const Tick: React.FC<{x: number; y: number; dx: 1 | -1; dy: 1 | -1}> = ({x, y, dx, dy}) => (
  <>
    <div
      style={{
        position: 'absolute',
        left: dx === 1 ? x : x - TICK,
        top: y,
        width: TICK,
        height: 3,
        backgroundColor: CHROME,
      }}
    />
    <div
      style={{
        position: 'absolute',
        left: x,
        top: dy === 1 ? y : y - TICK,
        width: 3,
        height: TICK,
        backgroundColor: CHROME,
      }}
    />
  </>
);

/** Broadcast telemetry pills (soft mode) or classic tactical hairlines (brutal mode). */
export const Chrome: React.FC<{
  slate?: string;
  footer?: string;
  showTimecode?: boolean;
}> = ({slate = SLATE_TAG, footer = FOOTER_TAG, showTimecode = true}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const totalSec = Math.floor(t);
  const mm = String(Math.floor(totalSec / 60)).padStart(2, '0');
  const ss = String(totalSec % 60).padStart(2, '0');
  const cs = String(Math.floor((t - totalSec) * 100)).padStart(2, '0');
  const rec = Math.floor(frame / Math.max(1, Math.round(fps / 2))) % 2 === 0;

  if (SURFACE_MODE === 'soft') {
    const parts = slate.split('//').map((s) => s.trim());
    const tagLeft = parts.length > 1 ? parts[0] : 'DOSYA';
    const tagRight = parts.length > 1 ? parts.slice(1).join(' // ') : slate;

    return (
      <AbsoluteFill style={{pointerEvents: 'none'}}>
        <div
          style={{
            position: 'absolute',
            top: 132,
            left: L,
            display: 'flex',
            alignItems: 'center',
            borderRadius: 10,
            overflow: 'hidden',
            border: SOFT_BORDER(0.12),
            boxShadow: '0 10px 26px rgba(0, 0, 0, 0.48)',
            backdropFilter: 'blur(12px)',
          }}
        >
          <div
            style={{
              backgroundColor: C.yellow,
              color: C.black,
              fontFamily: FONT_MONO,
              fontWeight: 800,
              fontSize: 18,
              padding: '5px 12px',
              letterSpacing: 1,
            }}
          >
            {tagLeft}
          </div>
          <div
            style={{
              backgroundColor: 'rgba(13, 21, 32, 0.78)',
              color: C.white,
              fontFamily: FONT_MONO,
              fontWeight: 700,
              fontSize: 18,
              padding: '5px 14px',
              letterSpacing: 1.5,
            }}
          >
            {tagRight}
          </div>
        </div>

        {showTimecode ? (
          <div
            style={{
              position: 'absolute',
              top: 132,
              right: 1080 - R,
              display: 'flex',
              alignItems: 'center',
              gap: 9,
              backgroundColor: 'rgba(13, 21, 32, 0.76)',
              border: SOFT_BORDER(0.14),
              borderRadius: 10,
              padding: '5px 14px',
              boxShadow: '0 10px 26px rgba(0, 0, 0, 0.45)',
              backdropFilter: 'blur(12px)',
              fontFamily: FONT_MONO,
              fontWeight: 700,
              fontSize: 18,
              letterSpacing: 1.8,
              color: 'rgba(255, 255, 255, 0.88)',
            }}
          >
            <span style={{color: C.red, opacity: rec ? 1 : 0.25, fontSize: 15}}>●</span>
            <span>{`${mm}:${ss}.${cs}`}</span>
          </div>
        ) : null}
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div
        style={{
          position: 'absolute',
          top: TOP,
          left: L,
          width: R - L,
          height: 2,
          backgroundColor: CHROME,
          opacity: 0.4,
        }}
      />
      <div
        style={{
          position: 'absolute',
          top: BOT,
          left: L,
          width: R - L,
          height: 2,
          backgroundColor: CHROME,
          opacity: 0.4,
        }}
      />

      <Tick x={L} y={TOP} dx={1} dy={1} />
      <Tick x={R} y={TOP} dx={-1} dy={1} />
      <Tick x={L} y={BOT} dx={1} dy={-1} />
      <Tick x={R} y={BOT} dx={-1} dy={-1} />

      <div
        style={{
          position: 'absolute',
          top: TOP - 42,
          left: L,
          fontFamily: FONT_MONO,
          fontSize: 22,
          fontWeight: 700,
          letterSpacing: 3,
          color: CHROME,
          textShadow: HARD(2, 2),
        }}
      >
        {slate}
      </div>

      {showTimecode ? (
        <div
          style={{
            position: 'absolute',
            top: TOP - 42,
            right: 1080 - R,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            fontFamily: FONT_MONO,
            fontSize: 22,
            fontWeight: 700,
            letterSpacing: 2,
            color: C.white,
            textShadow: HARD(2, 2),
          }}
        >
          <span
            style={{
              display: 'inline-block',
              width: 12,
              height: 12,
              borderRadius: '50%',
              backgroundColor: C.red,
              opacity: rec ? 1 : 0.25,
            }}
          />
          {mm}:{ss}:{cs}
        </div>
      ) : null}

      <div
        style={{
          position: 'absolute',
          top: BOT + 12,
          right: 1080 - R,
          fontFamily: FONT_MONO,
          fontSize: 18,
          fontWeight: 700,
          letterSpacing: 3,
          color: C.white,
          opacity: 0.5,
        }}
      >
        {footer}
      </div>
    </AbsoluteFill>
  );
};
