import { describe, expect, it } from 'vitest';
import { SKILL_TREE_PILLARS } from '@/data/capability-tree';
import {
  SEED_CERTIFICATIONS,
  SEED_FIELD_NOTES,
  SEED_PROJECTS,
} from '@/db/seed-data';

describe('3D Capability Tree data integrity', () => {
  it('defines all 4 pillars with non-empty 3D branches and unique IDs', () => {
    expect(SKILL_TREE_PILLARS.map((p) => p.id)).toEqual([
      'python',
      'ai-rag',
      'data-cloud',
      'js-web',
    ]);

    for (const pillar of SKILL_TREE_PILLARS) {
      expect(pillar.branches.length).toBeGreaterThanOrEqual(4);
      const ids = new Set(pillar.branches.map((b) => b.id));
      expect(ids.size).toBe(pillar.branches.length);

      // Verify sibling 3D nodes remain spatially separated
      for (let i = 0; i < pillar.branches.length; i += 1) {
        for (let j = i + 1; j < pillar.branches.length; j += 1) {
          const a = pillar.branches[i].position;
          const b = pillar.branches[j].position;
          const dist = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
          expect(dist).toBeGreaterThan(1.1);
        }
      }
    }
  });

  it('preserves valid project, certification, note, and HTTPS action links', () => {
    const projectSlugs = new Set(SEED_PROJECTS.map((p) => p.slug));
    const certSlugs = new Set(SEED_CERTIFICATIONS.map((c) => c.slug));
    const noteSlugs = new Set(SEED_FIELD_NOTES.map((n) => n.slug));

    for (const pillar of SKILL_TREE_PILLARS) {
      for (const branch of pillar.branches) {
        expect(branch.projectsBuilt.length).toBeGreaterThanOrEqual(1);
        for (const proj of branch.projectsBuilt) {
          expect(proj.name.length).toBeGreaterThan(2);
          expect(proj.description.length).toBeGreaterThan(15);
          if (proj.projectSlug) {
            expect(projectSlugs.has(proj.projectSlug)).toBe(true);
          }
        }

        expect(branch.actions.length).toBeGreaterThanOrEqual(1);
        for (const action of branch.actions) {
          if (action.kind === 'project') {
            expect(projectSlugs.has(action.projectSlug)).toBe(true);
          } else if (action.kind === 'cert') {
            expect(certSlugs.has(action.certSlug)).toBe(true);
          } else if (action.kind === 'note') {
            expect(noteSlugs.has(action.noteSlug)).toBe(true);
          } else if (action.kind === 'external') {
            expect(action.url.startsWith('https://')).toBe(true);
          }
        }
      }
    }
  });
});