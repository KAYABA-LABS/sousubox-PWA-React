import { CreateGroupPoolForm } from "@/components/moderator/CreateGroupPoolForm";
import { PageHeading } from "@/components/ds";

export const metadata = { title: "New group pool · Sousubox" };

/** /manage/group-pools/new — create a group pool as a moderator. */
export default function NewGroupPoolPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <PageHeading eyebrow="Moderator console" title="New group pool" subtitle="Set the terms. Members see these before they request to join." />
      <CreateGroupPoolForm />
    </div>
  );
}
