'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';
import { HeroBackdrop } from '@/components/canvas/HeroBackdrop';
import { Overlays, type ContextMenuState, type SheetState, type ToastMessage } from '@/components/chrome/Overlays';
import { SideRail } from '@/components/chrome/SideRail';
import { SpotlightModal } from '@/components/chrome/SpotlightModal';
import { TopBar } from '@/components/chrome/TopBar';
import { ViewTransitionOverlay, type ViewTransitionState } from '@/components/chrome/ViewTransitionOverlay';
import { CertsView } from '@/components/views/CertsView';
import { ContactView } from '@/components/views/ContactView';
import { DsaView } from '@/components/views/DsaView';
import { HomeView } from '@/components/views/HomeView';
import { NotesView } from '@/components/views/NotesView';
import { ProjectsView } from '@/components/views/ProjectsView';
import { SkillsView } from '@/components/views/SkillsView';
import {
  getZoneSpec,
  getZoneTheme,
  hexToRgbTuple,
  HOME_ZONE_ORDER,
  resolveJourneyZone,
  type HomeSectionId,
} from '@/lib/journey-tints';
import { playTick } from '@/lib/ui-helpers';
import type {
  PortfolioOverviewPayload,
  QuickLookTarget,
  ThemeMode,
  ViewId,
} from '@/types/portfolio';

const RoamingNavCompanions = dynamic(
  () => import('@/components/chrome/RoamingNavCompanions').then((m) => m.RoamingNavCompanions),
  { ssr: false },
);

interface PortfolioAppProps {
  initialOverview: PortfolioOverviewPayload;
}

