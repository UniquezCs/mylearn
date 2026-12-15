import { useLayoutEffect, useRef } from "react";
import {
  Composition,
  Html5Audio,
  staticFile,
  useCurrentFrame,
  Sequence,
  Track,
} from "remotion";
import { paint } from "./art.js";
import times from "../lengths.json";
import speech from "../narration.json";
const Scene = ({ chapter }: { chapter: number }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const frame = useCurrentFrame();
  useLayoutEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (ctx) paint(ctx, chapter, frame / 30, times, speech);
  }, [frame, chapter]);
  return <canvas width={1920} height={1080} ref={ref} />;
};
const Film = () => (
  <>
    <Track name="流匹配">
      <Sequence name="从噪声到声音" durationInFrames={405}>
        <Scene chapter={0} />
      </Sequence>
      <Sequence name="构造训练样本" from={405} durationInFrames={465}>
        <Scene chapter={1} />
      </Sequence>
      <Sequence name="标出速度" from={870} durationInFrames={495}>
        <Scene chapter={2} />
      </Sequence>
      <Sequence name="训练模型" from={1365} durationInFrames={510}>
        <Scene chapter={3} />
      </Sequence>
      <Sequence name="生成语音块" from={1875} durationInFrames={495}>
        <Scene chapter={4} />
      </Sequence>
      <Sequence name="拆开一步" from={2370} durationInFrames={495}>
        <Scene chapter={5} />
      </Sequence>
      <Sequence name="条件平均" from={2865} durationInFrames={480}>
        <Scene chapter={6} />
      </Sequence>
      <Sequence name="生成多样性" from={3345} durationInFrames={525}>
        <Scene chapter={7} />
      </Sequence>
      <Sequence name="回到声音" from={3870} durationInFrames={525}>
        <Scene chapter={8} />
      </Sequence>
    </Track>
    <Html5Audio name="普通话旁白" src={staticFile("voice.mp3")} />
  </>
);
export const MyComposition = () => (
  <Composition
    id="FlowMatching"
    component={Film}
    durationInFrames={4395}
    fps={30}
    width={1920}
    height={1080}
  />
);
