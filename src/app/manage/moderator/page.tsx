import { ModeratorApplicationScreen } from "@/components/moderator/ModeratorApplicationScreen";

export const metadata = { title: "Become a moderator · Sousubox" };

/** /manage/moderator — apply to run group pools and see the review status. */
export default function ModeratorPage() {
  return <ModeratorApplicationScreen />;
}
