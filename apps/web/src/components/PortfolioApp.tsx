'use client';

import { useCallback, useEffect, useState } from 'react';
import { HeroBackdrop } from '@/components/canvas/HeroBackdrop';
import { BottomDock } from '@/components/chrome/BottomDock';
import { Overlays, type ContextMenuState, type SheetState, type ToastMessage } from '@/components/chrome/Overlays';
import { SideRail } from '@/components/chrome/SideRail';
import { SpotlightModal } from '@/components/chrome/SpotlightModal';
import { TopBar } from '@/components/chrome/TopBar';
import { CertsView } from '@/components/views/CertsView';
import { ContactView } from '@/components/views/ContactView';
import { DsaView } from '@/components/views/DsaView';
import { HomeView } from '@/components/views/HomeView';
import { NotesView } from '@/components/views/NotesView';
import { ProjectsView } from '@/components/views/ProjectsView';
import { SkillsView } from '@/components/views/SkillsView';
import { hexToRgb, PALETTES, playTick } from '@/lib/ui-helpers';
import type {
  AccentPaletteId,
  PortfolioOverviewPayload,
  QuickLookTarget,
  ThemeMode,
  ViewId,
} from '@/types/portfolio';

interface PortfolioAppProps {
  initialOverview: PortfolioOverviewPayload;
}

export function PortfolioApp({ initialOverview }: PortfolioAppProps) {
  const [overview, setOverview] = useState(initialOverview.data);
  const [activeView, setActiveView] = useState<ViewId>('home');
  const [activeCaseSlug, setActiveCaseSlug] = useState<string | null>(null);
  const [activeNoteSlug, setActiveNoteSlug] = useState<string | null>(null);
  const [activeSkillPillar, setActiveSkillPillar] = useState<string | null>(null);
  const [theme, setTheme] = useState<ThemeMode>('light');
  const [palette, setPalette] = useState<AccentPaletteId>('blue');
  const [soundOn, setSoundOn] = useState(true);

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

  const [aHex, bHex] = PALETTES[palette][theme];
  const accentColors: [[number, number, number], [number, number, number]] = [
    hexToRgb(aHex),
    hexToRgb(bHex),
  ];

  const onTick = useCallback(
    (freq = 560) => {
      playTick(freq, soundOn);
    },
    [soundOn],
  );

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

  // Sync CSS theme variables cleanly to :root
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.style.setProperty('--accent', aHex);
    root.style.setProperty('--accent-2', bHex);
  }, [theme, aHex, bHex]);

  // Trigger V7 entrance animations + silent Render pre-warm ping
  useEffect(() => {
    const raf1 = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        document.body.classList.add('loaded');
      });
    });
    fetch('/api/health?warm=1').catch(() => {});
    return () => cancelAnimationFrame(raf1);
  }, []);

  const navigateTo = useCallback(
    (view: ViewId, caseSlug?: string) => {
      onTick(560);
      setActiveView(view);
      setActiveCaseSlug(view === 'projects' && caseSlug ? caseSlug : null);
      setActiveNoteSlug(view === 'notes' && caseSlug ? caseSlug : null);
      setActiveSkillPillar(view === 'skills' && caseSlug ? caseSlug : null);
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    },
    [onTick],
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
      <HeroBackdrop activeView={activeView} theme={theme} accentRgb={accentColors[0]} />

      <TopBar
        activeView={activeView}
        theme={theme}
        email={overview.profile.email}
        githubUrl={overview.profile.github}
        mobileOpen={sheet.open && (sheet.mode === 'mobile' || sheet.mode === 'mobile-sub')}
        onNavigate={navigateTo}
        onToggleTheme={() => {
          onTick(480);
          setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
        }}
        onOpenSpot={openSpotSearch}
        onOpenAi={openSpotAi}
        onCopy={copyText}
        onToggleMobileMenu={() => {
          onTick(600);
          setSheet((s) =>
            s.open ? { ...s, open: false } : { open: true, title: 'Navigation', mode: 'mobile' },
          );
        }}
        onJumpWalkthrough={() => {
          navigateTo('home');
          window.setTimeout(() => {
            document.getElementById('walkthroughSec')?.scrollIntoView({ behavior: 'smooth' });
          }, 90);
        }}
      />

      <SideRail activeView={activeView} onTick={onTick} />

      <main className="app-main">
        {activeView === 'home' && (
          <HomeView
            theme={theme}
            palette={palette}
            accentColors={accentColors}
            projects={overview.projects}
            certsCount={overview.certifications.length}
            dsaSolvedCount={overview.dsa.snapshot.solved}
            dsaStreak={overview.dsa.snapshot.currentStreak}
            milestones={overview.milestones}
            beamStages={overview.meta.beam_stages}
            email={overview.profile.email}
            githubUrl={overview.profile.github}
            onSelectPalette={(pal) => {
              onTick(600);
              setPalette(pal);
            }}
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

      <BottomDock
        activeView={activeView}
        soundOn={soundOn}
        onNavigate={navigateTo}
        onOpenAi={() => openSpotAi()}
        onToggleSound={() => {
          const next = !soundOn;
          setSoundOn(next);
          if (next) playTick(680, true);
          addToast(next ? 'Click audio on' : 'Click audio muted');
        }}
      />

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
