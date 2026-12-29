import { useCallback, useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import AOS from 'aos';
import type {
  LightingPreset,
  SceneSettings,
  ShaderMode,
  TelemetryData,
  WorldItem,
} from '@/data/studioData';
import { OrreryStage } from '@/components/three/OrreryStage';
import { Navbar } from '@/components/sections/Navbar';
import { ChapterRail } from '@/components/sections/ChapterRail';
import { HeroSection } from '@/components/sections/HeroSection';
import { WorldsSection } from '@/components/sections/WorldsSection';
import { EngineLabSection } from '@/components/sections/EngineLabSection';
import { SpecsSection } from '@/components/sections/SpecsSection';
import { RoadmapSection } from '@/components/sections/RoadmapSection';
import { AccessSection } from '@/components/sections/AccessSection';
import { WorldDetailDrawer } from '@/components/worlds/WorldDetailDrawer';
import { sfx } from '@/lib/sfx';

const DEFAULT_SETTINGS: SceneSettings = {
  shaderMode: 'pbr',
  lightingPreset: 'twilight',
  cameraPreset: 'auto',
  autoRotate: true,
  coreEnergy: 1.0,
  ringSpread: 1.0,
  explodeFactor: 0.0,
};

export function App() {
  const [settings, setSettings] = useState<SceneSettings>(DEFAULT_SETTINGS);
  const [selectedWorld, setSelectedWorld] = useState<WorldItem | null>(null);
  const [loadProgress, setLoadProgress] = useState(0);
  const [modelReady, setModelReady] = useState(false);
  const [telemetry, setTelemetry] = useState<TelemetryData>({
    fps: 60,
    frameMs: 16.7,
    triangles: 0,
    drawCalls: 0,
    geometries: 0,
  });

  useEffect(() => {
    AOS.init({
      duration: 620,
      easing: 'ease-out-cubic',
      once: true,
      offset: 60,
      disable: () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    });
    const refreshTimer = window.setTimeout(() => AOS.refresh(), 180);
    return () => window.clearTimeout(refreshTimer);
  }, []);

  // Subtle keyboard shortcuts (never fire while typing in form fields)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === '1') {
        sfx.play('switch');
        setSettings((p) => ({ ...p, shaderMode: 'pbr' }));
      } else if (e.key === '2') {
        sfx.play('switch');
        setSettings((p) => ({ ...p, shaderMode: 'wireframe' }));
      } else if (e.key === '3') {
        sfx.play('switch');
        setSettings((p) => ({ ...p, shaderMode: 'clay' }));
      } else if (e.key === '4') {
        sfx.play('switch');
        setSettings((p) => ({ ...p, shaderMode: 'thermal' }));
      } else if (e.key === 'r' || e.key === 'R') {
        sfx.play('switch');
        setSettings((p) => ({ ...p, cameraPreset: 'auto', explodeFactor: 0.0 }));
      } else if (e.key === 'e' || e.key === 'E') {
        sfx.play('switch');
        setSettings((p) => ({
          ...p,
          explodeFactor: p.explodeFactor > 0.2 ? 0.0 : 0.85,
        }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const updateSettings = useCallback((patch: Partial<SceneSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
  }, []);

  const handleApplyPreset = useCallback(
    (shaderMode: ShaderMode, lightingPreset: LightingPreset) => {
      setSettings((prev) => ({ ...prev, shaderMode, lightingPreset }));
    },
    []
  );

  const handleLoadProgress = useCallback((progress: number, ready: boolean) => {
    setLoadProgress(progress);
    setModelReady(ready);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen bg-[#0C1220] text-[#F0F4F8]">
        <OrreryStage
          settings={settings}
          onTelemetry={setTelemetry}
          onLoadProgress={handleLoadProgress}
        />

        <div
          aria-hidden="true"
          className="grain-overlay pointer-events-none fixed inset-0 z-[1]"
        />

        <Navbar />
        <ChapterRail />

        <main className="relative z-10">
          <HeroSection
            shaderMode={settings.shaderMode}
            exploded={settings.explodeFactor > 0.2}
            loadProgress={loadProgress}
            modelReady={modelReady}
            onShaderChange={(shaderMode) => updateSettings({ shaderMode })}
            onToggleExplode={() =>
              updateSettings({
                explodeFactor: settings.explodeFactor > 0.2 ? 0.0 : 0.85,
              })
            }
          />
          <WorldsSection onSelectWorld={setSelectedWorld} />
          <EngineLabSection
            settings={settings}
            telemetry={telemetry}
            onChange={updateSettings}
            onReset={resetSettings}
          />
          <SpecsSection />
          <RoadmapSection />
          <AccessSection />
        </main>

        <WorldDetailDrawer
          world={selectedWorld}
          onClose={() => setSelectedWorld(null)}
          onSelectWorld={setSelectedWorld}
          onApplyPreset={handleApplyPreset}
        />
      </div>
    </MotionConfig>
  );
}

export default App;
