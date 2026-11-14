import { withdrawalsEnabled } from "@/lib/featureFlags";
import { WithdrawalsComingSoon } from "./WithdrawalsComingSoon";

export default function WithdrawLayout({ children }: { children: React.ReactNode }) {
  if (!withdrawalsEnabled) return <WithdrawalsComingSoon />;
  return children;
}
