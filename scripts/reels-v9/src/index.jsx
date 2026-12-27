import { registerRoot, Composition, staticFile } from 'remotion';
import React from 'react';
import { Reel, FPS } from './Reel';
import specs from '../specs.json';
import { Guide } from './Guide';
import { Pulse } from './Pulse';

const Any = (p) => {
  const l = specs.reels.find((x) => x.n === p.n)?.layout;
  return l === 'pulse' ? <Pulse {...p} /> : l === 'guide' ? <Guide {...p} /> : <Reel {...p} />;
};

const calc = async ({ props }) => {
  const al = await fetch(staticFile(`audio/${props.aud || props.n}.json`)).then((r) => r.json());
  const end = al.end[al.end.length - 1];
  return { durationInFrames: Math.ceil((end + 1.3) * FPS), props: { ...props, al } };
};

const Root = () => (
  <Composition id="Reel" component={Any} width={1080} height={1920} fps={FPS} durationInFrames={900}
    defaultProps={{ n: specs.reels[0].n, al: null }} calculateMetadata={calc} />
);

registerRoot(Root);
