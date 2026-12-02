import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {SURFACE_MODE} from '../config';
import * as SubData from '../data/subtitles';
import {C, FONT_DISPLAY, FONT_IMPACT, HARD, SUBTITLE_ACCENT, trUpper} from '../theme';

type SubWord = {w: string; s: number; e: number};
type SubBlock = {text: string; start: number; end: number; words: SubWord[]};
type Chunk = {text: string; start: number; end: number};

const RAW_DATA = SubData as {SUB_BLOCKS?: SubBlock[]; SUBS?: Chunk[]};

/**
 * Turkish-safe synchronized subtitles.
 * - Soft mode (default): pure WHITE (#FFFFFF) 65px word-timed impact subtitles at y = 1425, zero multi-color distractors.
 * - Brutal mode: single-line responsive subtitle with optional caller-supplied accents.
 */
export const Subtitles: React.FC<{y?: number; accents?: string[]}> = ({y, accents = []}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const isSoft = SURFACE_MODE === 'soft';
  const resolvedY = y ?? (isSoft ? 1425 : 1340);

  const blocks: SubBlock[] | undefined = RAW_DATA.SUB_BLOCKS;
  if (isSoft || blocks) {
    const normalizedBlocks: SubBlock[] =
      blocks ??
      (RAW_DATA.SUBS ?? []).map((c) => ({
        text: c.text,
        start: c.start,
        end: c.end,
        words: [{w: c.text, s: c.start, e: c.end}],
      }));

    let active: SubBlock | null = null;
    for (let i = 0; i < normalizedBlocks.length; i++) {
      const b = normalizedBlocks[i];
      const nextStart = i + 1 < normalizedBlocks.length ? normalizedBlocks[i + 1].start : b.end + 1.65;
      const holdUntil = Math.min(nextStart - 0.04, b.end + 0.55);
      if (t >= b.start - 0.04 && t < holdUntil) {
        active = b;
        break;
      }
    }
    if (!active) return null;

    const blockStartF = Math.round(active.start * fps);
    const blockSpring = spring({
      frame: frame - blockStartF,
      fps,
      config: {stiffness: 290, damping: 18, mass: 0.55},
    });
    const blockScale = interpolate(blockSpring, [0, 1], [0.88, 1]);

    return (
      <AbsoluteFill style={{pointerEvents: 'none'}}>
        <div
          style={{
            position: 'absolute',
            top: resolvedY,
            left: 40,
            width: 1000,
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            alignItems: 'baseline',
            gap: '6px 26px',
            transform: `scale(${blockScale})`,
          }}
        >
          {active.words.map((w, idx) => {
            const wStartF = Math.round(w.s * fps);
            const ws = spring({
              frame: frame - wStartF,
              fps,
              config: {stiffness: 320, damping: 15, mass: 0.5},
            });
            const pulse = interpolate(
              t,
              [w.s - 0.02, w.s + 0.08, w.s + 0.26],
              [1, 1.05, 1],
              {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}
            );
            const ty = interpolate(ws, [0, 1], [12, 0]);

            return (
              <span
                key={`${active!.start}-${idx}`}
                style={{
                  display: 'inline-block',
                  fontFamily: FONT_IMPACT,
                  fontSize: 65,
                  fontWeight: 400,
                  lineHeight: 1.16,
                  color: '#FFFFFF',
                  opacity: 1,
                  transform: `translateY(${ty}px) scale(${pulse})`,
                  WebkitTextStroke: '5px #000000',
                  paintOrder: 'stroke fill',
                  textShadow: '0 8px 24px rgba(0,0,0,0.92), 3px 3px 0px #000000',
                  letterSpacing: 0.8,
                  whiteSpace: 'nowrap',
                }}
              >
                {trUpper(w.w)}
              </span>
            );
          })}
        </div>
      </AbsoluteFill>
    );
  }

  const subs = RAW_DATA.SUBS ?? [];
  const active = subs.find((c) => t >= c.start && t <= c.end);
  if (!active) return null;

  const startF = Math.round(active.start * fps);
  const s = spring({frame: frame - startF, fps, config: {stiffness: 240, damping: 18}});
  const scale = interpolate(s, [0, 1], [0.85, 1]);
  const accentSet = new Set(accents.map((a) => trUpper(a)));
  const words = active.text.split(' ');
  const size = Math.min(48, Math.max(24, Math.floor((980 - Math.max(0, words.length - 1) * 14) / (active.text.length * 0.78))));

  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div
        style={{
          position: 'absolute',
          top: resolvedY,
          left: 30,
          width: 1020,
          display: 'flex',
          justifyContent: 'center',
          transform: `scale(${scale})`,
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            flexWrap: 'nowrap',
            gap: '0 14px',
            justifyContent: 'center',
            padding: '8px 20px',
            whiteSpace: 'nowrap',
          }}
        >
          {words.map((w, i) => {
            const clean = w.replace(/[.,!?]/g, '');
            const isAcc = accentSet.has(trUpper(clean));
            return (
              <span
                key={i}
                style={{
                  fontFamily: FONT_DISPLAY,
                  fontWeight: 900,
                  fontSize: size,
                  lineHeight: 1.05,
                  color: isAcc ? SUBTITLE_ACCENT : C.white,
                  textShadow: HARD(3, 3, C.black),
                  WebkitTextStroke: '2.5px #000',
                  paintOrder: 'stroke fill',
                  letterSpacing: 0.5,
                }}
              >
                {trUpper(w)}
              </span>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};
