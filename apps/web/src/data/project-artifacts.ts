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
};

export function getProjectArtifact(slug: string): ProjectArtifactMeta | undefined {
  return PROJECT_ARTIFACTS[slug];
}