export function PortfolioApp({ initialOverview }: PortfolioAppProps) {
  const [overview, setOverview] = useState(initialOverview.data);
  const [activeView, setActiveView] = useState<ViewId>('home');
  const [homeSectionId, setHomeSectionId] = useState<HomeSectionId>('heroSec');
  const [activeCaseSlug, setActiveCaseSlug] = useState<string | null>(null);
  const [activeNoteSlug, setActiveNoteSlug] = useState<string | null>(null);
  const [activeSkillPillar, setActiveSkillPillar] = useState<string | null>(null);
  const [theme, setTheme] = useState<ThemeMode>('light');
  const [companionsEnabled, setCompanionsEnabled] = useState(true);
  const [skillTreeOpen, setSkillTreeOpen] = useState(false);
  const [warpNonce, setWarpNonce] = useState(0);
  const [transition, setTransition] = useState<ViewTransitionState | null>(null);

  const transitionTimersRef = useRef<number[]>([]);
  const transitionSeqRef = useRef(0);
  const pendingScrollIdRef = useRef<string | null>(null);

  const [spotOpen, setSpotOpen] = useState(false);
  const [spotMode, setSpotMode] = useState<'search' | 'ai'>('search');
  const [spotPreset, setSpotPreset] = useState('');

  const [quickLook, setQuickLook] = useState<QuickLookTarget | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [sheet, setSheet] = useState<SheetState>({
    open: false,
    title: '',
    mode: 'mobile',
  });
  const [ctxMenu, setCtxMenu] = useState<ContextMenuState>({
    open: false,
    x: 0,
    y: 0,
    label: '',
    onOpen: () => {},
  });

  const activeZone = resolveJourneyZone(activeView, homeSectionId);
  const zoneTheme = getZoneTheme(activeZone, theme);
  const accentColors: [[number, number, number], [number, number, number]] = [
    hexToRgbTuple(zoneTheme.accent),
    hexToRgbTuple(zoneTheme.accent2),
  ];

  const onTick = useCallback((freq = 560) => {
    playTick(freq, true);
  }, []);

  const addToast = useCallback((text: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2800);
  }, []);

  const copyText = useCallback(
    (text: string, msg: string) => {
      navigator.clipboard?.writeText(text).catch(() => {});
      onTick(640);
      addToast(msg);
    },
    [onTick, addToast],
  );

  // Sync active theme and scroll/route zone onto <html> so CSS neutral ramp & accent tokens glide cleanly
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.dataset.zone = activeZone;
  }, [theme, activeZone]);

  // Unified Home scroll spy powering both SideRail and dynamic scroll-tint transitions
  useEffect(() => {
    if (activeView !== 'home') return;
    let rafPending = false;
    let rafId = 0;

    function computeActiveSection() {
      rafPending = false;
      let current: HomeSectionId = 'heroSec';
      if (window.scrollY >= 140) {
        const cut = window.innerHeight * 0.38;
        for (const id of HOME_ZONE_ORDER) {
          const el = document.getElementById(id);
          if (el && el.getBoundingClientRect().top <= cut) {
            current = id;
          }
        }
      }
      setHomeSectionId((prev) => (prev === current ? prev : current));
    }

    function requestUpdate() {
      if (rafPending) return;
      rafPending = true;
      rafId = requestAnimationFrame(computeActiveSection);
    }

    computeActiveSection();
    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', requestUpdate);
      window.removeEventListener('resize', requestUpdate);
    };
  }, [activeView]);

  // Execute deferred section scroll (e.g. "Live System Walkthrough") cleanly after view mounts
  useEffect(() => {
    const targetId = pendingScrollIdRef.current;
    if (!targetId) return;
    const rafId = requestAnimationFrame(() => {
      const el = document.getElementById(targetId);
      if (el) {
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
        pendingScrollIdRef.current = null;
      }
    });
    return () => cancelAnimationFrame(rafId);
  }, [activeView]);

  // Trigger entrance animations, silent Render pre-warm ping, and clear transition timers on unmount
  useEffect(() => {
    const raf1 = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        document.body.classList.add('loaded');
      });
    });
    fetch('/api/health?warm=1').catch(() => {});
    return () => {
      cancelAnimationFrame(raf1);
      for (const timerId of transitionTimersRef.current) {
        window.clearTimeout(timerId);
      }
      transitionTimersRef.current = [];
    };
  }, []);

  const clearTransitionTimers = useCallback(() => {
    for (const timerId of transitionTimersRef.current) {
      window.clearTimeout(timerId);
    }
    transitionTimersRef.current = [];
  }, []);

  const navigateTo = useCallback(
    (view: ViewId, caseSlug?: string) => {
      onTick(560);
      if (view !== 'home') {
        pendingScrollIdRef.current = null;
      }
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const applyTargetSlugs = () => {
        setActiveCaseSlug(view === 'projects' && caseSlug ? caseSlug : null);
        setActiveNoteSlug(view === 'notes' && caseSlug ? caseSlug : null);
        setActiveSkillPillar(view === 'skills' && caseSlug ? caseSlug : null);
      };

      if (view === activeView) {
        applyTargetSlugs();
        if (!pendingScrollIdRef.current) {
          window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
        }
        return;
      }

      clearTransitionTimers();
      setWarpNonce((n) => n + 1);

      if (reduced) {
        applyTargetSlugs();
        setHomeSectionId('heroSec');
        setActiveView(view);
        setTransition(null);
        window.scrollTo({ top: 0, behavior: 'auto' });
        return;
      }

      const seq = transitionSeqRef.current + 1;
      transitionSeqRef.current = seq;
      const variant = seq % 2 === 1 ? 'curved' : 'curtain';
      const targetSpec = getZoneSpec(resolveJourneyZone(view));
      const IN_MS = 270;
      const OUT_MS = 310;

      setTransition({
        key: seq,
        variant,
        phase: 'in',
        kicker: `${targetSpec.index} · ${targetSpec.label}`,
        title: targetSpec.label,
        blurb: targetSpec.blurb,
      });

      const tSwap = window.setTimeout(() => {
        applyTargetSlugs();
        setHomeSectionId('heroSec');
        setActiveView(view);
        window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
        setTransition((prev) => (prev && prev.key === seq ? { ...prev, phase: 'out' } : prev));
      }, IN_MS);

      const tDone = window.setTimeout(() => {
        setTransition((prev) => (prev && prev.key === seq ? null : prev));
      }, IN_MS + OUT_MS);

      transitionTimersRef.current = [tSwap, tDone];
    },
    [activeView, clearTransitionTimers, onTick],
  );

  const openSpotSearch = useCallback(() => {
    onTick(600);
    setSpotMode('search');
    setSpotPreset('');
    setSpotOpen(true);
  }, [onTick]);

  const openSpotAi = useCallback(
    (preset = '') => {
      onTick(600);
      setSpotMode('ai');
      setSpotPreset(preset);
      setSpotOpen(true);
    },
    [onTick],
  );

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        Boolean(target?.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSpotOpen((prev) => {
          if (prev) return false;
          setSpotMode('search');
          setSpotPreset('');
          return true;
        });
      } else if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !isEditable) {
        e.preventDefault();
        onTick(600);
        setSpotMode('ai');
        setSpotPreset('');
        setSpotOpen(true);
      } else if (e.key === 'Escape') {
        setSpotOpen(false);
        setQuickLook(null);
        setSheet((s) => ({ ...s, open: false }));
        setCtxMenu((c) => ({ ...c, open: false }));
      }
    }
    function onContextMenu(e: MouseEvent) {
      const target = (e.target as HTMLElement | null)?.closest('[data-ctx]') as HTMLElement | null;
      if (!target) return;
      e.preventDefault();
      onTick(600);
      const label = target.dataset.name || target.dataset.view || 'Dibyansu';
      setCtxMenu({
        open: true,
        x: Math.min(e.clientX, window.innerWidth - 205),
        y: Math.min(e.clientY, window.innerHeight - 130),
        label,
        onOpen: () => {
          if (target.dataset.ctx === 'project' && target.dataset.slug) {
            navigateTo('projects', target.dataset.slug);
          } else {
            target.click();
          }
        },
      });
    }
    function onDocClick() {
      setCtxMenu((c) => (c.open ? { ...c, open: false } : c));
    }
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('contextmenu', onContextMenu);
    document.addEventListener('click', onDocClick);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('contextmenu', onContextMenu);
      document.removeEventListener('click', onDocClick);
    };
  }, [navigateTo, onTick]);

  return (
    <>
      <HeroBackdrop
        activeView={activeView}
        activeZone={activeZone}
        warpNonce={warpNonce}
        theme={theme}
        accentRgb={accentColors[0]}
      />
      <ViewTransitionOverlay transition={transition} />

      <TopBar
        activeView={activeView}
        theme={theme}
        companionsEnabled={companionsEnabled}
        email={overview.profile.email}
        githubUrl={overview.profile.github}
        mobileOpen={sheet.open && (sheet.mode === 'mobile' || sheet.mode === 'mobile-sub')}
        onNavigate={navigateTo}
        onToggleTheme={() => {
          onTick(480);
          setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
        }}
        onToggleCompanions={() => {
          onTick(620);
          setCompanionsEnabled((prev) => {
            const next = !prev;
            addToast(next ? '✓ 3D studio companions active' : '✓ 3D studio companions hidden');
            return next;
          });
        }}
        onOpenSpot={openSpotSearch}
        onCopy={copyText}
        onToggleMobileMenu={() => {
          onTick(600);
          setSheet((s) =>
            s.open ? { ...s, open: false } : { open: true, title: 'Navigation', mode: 'mobile' },
          );
        }}
        onJumpWalkthrough={() => {
          pendingScrollIdRef.current = 'walkthroughSec';
          if (activeView === 'home') {
            const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            document
              .getElementById('walkthroughSec')
              ?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
            pendingScrollIdRef.current = null;
          } else {
            navigateTo('home');
          }
        }}
      />

      <SideRail activeView={activeView} activeSection={homeSectionId} onTick={onTick} />
      <RoamingNavCompanions
        activeView={activeView}
        enabled={companionsEnabled}
        suppressed={spotOpen || Boolean(quickLook) || sheet.open || (activeView === 'skills' && skillTreeOpen)}
      />

      <main className="app-main">
        {activeView === 'home' && (
          <HomeView
            theme={theme}
            accentColors={accentColors}
            projects={overview.projects}
            certsCount={overview.certifications.length}
            dsaSolvedCount={overview.dsa.snapshot.solved}
            milestones={overview.milestones}
            beamStages={overview.meta.beam_stages}
            email={overview.profile.email}
            githubUrl={overview.profile.github}
            onNavigate={navigateTo}
            onOpenAi={openSpotAi}
            onCopy={copyText}
            onQuickLook={(target) => {
              onTick(620);
              setQuickLook(target);
            }}
            onTick={onTick}
          />
        )}

        {activeView === 'projects' && (
          <ProjectsView
            projects={overview.projects}
            beamStages={overview.meta.beam_stages}
            activeCaseSlug={activeCaseSlug}
            onOpenCase={setActiveCaseSlug}
            onViewIncremented={(slug, views) => {
              setOverview((prev) => ({
                ...prev,
                projects: prev.projects.map((p) => (p.slug === slug ? { ...p, views } : p)),
              }));
            }}
            onQuickLook={setQuickLook}
            onOpenAi={openSpotAi}
            onTick={onTick}
          />
        )}

        {activeView === 'certifications' && (
          <CertsView
            certifications={overview.certifications}
            onQuickLook={(target) => {
              onTick(620);
              setQuickLook(target);
            }}
            onTick={onTick}
          />
        )}

        {activeView === 'skills' && (
          <SkillsView
            key={activeSkillPillar ?? 'default'}
            skills={overview.skills}
            certifications={overview.certifications}
            dsaSnapshot={overview.dsa.snapshot}
            constInfo={overview.meta.const_info}
            initialPillarId={activeSkillPillar}
            companionsEnabled={companionsEnabled}
            onStageOpenChange={setSkillTreeOpen}
            onNavigate={navigateTo}
            onQuickLook={(target) => {
              onTick(620);
              setQuickLook(target);
            }}
            onTick={onTick}
          />
        )}

        {activeView === 'dsa' && (
          <DsaView
            snapshot={overview.dsa.snapshot}
            commits={overview.dsa.commits}
            bigODetails={overview.meta.bigo_details}
            onRefreshDsa={(nextDsa) => {
              setOverview((prev) => ({ ...prev, dsa: nextDsa }));
            }}
            onOpenDsaDay={(date, items) => {
              setSheet({
                open: true,
                title: `Solved on ${date}`,
                subtitle: `${items.length} commit(s) in ${overview.dsa.snapshot.sourceRepo}`,
                mode: 'dsa',
                dsaItems: items,
              });
            }}
            onToast={addToast}
            onTick={onTick}
          />
        )}

        {activeView === 'notes' && (
          <NotesView
            key={activeNoteSlug ?? 'default'}
            notes={overview.notes}
            initialNoteSlug={activeNoteSlug}
            onTick={onTick}
          />
        )}

        {activeView === 'contact' && (
          <ContactView
            email={overview.profile.email}
            githubUrl={overview.profile.github}
            mailPresets={overview.meta.mail_presets}
            faqs={overview.meta.faqs}
            onOpenAi={openSpotAi}
            onCopy={copyText}
            onToast={addToast}
            onTick={onTick}
          />
        )}
      </main>

      <SpotlightModal
        open={spotOpen}
        initialMode={spotMode}
        presetPrompt={spotPreset}
        onClose={() => setSpotOpen(false)}
        onNavigate={navigateTo}
        onToggleTheme={() => {
          onTick(480);
          setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
        }}
        onTick={onTick}
      />

      <Overlays
        sheet={sheet}
        onCloseSheet={() => setSheet((s) => ({ ...s, open: false }))}
        onSetSheetMode={(mode) => setSheet((s) => ({ ...s, mode }))}
        ctxMenu={ctxMenu}
        onCloseCtx={() => setCtxMenu((c) => ({ ...c, open: false }))}
        quickLook={quickLook}
        onCloseQuickLook={() => setQuickLook(null)}
        toasts={toasts}
        onNavigate={navigateTo}
        onOpenAi={openSpotAi}
        onCopy={copyText}
        email={overview.profile.email}
        githubUrl={overview.profile.github}
      />
    </>
  );
}
