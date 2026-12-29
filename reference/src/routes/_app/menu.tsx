import { createFileRoute } from '@tanstack/react-router';
import { Menu } from '@/ui/menu';

/** The Menu (Settings from md up), the last section. */
export const Route = createFileRoute('/_app/menu')({ component: Menu });
