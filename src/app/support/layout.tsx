import type { ReactNode } from "react";
import { RouteGuard } from "@/components/route-guard";
import { FlowShell } from "@/components/shell/FlowShell";

export default function SupportLayout({ children }: { children: ReactNode }) {
  return (
    <FlowShell>
      <RouteGuard>{children}</RouteGuard>
    </FlowShell>
  );
}
