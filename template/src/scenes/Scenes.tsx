import React from 'react';
import {AbsoluteFill, Sequence} from 'remotion';
import {MediaClip} from '../components/Clip';
import {NewsHeadline, SourceTag} from '../components/Graphics';
import {TransitionSlot, TransitionType} from '../components/Transitions';
import {C, f} from '../theme';

type SceneBlockProps = {
  fromSec: number;
  toSec: number;
  totalFrames: number;
  inType?: TransitionType;
  outType?: TransitionType;
  inFrames?: number;
  overlapOut?: number;
  flareColor?: string;
  children: (ctx: {
    backdropOpacity: number;
    fgStyle: React.CSSProperties;
    overlayOpacity: number;
    exactFrames: number;
  }) => React.ReactNode;
};

/** Wraps a scene on spoken boundaries with Premiere-style overlap tail. */
export const SceneBlock: React.FC<SceneBlockProps> = ({
  fromSec,
  toSec,
  totalFrames,
  inType = 'whipLeft',
  outType = 'dissolve',
  inFrames = 9,
  overlapOut = 9,
  flareColor,
  children,
}) => {
  const from = f(fromSec);
  const exactFrames = Math.max(1, f(toSec) - from);
  const maxDur = Math.max(1, totalFrames - from);
  const totalDur = Math.min(maxDur, exactFrames + (outType === 'none' ? 0 : overlapOut));

  return (
    <Sequence from={from} durationInFrames={totalDur} layout="none">
      <TransitionSlot
        exactFrames={exactFrames}
        inType={inType}
        outType={outType}
        inFrames={inFrames}
        outFrames={overlapOut}
        flareColor={flareColor}
      >
        {({backdropOpacity, fgStyle, overlayOpacity}) =>
          children({backdropOpacity, fgStyle, overlayOpacity, exactFrames})
        }
      </TransitionSlot>
    </Sequence>
  );
};

// Replace clip names and timings from Whisper transcript.
export const SCENES = {
  s1: {from: f(0), dur: f(2.8)},
  s2: {from: f(2.8), dur: f(2.2)},
};

export const TOTAL_FRAMES = SCENES.s2.from + SCENES.s2.dur;

export const Scene1: React.FC = () => (
  <SceneBlock fromSec={0.0} toSec={2.8} totalFrames={TOTAL_FRAMES} inType="none" outType="whipLeft" inFrames={0}>
    {({backdropOpacity, fgStyle, overlayOpacity, exactFrames}) => (
      <AbsoluteFill>
        <MediaClip
          src="hero_1x1.jpg"
          isImage
          zoom={[1.0, 1.06]}
          durationFrames={exactFrames + 9}
          winWidth={740}
          winHeight={740}
          winTop={588}
          transformOrigin="50% 58%"
          accentColor={C.yellow}
          backdropOpacity={backdropOpacity}
          windowStyle={fgStyle}
        />
        <AbsoluteFill style={{opacity: overlayOpacity}}>
          <NewsHeadline text="AÇILIŞ {DETAYI}" at={-6} top={472} />
          <SourceTag label="SAHNE 01 // GÖRSEL" at={4} top={1344} />
        </AbsoluteFill>
      </AbsoluteFill>
    )}
  </SceneBlock>
);

export const Scene2: React.FC = () => (
  <SceneBlock fromSec={2.8} toSec={5.0} totalFrames={TOTAL_FRAMES} inType="whipLeft" outType="none" inFrames={9}>
    {({backdropOpacity, fgStyle, overlayOpacity, exactFrames}) => (
      <AbsoluteFill>
        <MediaClip
          src="clips/hero.mp4"
          speed={1.0}
          zoom={[1.0, 1.08]}
          durationFrames={exactFrames}
          winWidth={1000}
          winHeight={562}
          winTop={655}
          accentColor={C.red}
          backdropOpacity={backdropOpacity}
          windowStyle={fgStyle}
        />
        <AbsoluteFill style={{opacity: overlayOpacity}}>
          <NewsHeadline text="İKİNCİ {SAHNE}" at={2} top={518} accentBg={C.red} />
          <SourceTag label="SİSTEM ANALİZİ" at={4} top={1236} />
        </AbsoluteFill>
      </AbsoluteFill>
    )}
  </SceneBlock>
);
