import { createFileRoute } from '@tanstack/react-router';
import { lazy, Suspense } from 'react';
import { DEV_TOOLS_RULES } from '@/ui/const/dev-tools';
import { SubScreen } from '@/ui/sub-screen';
import { requireDevTools } from '@/ui/util/require-dev-tools';

/** The dev tools page, a chunk of its own: loaded only when it opens. */
const DevTools = lazy(() =>
  import('@/ui/dev-tools').then((module) => ({ default: module.DevTools })),
);

/** Dev tools, below the Menu. Only with them turned on, in every build. */
export const Route = createFileRoute('/_app/menu_/dev')({
  beforeLoad: requireDevTools,
  component: DevRoute,
});

function DevRoute() {
  return (
    <SubScreen
      title="Dev tools"
      section="/menu"
      rulesTitle="How the dev tools work"
      rules={DEV_TOOLS_RULES}
    >
      <Suspense fallback={null}>
        <DevTools />
      </Suspense>
    </SubScreen>
  );
}
