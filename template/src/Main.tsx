import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile} from 'remotion';
import {Chrome} from './components/Chrome';
import {Grain} from './components/Fx';
import {LogoBug} from './components/LogoBug';
import {Subtitles} from './components/Subtitles';
import {C, GRAIN} from './theme';
import {Scene1, Scene2, TOTAL_FRAMES} from './scenes/Scenes';

export {TOTAL_FRAMES};

export const Main: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: C.black}}>
    {/* Reference voiceover track for Studio preview; final audio mix is muxed via scripts/mix_audio.py */}
    <Audio src={staticFile('voice.mp3')} />

    <Scene1 />
    <Scene2 />

    <Grain opacity={GRAIN} />
    <Sequence from={0} durationInFrames={TOTAL_FRAMES} layout="none">
      <Chrome />
      <LogoBug />
      <Subtitles />
    </Sequence>
  </AbsoluteFill>
);
