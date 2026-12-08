import { toast } from "sonner";

/** Runs one moderator action, shows the outcome as a toast, and reports whether it succeeded. */
export async function runModeratorAction(successMessage: string, action: () => Promise<unknown>): Promise<boolean> {
  try {
    await action();
    toast.success(successMessage);
    return true;
  } catch (cause) {
    toast.error("Action failed", { description: cause instanceof Error ? cause.message : "Try again." });
    return false;
  }
}
