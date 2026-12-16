import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DEFAULT_EVENT, FALLBACK_HALLS } from './data/fallbackHalls';
import { fetchEventConfig, fetchHalls } from './services/api';
import { useSpeechGuide } from './hooks/useSpeechGuide';
import { ExhibitionCanvas } from './components/ExhibitionCanvas';
import { LoadingOverlay } from './components/LoadingOverlay';
import { TopBar } from './components/TopBar';
import { BrandStrip } from './components/BrandStrip';
import { TourControls } from './components/TourControls';
import { StallDetailsCard } from './components/StallDetailsCard';
import { HelpModal } from './components/HelpModal';
import { AuthModal } from './components/AuthModal';
import { RoleDashboardModal } from './components/RoleDashboardModal';
import { EventLobby } from './components/EventLobby';
import { HallMap } from './components/HallMap';
import { brandStyleVars } from './theme/brand';

const AUTO_TOUR_DWELL_MS = 6000;

// The shared link opens straight into the event hall: no sign-up popup and no lobby
// first. Visitors can still open the Lobby and Sign In from the top bar.
// Set to false to show the sign-up popup and the lobby first again.
const OPEN_STRAIGHT_INTO_HALL = true;

function ExhibitionApp() {
  const { user } = useAuth();
  const shellRef = useRef(null);
  const canvasRef = useRef(null);

  const [eventConfig, setEventConfig] = useState(DEFAULT_EVENT);
  const [halls, setHalls] = useState(FALLBACK_HALLS);
  const [activeHallId, setActiveHallId] = useState(FALLBACK_HALLS[0].id);
  const [showLobby, setShowLobby] = useState(!OPEN_STRAIGHT_INTO_HALL);

  const activeHall = useMemo(
    () => halls.find((h) => h.id === activeHallId) || halls[0],
    [halls, activeHallId]
  );
  const stalls = activeHall?.stalls || [];

  const [loadingProgress, setLoadingProgress] = useState(15);
  const [loadingStatus, setLoadingStatus] = useState('Entering the exhibition dome...');
  const [showLoader, setShowLoader] = useState(true);

  const [locationLabel, setLocationLabel] = useState('Welcome');
  const [currentStallIndex, setCurrentStallIndex] = useState(-1);
  const [visitingStall, setVisitingStall] = useState(null);
  const [isCardOpen, setIsCardOpen] = useState(false);
  const [autoTourActive, setAutoTourActive] = useState(false);

  const [showHelp, setShowHelp] = useState(false);
  const [showAuth, setShowAuth] = useState(() => !user && !OPEN_STRAIGHT_INTO_HALL);
  const [showRolePanel, setShowRolePanel] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [mapHallId, setMapHallId] = useState(null);
  // Drag to look around the hall: on by default (desktop and mobile); can be switched off in Help Desk
  const [freeLook, setFreeLook] = useState(() => {
    try {
      return localStorage.getItem('vem_free_look') !== 'off';
    } catch {
      return true;
    }
  });

  const toggleFreeLook = useCallback(() => {
    setFreeLook((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('vem_free_look', next ? 'on' : 'off');
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  const { supported: speechSupported, isSpeaking, toggleSpeakStall, stopSpeaking } = useSpeechGuide();

  useEffect(() => {
    fetchEventConfig().then(setEventConfig);
    fetchHalls().then((loaded) => {
      if (Array.isArray(loaded) && loaded.length > 0) {
        setHalls(loaded);
        setActiveHallId((prev) => (loaded.some((h) => h.id === prev) ? prev : loaded[0].id));
      }
    });
  }, []);

  // Works the same on desktop web and on any phone: measure the real top bar and
  // bottom controls (they change size with screen width / rotation) and share them as
  // CSS variables, so the stall card always fits the space in between.
  useEffect(() => {
    const shell = shellRef.current;
    if (!shell || showLobby) return undefined;
    const topBar = shell.querySelector('#top-bar');
    const controls = shell.querySelector('#controls-bar');

    function measure() {
      if (topBar) shell.style.setProperty('--topbar-h', `${Math.ceil(topBar.getBoundingClientRect().height)}px`);
      if (controls) shell.style.setProperty('--controls-h', `${Math.ceil(controls.getBoundingClientRect().height)}px`);
    }

    measure();
    window.addEventListener('resize', measure);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (topBar) ro?.observe(topBar);
    if (controls) ro?.observe(controls);
    return () => {
      window.removeEventListener('resize', measure);
      ro?.disconnect();
    };
  }, [showLobby]);

  const handleLoadProgress = useCallback((percent, message) => {
    setLoadingProgress(percent);
    setLoadingStatus(message);
    if (percent >= 100) {
      setTimeout(() => setShowLoader(false), 220);
    }
  }, []);

  const walkToStall = useCallback(
    (index, keepAutoTour = false) => {
      if (stalls.length === 0) return;
      const safeIndex = ((index % stalls.length) + stalls.length) % stalls.length;
      if (!keepAutoTour) setAutoTourActive(false);
      stopSpeaking();
      setShowHelp(false);
      setIsCardOpen(false);
      setCurrentStallIndex(safeIndex);
      setVisitingStall(stalls[safeIndex]);
      canvasRef.current?.walkToStall(safeIndex);
    },
    [stalls, stopSpeaking]
  );

  const walkToCenter = useCallback(() => {
    setAutoTourActive(false);
    stopSpeaking();
    setShowHelp(false);
    setIsCardOpen(false);
    setCurrentStallIndex(-1);
    setVisitingStall(null);
    canvasRef.current?.walkToHallCenter();
  }, [stopSpeaking]);

  // Every visitor (guests included) can go to any hall of the event at any time.
  // stallIdx = null walks to the hall entrance; a number walks straight to that stall.
  const enterHallAtStall = useCallback(
    (hallId, stallIdx = null, keepAutoTour = false) => {
      const target = halls.find((h) => h.id === hallId);
      if (!target) return;
      if (!keepAutoTour) setAutoTourActive(false);
      stopSpeaking();
      setShowHelp(false);
      setIsCardOpen(false);
      setShowLobby(false);
      setActiveHallId(target.id);

      const hasStall = stallIdx != null && target.stalls[stallIdx];
      setCurrentStallIndex(hasStall ? stallIdx : -1);
      setVisitingStall(hasStall ? target.stalls[stallIdx] : null);
      // Wait one render so the 3D scene has the new hall's stalls before walking
      setTimeout(() => {
        if (hasStall) canvasRef.current?.walkToStall(stallIdx);
        else canvasRef.current?.walkToHallCenter();
      }, 80);
    },
    [halls, stopSpeaking]
  );

  const handleSelectHall = useCallback((nextHallId) => enterHallAtStall(nextHallId, null), [enterHallAtStall]);

  const handleStartAutoTourFromLobby = useCallback(
    (hallId) => {
      const targetHall = halls.find((h) => h.id === hallId && h.stalls.length > 0) || halls.find((h) => h.stalls.length > 0);
      if (!targetHall) return;
      setAutoTourActive(true);
      enterHallAtStall(targetHall.id, 0, true);
    },
    [halls, enterHallAtStall]
  );

  const handlePreviewStallIn3D = useCallback(
    (stall) => {
      if (!stall) return;
      const targetHall = halls.find((h) => h.stalls.some((s) => s.id === stall.id));
      if (!targetHall) return;
      enterHallAtStall(targetHall.id, targetHall.stalls.findIndex((s) => s.id === stall.id));
    },
    [halls, enterHallAtStall]
  );

  // Next / Back (and the Guided Tour) move through every hall: at the end of one hall
  // they carry on into the next hall that has stalls, then loop back to the first.
  const stepStall = useCallback(
    (direction, keepAutoTour = false) => {
      const hallIdx = halls.findIndex((h) => h.id === activeHall?.id);
      const findHall = (dir) => {
        for (let i = 1; i <= halls.length; i += 1) {
          const h = halls[(((hallIdx + dir * i) % halls.length) + halls.length) % halls.length];
          if (h.stalls.length > 0) return h;
        }
        return null;
      };

      if (direction > 0) {
        const atEnd = stalls.length === 0 || currentStallIndex >= stalls.length - 1;
        if (atEnd && halls.length > 1) {
          const nextHall = findHall(1);
          if (nextHall && nextHall.id !== activeHall?.id) {
            enterHallAtStall(nextHall.id, 0, keepAutoTour);
            return;
          }
        }
        if (stalls.length === 0) return;
        walkToStall(currentStallIndex < 0 ? 0 : (currentStallIndex + 1) % stalls.length, keepAutoTour);
      } else {
        const atStart = stalls.length === 0 || currentStallIndex <= 0;
        if (atStart && halls.length > 1) {
          const prevHall = findHall(-1);
          if (prevHall && prevHall.id !== activeHall?.id) {
            enterHallAtStall(prevHall.id, prevHall.stalls.length - 1, keepAutoTour);
            return;
          }
        }
        if (stalls.length === 0) return;
        walkToStall(currentStallIndex <= 0 ? stalls.length - 1 : currentStallIndex - 1, keepAutoTour);
      }
    },
    [halls, activeHall?.id, stalls.length, currentStallIndex, enterHallAtStall, walkToStall]
  );

  const handlePrev = useCallback(() => stepStall(-1), [stepStall]);
  const handleNext = useCallback(() => stepStall(1), [stepStall]);

  const handleToggleAutoTour = useCallback(() => {
    if (stalls.length === 0) return;
    setAutoTourActive((prev) => {
      const next = !prev;
      if (next && currentStallIndex < 0) {
        walkToStall(0, true);
      }
      return next;
    });
  }, [currentStallIndex, stalls.length, walkToStall]);

  useEffect(() => {
    if (!autoTourActive || !isCardOpen || isSpeaking || stalls.length === 0 || showLobby) return undefined;
    const timer = setTimeout(() => stepStall(1, true), AUTO_TOUR_DWELL_MS);
    return () => clearTimeout(timer);
  }, [autoTourActive, isCardOpen, isSpeaking, stalls.length, showLobby, stepStall]);

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === 'Escape') {
        if (showHelp) setShowHelp(false);
        else if (showMap) setShowMap(false);
        else if (showAuth && (user || OPEN_STRAIGHT_INTO_HALL)) setShowAuth(false);
        else if (showRolePanel) setShowRolePanel(false);
        else if (isCardOpen) {
          stopSpeaking();
          setIsCardOpen(false);
        }
      } else if (e.key === 'ArrowRight' && !showAuth && !showRolePanel && !showLobby && !showMap) {
        handleNext();
      } else if (e.key === 'ArrowLeft' && !showAuth && !showRolePanel && !showLobby && !showMap) {
        handlePrev();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showHelp, showMap, showAuth, showRolePanel, showLobby, isCardOpen, user, handleNext, handlePrev, stopSpeaking]);

  const handleArriveAtStall = useCallback(
    (stall) => {
      const latest = stalls.find((s) => s.id === stall.id) || stall;
      setVisitingStall(latest);
      setLocationLabel(latest.name);
      setIsCardOpen(true);
    },
    [stalls]
  );

  const handleArriveCenter = useCallback(() => {
    setVisitingStall(null);
    setIsCardOpen(false);
    setLocationLabel('Tap any stall to visit it');
  }, []);

  const openMap = useCallback((hallId) => {
    setMapHallId(hallId || null);
    setShowMap(true);
  }, []);

  const allStalls = useMemo(() => halls.flatMap((h) => h.stalls), [halls]);
  const brandVars = useMemo(() => brandStyleVars(eventConfig), [eventConfig]);

  return (
    <div id="app-shell" ref={shellRef} style={brandVars} className="relative w-full h-full overflow-hidden bg-slate-900">
      <LoadingOverlay progress={loadingProgress} status={loadingStatus} visible={showLoader} eventConfig={eventConfig} />

      <ExhibitionCanvas
        ref={canvasRef}
        activeHall={activeHall}
        stalls={stalls}
        eventConfig={eventConfig}
        shellRef={shellRef}
        onLoadProgress={handleLoadProgress}
        onLocationChange={setLocationLabel}
        onArriveAtStall={handleArriveAtStall}
        onArriveCenter={handleArriveCenter}
        freeLook={freeLook}
        onTapStall={(idx) => walkToStall(idx, false)}
      />

      {showLobby && (user || OPEN_STRAIGHT_INTO_HALL) && (
        <EventLobby
          eventConfig={eventConfig}
          halls={halls}
          user={user}
          onEnterHall={handleSelectHall}
          onStartAutoTour={handleStartAutoTourFromLobby}
          onVisitStall={handlePreviewStallIn3D}
          onOpenMap={openMap}
          onOpenHelp={() => setShowHelp(true)}
          onOpenRolePanel={() => setShowRolePanel(true)}
          onOpenAuth={() => setShowAuth(true)}
        />
      )}

      {!showLobby && (
        <>
          <TopBar
            eventConfig={eventConfig}
            hallName={activeHall?.name}
            locationLabel={locationLabel}
            user={user}
            onOpenLobby={() => {
              setAutoTourActive(false);
              stopSpeaking();
              setShowLobby(true);
            }}
            onOpenMap={() => openMap(activeHall?.id)}
            onOpenRolePanel={() => setShowRolePanel(true)}
            onOpenHelp={() => setShowHelp(true)}
          />

          <StallDetailsCard
            stall={visitingStall}
            visitorName={user?.name || 'Guest Visitor'}
            isOpen={isCardOpen}
            speechSupported={speechSupported}
            isSpeaking={isSpeaking}
            onToggleListen={toggleSpeakStall}
            onClose={() => {
              stopSpeaking();
              setIsCardOpen(false);
            }}
            onReopen={() => setIsCardOpen(true)}
          />

          <nav
            id="controls-bar"
            className="fixed-in-shell fixed bottom-0 inset-x-0 z-20 bg-white/95 backdrop-blur-md border-t border-slate-200 px-3 pt-2.5 pb-[calc(10px+env(safe-area-inset-bottom,0px))] sm:px-5 sm:pt-3.5 sm:pb-[calc(14px+env(safe-area-inset-bottom,0px))] shadow-2xl"
            aria-label="Exhibition Tour Controls"
          >
            <div id="controls-inner" className="max-w-5xl mx-auto flex flex-col gap-2.5">
              <div className="flex items-center gap-2 min-w-0">
                {halls.length > 1 && (
                  <label id="hall-switcher" className="relative shrink-0 max-w-[48%] sm:max-w-[260px]">
                    <span className="sr-only">Go to another hall</span>
                    <select
                      value={activeHall?.id || ''}
                      onChange={(e) => handleSelectHall(e.target.value)}
                      className="brand-tint-bg w-full appearance-none rounded-xl font-semibold text-base sm:text-lg pl-3 pr-9 py-2 truncate cursor-pointer border-0"
                    >
                      {halls.map((h) => (
                        <option key={h.id} value={h.id}>
                          {h.name}
                        </option>
                      ))}
                    </select>
                    <svg
                      className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.6"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </label>
                )}
                <div className="flex-1 min-w-0">
                  <BrandStrip
                    stalls={stalls}
                    currentStallIndex={currentStallIndex}
                    onSelectCenter={walkToCenter}
                    onSelectStall={(idx) => walkToStall(idx, false)}
                  />
                </div>
              </div>
              <TourControls
                autoTourActive={autoTourActive}
                onPrev={handlePrev}
                onToggleAutoTour={handleToggleAutoTour}
                onNext={handleNext}
              />
            </div>
          </nav>
        </>
      )}

      <HallMap
        isOpen={showMap}
        halls={halls}
        hallId={mapHallId || activeHall?.id}
        currentStallId={showLobby ? null : visitingStall?.id}
        onSelectHall={setMapHallId}
        onSelectStall={(stall) => {
          setShowMap(false);
          stopSpeaking();
          handlePreviewStallIn3D(stall);
        }}
        onClose={() => setShowMap(false)}
      />

      <HelpModal
        isOpen={showHelp}
        onClose={() => setShowHelp(false)}
        freeLook={freeLook}
        onToggleFreeLook={toggleFreeLook}
      />

      <AuthModal
        isOpen={showAuth}
        stalls={allStalls}
        eventConfig={eventConfig}
        canClose={Boolean(user) || OPEN_STRAIGHT_INTO_HALL}
        onClose={() => setShowAuth(false)}
      />

      <RoleDashboardModal
        isOpen={showRolePanel}
        user={user}
        eventConfig={eventConfig}
        halls={halls}
        activeHallId={activeHall?.id}
        onEventChange={setEventConfig}
        onSelectHall={handleSelectHall}
        onHallsChange={setHalls}
        onPreviewStallIn3D={handlePreviewStallIn3D}
        onClose={() => setShowRolePanel(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ExhibitionApp />
    </AuthProvider>
  );
}
