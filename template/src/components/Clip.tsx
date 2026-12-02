import React from 'react';
import {AbsoluteFill, Easing, Img, OffthreadVideo, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {SURFACE_MODE} from '../config';
import {BACKDROP_BRIGHTNESS, BORDER, C, FPS, HARD, hexRgba} from '../theme';

export type ClipProps = {
  src: string;
  /** Render a sharp still frame via <Img> with smooth Ken Burns instead of a looping video. */
  isImage?: boolean;
  /** Video start offset in seconds (alias: fromSec). */
  from?: number;
  fromSec?: number;
  speed?: number;
  zoom?: [number, number];
  panX?: [number, number];
  panY?: [number, number];
  durationFrames?: number;
  backdrop?: boolean;
  backdropOpacity?: number;
  winWidth?: number;
  winHeight?: number;
  winTop?: number;
  borderColor?: string;
  accentColor?: string;
  borderRadius?: number;
  objectPosition?: string;
  transformOrigin?: string;
  filter?: string;
  fullBleed?: boolean;
  windowStyle?: React.CSSProperties;
  style?: React.CSSProperties;
  children?: React.ReactNode;
};

const DEFAULT_GRADE = 'contrast(1.08) saturate(1.07) brightness(1.02)';

/**
 * Centered sharpness-preserving media window (video or still image) with atmospheric V1 backdrop.
 * Adapts smoothly between 'soft' (rounded frosted A-10 standard) and 'brutal' (0px hard border).
 */
export const Clip: React.FC<ClipProps> = ({
  src,
  isImage = false,
  from,
  fromSec,
  speed = 1,
  zoom = [1.0, 1.07],
  panX = [0, 0],
  panY = [0, 0],
  durationFrames = 120,
  backdrop = true,
  backdropOpacity = 1,
  winWidth,
  winHeight,
  winTop,
  borderColor,
  accentColor,
  borderRadius,
  objectPosition = '50% 50%',
  transformOrigin = '50% 50%',
  filter = DEFAULT_GRADE,
  fullBleed = false,
  windowStyle,
  style,
  children,
}) => {
  const frame = useCurrentFrame();
  const isSoft = SURFACE_MODE === 'soft';

  const resolvedWidth = winWidth ?? (isSoft ? 1000 : 1040);
  const resolvedHeight = winHeight ?? Math.round((resolvedWidth * 9) / 16);
  const resolvedTop = winTop ?? (isSoft ? 655 : 600);
  const resolvedBorderColor = accentColor ?? borderColor ?? C.yellow;
  const resolvedRadius = borderRadius ?? (isSoft ? 22 : 0);

  const endF = Math.max(1, durationFrames);
  const ease = isSoft ? Easing.inOut(Easing.sin) : undefined;

  const scale = interpolate(frame, [0, endF], zoom, {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: ease,
  });
  const tx = interpolate(frame, [0, endF], panX, {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: ease,
  });
  const ty = interpolate(frame, [0, endF], panY, {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: ease,
  });

  const trimBefore = Math.round((fromSec ?? from ?? 0) * FPS);

  const renderMedia = (customStyle: React.CSSProperties) =>
    isImage ? (
      <Img src={staticFile(src)} style={customStyle} />
    ) : (
      <OffthreadVideo
        src={staticFile(src)}
        trimBefore={trimBefore}
        playbackRate={speed}
        muted
        style={customStyle}
      />
    );

  if (fullBleed) {
    return (
      <AbsoluteFill style={{overflow: 'hidden', backgroundColor: C.black, ...style}}>
        <div
          style={{
            width: '100%',
            height: '100%',
            transform: `translate(${tx}px, ${ty}px) scale(${scale})`,
            transformOrigin,
          }}
        >
          {renderMedia({
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition,
            filter,
          })}
        </div>
        {children}
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill style={{overflow: 'hidden', backgroundColor: backdrop ? C.black : 'transparent', ...style}}>
      {backdrop ? (
        <AbsoluteFill style={{opacity: backdropOpacity, backgroundColor: C.black}}>
          <AbsoluteFill style={{transform: 'scale(1.30)'}}>
            {renderMedia({
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              filter: `blur(42px) brightness(${isSoft ? 0.40 : BACKDROP_BRIGHTNESS}) saturate(1.18) contrast(1.06)`,
            })}
          </AbsoluteFill>
          {isSoft ? (
            <AbsoluteFill
              style={{
                background:
                  'radial-gradient(circle at 50% 48%, rgba(10,18,32,0.10) 0%, rgba(5,8,13,0.72) 100%)',
              }}
            />
          ) : null}
        </AbsoluteFill>
      ) : null}

      <div
        style={{
          position: 'absolute',
          left: (1080 - resolvedWidth) / 2,
          top: resolvedTop,
          width: resolvedWidth,
          height: resolvedHeight,
          borderRadius: resolvedRadius,
          border: isSoft
            ? `1.5px solid ${hexRgba(resolvedBorderColor, 0.28)}`
            : BORDER(undefined, resolvedBorderColor),
          boxShadow: isSoft
            ? `0 28px 75px rgba(0, 0, 0, 0.80), 0 0 46px ${hexRgba(resolvedBorderColor, 0.14)}`
            : HARD(14, 14),
          overflow: 'hidden',
          backgroundColor: '#060B12',
          ...windowStyle,
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            transform: `translate(${tx}px, ${ty}px) scale(${scale})`,
            transformOrigin,
          }}
        >
          {renderMedia({
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition,
            filter,
          })}
        </div>
        {isSoft ? (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: resolvedRadius,
              boxShadow: 'inset 0 0 38px rgba(0, 0, 0, 0.28)',
              pointerEvents: 'none',
            }}
          />
        ) : null}
      </div>

      {children}
    </AbsoluteFill>
  );
};

/** Ergonomic alias matching anti-ucak-skil compositions. */
export const MediaClip = Clip;
