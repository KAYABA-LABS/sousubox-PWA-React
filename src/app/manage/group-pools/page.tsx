import { ModeratorConsoleScreen } from "@/components/moderator/ModeratorConsoleScreen";

export const metadata = { title: "Moderator console · Sousubox" };

/** /manage/group-pools — pools the signed-in moderator runs. */
export default function GroupPoolsConsolePage() {
  return <ModeratorConsoleScreen />;
}
