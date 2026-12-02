import React from 'react';
import {AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {SURFACE_MODE} from '../config';

/**
 * Channel logo bug.
 * In 'soft' mode (A-10 standard), sits cleanly centered just above the headline band (y = 356, width = 312).
 * In 'brutal' mode, sits in the top safe zone (y = 96).
 */
export const LogoBug: React.FC<{y?: number; width?: number; src?: string}> = ({
  y,
  width,
  src = 'logo.png',
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const isSoft = SURFACE_MODE === 'soft';

  const resolvedY = y ?? (isSoft ? 356 : 96);
  const resolvedWidth = width ?? (isSoft ? 312 : 300);

  const appear = interpolate(
    spring({frame: frame - 2, fps, config: {stiffness: 160, damping: 20}}),
    [0, 1],
    [0.88, 1]
  );

  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <Img
        src={staticFile(src)}
        style={{
          position: 'absolute',
          top: resolvedY,
          left: (1080 - resolvedWidth) / 2,
          width: resolvedWidth,
          height: 'auto',
          opacity: 0.96,
          transform: `scale(${appear})`,
          filter: isSoft
            ? 'drop-shadow(0px 8px 26px rgba(0,0,0,0.62))'
            : 'drop-shadow(5px 5px 0px rgba(0,0,0,0.85))',
        }}
      />
    </AbsoluteFill>
  );
};
