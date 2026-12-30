import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildWalkthroughSystems } from '@/data/system-walkthrough';
import { SEED_PROJECTS } from '@/db/seed-data';
import type { ProjectItem } from '@/types/portfolio';

describe('Live System Walkthrough dataset & assets', () => {
  it('loads CareerCompass AI, Portfolio RAG, and Authentix with official brand icons and screenshot paths', () => {
    const systems = buildWalkthroughSystems(SEED_PROJECTS as ProjectItem[]);

    expect(systems).toHaveLength(3);
    expect(systems[0].indexLabel).toBe('01');
    expect(systems[0].id).toBe('career-compass-ai');
    expect(systems[0].previewImage).toBe('/images/projects/careercompass-preview.png');
    expect(
      fs.existsSync(
        path.join(process.cwd(), 'public/images/projects/careercompass-preview.png'),
      ),
    ).toBe(true);

    expect(systems[1].indexLabel).toBe('02');
    expect(systems[1].id).toBe('authentix');
    expect(systems[1].previewImage).toBe('/images/projects/authentix-preview.png');
    expect(
      fs.existsSync(
        path.join(process.cwd(), 'public/images/projects/authentix-preview.png'),
      ),
    ).toBe(true);

    expect(systems[2].indexLabel).toBe('03');
    expect(systems[2].id).toBe('portfolio-rag-copilot');
    expect(systems[2].previewImage).toBe('/images/projects/portfolio-rag-preview.png');

    for (const sys of systems) {
      expect(sys.steps).toHaveLength(4);
      expect(sys.steps.map((s) => s.id)).toEqual([
        'client',
        'api',
        'inference',
        'data',
      ]);
      for (const step of sys.steps) {
        expect(step.icons).toHaveLength(2);
        for (const icon of step.icons) {
          expect(icon.src.startsWith('https://')).toBe(true);
        }
        expect(step.latency).toMatch(/^\d+ms$/);
        expect(step.detail.length).toBeGreaterThan(20);
      }
    }
  });

  it('appends additional AI projects automatically', () => {
    const extraProject: ProjectItem = {
      slug: 'agent-eval-harness',
      name: 'Agent Eval Harness',
      cat: 'ai',
      status: 'Beta',
      tag: 'Next.js + FastAPI + LLM Eval',
      summary: 'Automated regression scoring for multi-step AI workflows.',
      stack: ['Next.js 16', 'FastAPI', 'Groq LLM', 'Neon Postgres'],
      logs: [
        '+ Groq deterministic evaluator',
        '+ Pydantic V2 eval contract',
        '+ Neon Postgres run store',
      ],
      sourceUrl: 'https://github.com/Dibyansu33Gouda',
      demoUrl: null,
      views: 10,
      featuredOrder: 7,
    };

    const systems = buildWalkthroughSystems([
      ...(SEED_PROJECTS as ProjectItem[]),
      extraProject,
    ]);
    expect(systems).toHaveLength(4);
    expect(systems.map((s) => s.indexLabel)).toEqual(['01', '02', '03', '04']);
    expect(systems[2].id).toBe('agent-eval-harness');
  });
});
