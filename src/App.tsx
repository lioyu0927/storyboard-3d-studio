import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CameraState,
  CatalogItem,
  GizmoMode,
  HotbarSlot,
  InteractionMode,
  LightingState,
  LookMode,
  OverlaySettings,
  RenderMode,
  SavedCut,
  SceneObjectData,
} from './types/scene';
import {
  DEFAULT_HOTBAR_SLOTS,
  LIGHTING_PRESETS,
  SCENE_TEMPLATES,
  SceneTemplate,
} from './data/presets';
import { SceneEngine } from './three/SceneEngine';
import { ViewportOverlay } from './components/ViewportOverlay';
import { TopCenterBar } from './components/TopCenterBar';
import { LeftScenePanel } from './components/LeftScenePanel';
import { TopRightCameraCard } from './components/TopRightCameraCard';
import { FloatingHotbar } from './components/FloatingHotbar';
import { SelectedObjectBar } from './components/SelectedObjectBar';

const INITIAL_TEMPLATE = SCENE_TEMPLATES[0];

const INITIAL_OVERLAYS: OverlaySettings = {
  showAllHelpers: true,
  showGrid: true,
  exportGrid: false,
  showEdges: true,
  showGazeVectors: true,
  guideThirds: false,
  guideDiagonals: false,
  showCrosshair: true,
  exportSlateBar: true,
};

