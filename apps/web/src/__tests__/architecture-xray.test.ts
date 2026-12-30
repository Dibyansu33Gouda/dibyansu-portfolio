import { describe, expect, it } from 'vitest';
import { buildArchitectureSystems } from '@/data/architecture-xray';
import { SEED_PROJECTS } from '@/db/seed-data';
import type { ProjectItem } from '@/types/portfolio';

describe('3D Architecture X-Ray dataset integrity', () => {
  it('loads CareerCompass AI as System 01 and Portfolio RAG Copilot as System 02 with 4 layers each', () => {
    const systems = buildArchitectureSystems(SEED_PROJECTS as ProjectItem[]);

    expect(systems).toHaveLength(2);
    expect(systems[0].indexLabel).toBe('01');
    expect(systems[0].id).toBe('career-compass-ai');
    expect(systems[0].name).toBe('CareerCompass AI');
    expect(systems[0].caseStudyTarget).toEqual({
      view: 'projects',
      slug: 'career-compass-ai',
      label: 'Inspect Case Study',
    });

    expect(systems[1].indexLabel).toBe('02');
    expect(systems[1].id).toBe('portfolio-rag-copilot');
    expect(systems[1].name).toBe('Portfolio RAG Copilot');
    expect(systems[1].caseStudyTarget).toEqual({
      view: 'skills',
      slug: 'ai-rag',
      label: 'Inspect Case Study',
    });

    for (const sys of systems) {
      expect(sys.layers).toHaveLength(4);
      expect(sys.layers.map((l) => l.id)).toEqual([
        'client',
        'api',
        'inference',
        'data',
      ]);
      for (const layer of sys.layers) {
        expect(layer.techStack.length).toBeGreaterThan(3);
        expect(layer.engineeringDetail.length).toBeGreaterThan(15);
        expect(layer.stackTags.length).toBeGreaterThanOrEqual(2);
        expect(layer.slabLabel.length).toBeLessThanOrEqual(14);
      }
    }
  });

  it('automatically scales when an additional AI project is added to projects data', () => {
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
      featuredOrder: 6,
    };

    const systems = buildArchitectureSystems([
      ...(SEED_PROJECTS as ProjectItem[]),
      extraProject,
    ]);
    expect(systems).toHaveLength(3);
    expect(systems.map((s) => s.indexLabel)).toEqual(['01', '02', '03']);
    expect(systems[1].id).toBe('agent-eval-harness');
    expect(systems[1].caseStudyTarget.view).toBe('projects');
    expect(systems[1].caseStudyTarget.slug).toBe('agent-eval-harness');
  });
});
