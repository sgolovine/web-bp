import { createFileRoute } from '@tanstack/react-router';
import { Home } from '@/ui/home';

/** Home, the first section. */
export const Route = createFileRoute('/_app/')({ component: Home });
