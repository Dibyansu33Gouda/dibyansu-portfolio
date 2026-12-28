import { Suspense } from 'react';
import { PortfolioApp } from '@/components/PortfolioApp';
import { forceDynamicRoute } from '@/lib/dynamic-route';
import { getPortfolioOverview } from '@/lib/portfolio-service';
import type { PortfolioOverviewPayload } from '@/types/portfolio';

async function DynamicPortfolioContent() {
  await forceDynamicRoute();
  const initialOverview = (await getPortfolioOverview()) as PortfolioOverviewPayload;
  return <PortfolioApp initialOverview={initialOverview} />;
}

export default function HomePage() {
  return (
    <Suspense fallback={<div style={{ minHeight: '100vh', background: 'var(--bg)' }} />}>
      <DynamicPortfolioContent />
    </Suspense>
  );
}
