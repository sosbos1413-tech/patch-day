import { useState } from 'react';
import { View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import type { HerdResult } from './src/engine/herd';
import { GameScreen } from './src/ui/GameScreen';
import { IntroScreen, ResultScreen } from './src/ui/Screens';

type Phase = { name: 'intro' } | { name: 'play'; seed: number } | { name: 'result'; result: HerdResult };

export default function App() {
  const [phase, setPhase] = useState<Phase>({ name: 'intro' });
  const play = () => setPhase({ name: 'play', seed: (Date.now() ^ (Math.random() * 1e9)) | 0 });
  return (
    <View style={{ flex: 1 }}>
      {phase.name === 'intro' && <IntroScreen onStart={play} />}
      {phase.name === 'play' && (
        <GameScreen seed={phase.seed} onFinish={(r) => setPhase({ name: 'result', result: r })} />
      )}
      {phase.name === 'result' && <ResultScreen result={phase.result} onAgain={play} />}
      <StatusBar style="dark" />
    </View>
  );
}
