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
import { HeroSection } from '@/components/sections/HeroSection';
import { WorldsSection } from '@/components/sections/WorldsSection';
import { EngineLabSection } from '@/components/sections/EngineLabSection';
import { SpecsSection } from '@/components/sections/SpecsSection';
import { RoadmapSection } from '@/components/sections/RoadmapSection';
import { AccessSection } from '@/components/sections/AccessSection';
import { WorldDetailDrawer } from '@/components/worlds/WorldDetailDrawer';

const DEFAULT_SETTINGS: SceneSettings = {
  shaderMode: 'pbr',
  lightingPreset: 'twilight',
  autoRotate: true,
  coreEnergy: 1.0,
  ringSpread: 1.0,
};

export function App() {
  const [settings, setSettings] = useState<SceneSettings>(DEFAULT_SETTINGS);
  const [selectedWorld, setSelectedWorld] = useState<WorldItem | null>(null);
  const [telemetry, setTelemetry] = useState<TelemetryData>({
    fps: 60,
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

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen bg-[#0D1321] text-[#F0F4F8]">
        {/* Persistent real-time 3D WebGL stage */}
        <OrreryStage settings={settings} onTelemetry={setTelemetry} />

        {/* Subtle tactile grain overlay above canvas, below UI */}
        <div
          aria-hidden="true"
          className="grain-overlay pointer-events-none fixed inset-0 z-[1]"
        />

        {/* Top navigation */}
        <Navbar />

        {/* Main scrollable content chapters */}
        <main className="relative z-10">
          <HeroSection
            shaderMode={settings.shaderMode}
            onShaderChange={(shaderMode) => updateSettings({ shaderMode })}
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

        {/* Accessible slide-over world briefing drawer */}
        <WorldDetailDrawer
          world={selectedWorld}
          onClose={() => setSelectedWorld(null)}
          onApplyPreset={handleApplyPreset}
        />
      </div>
    </MotionConfig>
  );
}

export default App;
