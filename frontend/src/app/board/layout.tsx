import type { ReactNode } from 'react';
import { PublicShell } from '@/components/site/public-shell';
import 'katex/dist/katex.min.css';
export default function BoardLayout({ children }: { readonly children: ReactNode }) {
  return <PublicShell><main>{children}</main></PublicShell>;
}
