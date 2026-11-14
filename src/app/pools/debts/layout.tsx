// Platform debt (DR-01..06) applies to everyone, so this page isn't behind the group-pools flag;
// the page hides its group-debt section when group pools are off.
export default function DebtsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