function makeId(prefix = 'obj'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}`;
}

function triggerDownload(dataUrl: string, filename: string) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export function App() {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const pipCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<SceneEngine | null>(null);

  const [objects, setObjects] = useState<SceneObjectData[]>(() => structuredClone(INITIAL_TEMPLATE.objects));
  const [undoStack, setUndoStack] = useState<SceneObjectData[][]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [interactionMode, setInteractionMode] = useState<InteractionMode>('camera');
  const [lookMode, setLookMode] = useState<LookMode>('free');
  const lookModeRef = useRef<LookMode>('free');
  lookModeRef.current = lookMode;
  const [gizmoMode, setGizmoMode] = useState<GizmoMode>('translate');
  const [camera, setCamera] = useState<CameraState>(() => ({ ...INITIAL_TEMPLATE.camera }));
  const [lighting, setLighting] = useState<LightingState>(() => ({ ...LIGHTING_PRESETS[INITIAL_TEMPLATE.lighting].state }));
  const [overlays, setOverlays] = useState<OverlaySettings>(INITIAL_OVERLAYS);
  const [renderMode, setRenderMode] = useState<RenderMode>('studio');

  // Minecraft-style Hotbar (0..8 => keys 1..9, null => key 0 Select/Edit)
  const [slots, setSlots] = useState<HotbarSlot[]>(() => structuredClone(DEFAULT_HOTBAR_SLOTS));
  const [activeSlot, setActiveSlot] = useState<number | null>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [swapMouse, setSwapMouse] = useState(false);
  const [isPointerLocked, setIsPointerLocked] = useState(false);
  const [altHeld, setAltHeld] = useState(false);
  const [menuCollapseTick, setMenuCollapseTick] = useState(0);
  const [savedCuts, setSavedCuts] = useState<SavedCut[]>([]);
  const [screenLayout, setScreenLayout] = useState<{ label: string; zone: 'left' | 'center' | 'right'; dist: number }[]>([]);

  const pushUndo = useCallback((prev: SceneObjectData[]) => {
    setUndoStack((stk) => [...stk.slice(-24), structuredClone(prev)]);
  }, []);

  useEffect(() => {
    if (!viewportRef.current) return;
    const engine = new SceneEngine(viewportRef.current, camera, overlays, lighting, {
      onCameraChange: (next) => setCamera(next),
      onPlaceObject: (data) => {
        const newId = makeId(data.category);
        setObjects((prev) => {
          pushUndo(prev);
          return [...prev, { ...data, id: newId }];
        });
        if (data.category === 'character' || data.category === 'building') {
          setActiveSlot(null);
          setSelectedId(newId);
        }
      },
      onDestroyObject: (id) => {
        setObjects((prev) => {
          pushUndo(prev);
          return prev.filter((o) => o.id !== id);
        });
        setSelectedId((cur) => (cur === id ? null : cur));
      },
      onSelectObject: (id) => {
        setSelectedId(id);
      },
      onObjectTransformed: (id, pos, rot, scale) => {
        setObjects((prev) => {
          pushUndo(prev);
          return prev.map((o) => (o.id === id ? { ...o, position: pos, rotation: rot, scale } : o));
        });
      },
      onPointerLockChange: (locked) => setIsPointerLocked(locked),
      onLookModeChange: (m) => setLookMode(m),
      onAltChange: (held) => setAltHeld(held),
    });

    engineRef.current = engine;
    engine.syncObjects(objects);
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.syncObjects(objects);
    setScreenLayout(engine.getObjectScreenLayout(objects));
  }, [objects]);

  useEffect(() => {
    engineRef.current?.setSelectedObject(selectedId);
  }, [selectedId]);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.updateCameraState(camera);
    setScreenLayout(engine.getObjectScreenLayout(objects));
  }, [camera, objects]);

  useEffect(() => {
    engineRef.current?.setInteractionMode(interactionMode);
  }, [interactionMode]);

  useEffect(() => {
    engineRef.current?.setLookMode(lookMode);
  }, [lookMode]);

  useEffect(() => {
    engineRef.current?.setGizmoMode(gizmoMode);
  }, [gizmoMode]);

  useEffect(() => {
    engineRef.current?.updateOverlays(overlays);
  }, [overlays]);

  useEffect(() => {
    engineRef.current?.applyLighting(lighting);
  }, [lighting]);

  useEffect(() => {
    engineRef.current?.setRenderMode(renderMode);
  }, [renderMode]);

  useEffect(() => {
    engineRef.current?.setSwapMouseButtons(swapMouse);
  }, [swapMouse]);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (activeSlot === null) {
      engine.setActiveBuildItem(null);
    } else {
      const slot = slots[activeSlot];
      engine.setActiveBuildItem(slot ? { item: slot.item, color: slot.color } : null);
    }
  }, [activeSlot, slots]);

  // Live Top-Left Camera PIP rendering loop in Edit Mode
  useEffect(() => {
    if (interactionMode !== 'edit') return;
    const renderOnce = () => {
      if (pipCanvasRef.current && engineRef.current) {
        engineRef.current.renderPipToCanvas(pipCanvasRef.current);
      }
    };
    renderOnce();
    const timer = window.setInterval(renderOnce, 80);
    return () => window.clearInterval(timer);
  }, [interactionMode, camera, objects, renderMode, overlays]);

  const applyLookModeChange = useCallback((next: LookMode) => {
    setLookMode(next);
    engineRef.current?.setLookMode(next);
    if (next === 'free') {
      engineRef.current?.requestFpsLock();
    }
  }, []);

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    const last = undoStack[undoStack.length - 1];
    setUndoStack((stk) => stk.slice(0, -1));
    setObjects(last);
    setSelectedId(null);
  }, [undoStack]);

  // Global keyboard shortcuts (1..9, 0, Tab, V mode toggle, Ctrl+Z)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'Tab' || e.code === 'KeyI') {
        e.preventDefault();
        setLibraryOpen((v) => {
          const next = !v;
          if (next) engineRef.current?.exitFpsLock();
          return next;
        });
        return;
      }

      if (e.code === 'KeyV') {
        const next: LookMode = lookModeRef.current === 'free' ? 'drag' : 'free';
        applyLookModeChange(next);
        return;
      }

      if (e.code === 'KeyC') {
        setInteractionMode((m) => (m === 'camera' ? 'edit' : 'camera'));
        return;
      }

      if (e.code === 'Digit0') {
        setActiveSlot(null);
        return;
      }

      if (e.code.startsWith('Digit')) {
        const num = Number(e.code.replace('Digit', ''));
        if (num >= 1 && num <= 9) {
          setActiveSlot(num - 1);
          return;
        }
      }

      if ((e.metaKey || e.ctrlKey) && e.code === 'KeyZ') {
        e.preventDefault();
        handleUndo();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo]);

  const handleSelectFromList = (id: string) => {
    setInteractionMode('edit');
    setLookMode('drag');
    setSelectedId(id);
    setActiveSlot(null); // Switch to Select/Edit tool so gizmo attaches immediately
  };

  const handleUpdateObject = (id: string, patch: Partial<SceneObjectData>) => {
    setObjects((prev) => prev.map((o) => (o.id === id ? { ...o, ...patch } : o)));
  };

  const handleToggleVisibility = (id: string) => {
    setObjects((prev) =>
      prev.map((o) => (o.id === id ? { ...o, visible: o.visible === false ? true : false } : o))
    );
  };

  const handleDeleteObject = (id: string) => {
    pushUndo(objects);
    setObjects((prev) => prev.filter((o) => o.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const handleDropToGround = (id: string) => {
    const obj = objects.find((o) => o.id === id);
    if (!obj) return;
    pushUndo(objects);
    handleUpdateObject(id, { position: [obj.position[0], 0, obj.position[2]] });
  };

  const handleDuplicateObject = (id: string) => {
    const obj = objects.find((o) => o.id === id);
    if (!obj) return;
    pushUndo(objects);
    const copyId = makeId(obj.category);
    const copy: SceneObjectData = {
      ...structuredClone(obj),
      id: copyId,
      label: `${obj.label} 복사`,
      position: [obj.position[0] + 1.0, obj.position[1], obj.position[2] + 0.5],
    };
    setObjects((prev) => [...prev, copy]);
    setSelectedId(copyId);
    setActiveSlot(null);
  };

  const handleAssignSlot = (idx: number, item: CatalogItem, color?: string) => {
    setSlots((prev) =>
      prev.map((s, i) => (i === idx ? { item, color: color ?? item.defaultColor } : s))
    );
  };

  const handleChangeSlotColor = (idx: number, color: string) => {
    setSlots((prev) => prev.map((s, i) => (i === idx ? { ...s, color } : s)));
  };

  const handleLoadTemplate = (tpl: SceneTemplate) => {
    pushUndo(objects);
    setObjects(structuredClone(tpl.objects));
    setCamera({ ...tpl.camera });
    setLighting({ ...LIGHTING_PRESETS[tpl.lighting].state });
    setSelectedId(null);
  };

  const handleDownloadPng = () => {
    if (!engineRef.current) return;
    const slate = `3D STORYBOARD | ${camera.focalLength}mm | f/${camera.fStop.toFixed(1)} | Focus ${camera.focusDistance.toFixed(1)}m | ${camera.aspect} | ${renderMode.toUpperCase()}`;
    const dataUrl = engineRef.current.exportCleanImage(1600, slate);
    triggerDownload(dataUrl, `storyboard_${camera.focalLength}mm_f${camera.fStop}_${renderMode}.png`);
  };

  const handleSaveCut = () => {
    if (!engineRef.current) return;
    const thumb = engineRef.current.exportCleanImage(420);
    const newCut: SavedCut = {
      id: makeId('cut'),
      label: `컷 ${savedCuts.length + 1}`,
      thumbnail: thumb,
      camera: structuredClone(camera),
      renderMode,
      objects: structuredClone(objects),
    };
    setSavedCuts((prev) => [...prev, newCut]);
  };

  const handleRestoreCut = (cut: SavedCut) => {
    pushUndo(objects);
    setObjects(structuredClone(cut.objects));
    setCamera(structuredClone(cut.camera));
    setRenderMode(cut.renderMode);
  };

  return (
    <div className="fps-shell">
      <main
        className="fps-viewport"
        ref={viewportRef}
        onPointerDown={() => {
          setLibraryOpen(false);
          setMenuCollapseTick((t) => t + 1);
          (document.activeElement as HTMLElement | null)?.blur?.();
        }}
      >
        <ViewportOverlay
          containerRef={viewportRef}
          camera={camera}
          overlays={overlays}
          interactionMode={interactionMode}
          lookMode={lookMode}
          isPointerLocked={isPointerLocked}
        />
      </main>

      <TopCenterBar
        interactionMode={interactionMode}
        onChangeMode={setInteractionMode}
        lookMode={lookMode}
        onChangeLookMode={applyLookModeChange}
        onSnapCameraHere={() => {
          if (!engineRef.current) return;
          setCamera(engineRef.current.snapShotCameraToEditView());
        }}
        overlays={overlays}
        onChangeOverlays={setOverlays}
        altHeld={altHeld}
        collapseTick={menuCollapseTick}
      />

      <LeftScenePanel
        interactionMode={interactionMode}
        pipCanvasRef={pipCanvasRef}
        camera={camera}
        onPipClickFocus={(u, v) => engineRef.current?.focusAtPipUv(u, v)}
        onDownloadPng={handleDownloadPng}
        objects={objects}
        selectedId={selectedId}
        onSelectObject={handleSelectFromList}
        onToggleVisibility={handleToggleVisibility}
        onDeleteObject={handleDeleteObject}
        canUndo={undoStack.length > 0}
        onUndo={handleUndo}
        collapseTick={menuCollapseTick}
      />

      <TopRightCameraCard
        camera={camera}
        onChangeCamera={setCamera}
        onAutoFocus={() => engineRef.current?.triggerCenterAutoFocus()}
        renderMode={renderMode}
        onChangeRenderMode={setRenderMode}
        overlays={overlays}
        onChangeOverlays={setOverlays}
        lighting={lighting}
        onChangeLighting={setLighting}
        onDownloadPng={handleDownloadPng}
        savedCuts={savedCuts}
        onSaveCut={handleSaveCut}
        onRestoreCut={handleRestoreCut}
        onDeleteCut={(id) => setSavedCuts((prev) => prev.filter((c) => c.id !== id))}
        altHeld={altHeld}
        collapseTick={menuCollapseTick}
        screenLayout={screenLayout}
      />

      {(interactionMode === 'edit' || lookMode === 'drag') && (() => {
        const selObj = objects.find((o) => o.id === selectedId);
        if (!selObj) return null;
        return (
          <SelectedObjectBar
            obj={selObj}
            gizmoMode={gizmoMode}
            altHeld={altHeld}
            onChangeGizmoMode={setGizmoMode}
            onUpdate={handleUpdateObject}
            onDropToGround={handleDropToGround}
            onDuplicate={handleDuplicateObject}
            onDelete={handleDeleteObject}
            onClose={() => setSelectedId(null)}
          />
        );
      })()}

      <FloatingHotbar
        slots={slots}
        activeSlot={activeSlot}
        onSelectSlot={setActiveSlot}
        onAssignSlot={handleAssignSlot}
        onChangeSlotColor={handleChangeSlotColor}
        onLoadTemplate={handleLoadTemplate}
        libraryOpen={libraryOpen}
        onToggleLibrary={() => {
          setLibraryOpen((v) => {
            if (!v) engineRef.current?.exitFpsLock();
            return !v;
          });
        }}
        swapMouse={swapMouse}
        onToggleSwapMouse={() => setSwapMouse((v) => !v)}
        onRotateGhost={() => engineRef.current?.rotateGhost(45)}
        isPointerLocked={isPointerLocked}
        collapseTick={menuCollapseTick}
      />
    </div>
  );
}

export default App;
