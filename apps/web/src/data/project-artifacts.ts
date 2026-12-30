export interface ProjectArtifactMeta {
  isPrivateRepo?: boolean;
  apkUrl?: string;
  apkLabel?: string;
  thumbnailPath?: string;
  thumbnailAlt?: string;
  deploymentNote?: string;
}

export const PROJECT_ARTIFACTS: Record<string, ProjectArtifactMeta> = {
  authentix: {
    isPrivateRepo: true,
    apkUrl:
      'https://drive.google.com/file/d/1GTryft20-NTWC5BgoIFjWUBrkogp7QRK/view?usp=drive_link',
    apkLabel: 'Download APK',
    thumbnailPath: '/assets/projects/authentix-laptop.jpg',
    thumbnailAlt:
      'Authentix desktop laptop view displaying the 1930 Cyber Helpline alert, bilingual English/Hindi switch, and AI deepfake screening controls',
    deploymentNote: 'Android APK via Google Drive · Web & FastAPI deploy-ready',
  },
  'gate-pass': {
    thumbnailPath: '/images/projects/gatepass-dashboard.png',
    thumbnailAlt:
      'GatePass Admin Operations Dashboard displaying live active residents, visitors inside, pending approvals, delivery tracking tables, and SQL Reports telemetry',
    deploymentNote:
      'Live on Render · Demo logins: admin/admin123 · guard_ramesh/guard123 · resident_aarav/resident123',
  },
};

export function getProjectArtifact(slug: string): ProjectArtifactMeta | undefined {
  return PROJECT_ARTIFACTS[slug];
}
