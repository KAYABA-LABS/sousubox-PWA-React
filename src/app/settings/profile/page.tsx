"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Calendar, ArrowLeft, Save, Check, Loader2 } from "lucide-react";
import { useAuth, useUser } from "@clerk/nextjs";
import { isDevMode } from "@/lib/dev";
import { useUserService } from "@/services/userService";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function ProfileSettings() {
  const router = useRouter();
  const { isLoaded, userId } = useAuth();
  const { user } = useUser();
  const databaseUserId =typeof user?.unsafeMetadata?.userId === "string" ? user.unsafeMetadata.userId : null;
  const userService = useUserService();

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  useEffect(() => {
    if (!isLoaded) return;
    if (!databaseUserId && !isDevMode()) {
      router.push("/signin");
      return;
    }



    setIsLoading(true);
    setLoadError(null);
    let cancelled = false;

    const loadProfileData = async () => {
      try {
        const profile = await userService.getUserProfile(databaseUserId || "");
        setFullName([profile.firstName, profile.lastName].filter(Boolean).join(" "));
        setUsername(profile.username || "");
        setEmail(profile.email || "");
        setDateOfBirth(profile.dateOfBirth?.slice(0, 10) || "");
      } catch (err) {
        if (!cancelled) setLoadError(err instanceof Error ? err.message : "Could not load your profile.");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    loadProfileData();
    return () => { cancelled = true; };
  }, [userId, isLoaded, databaseUserId, router, userService, loadAttempt]);


  const handleSave = async () => {
    if (!databaseUserId && !isDevMode()) return;
    setIsSaving(true);
    setSaveSuccess(false);

    try {
      const [first, ...last] = fullName.trim().split(" ");
      const firstName = first || "";
      const lastName = last.join(" ") || "";

      await userService.updateUserProfile(databaseUserId || "", {
        firstName,
        lastName,
        username: username.trim(),
        email: email.trim(),
        dateOfBirth: dateOfBirth || undefined,
      });

      setSaveSuccess(true);
      toast.success("Profile saved successfully");
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (error) {
      console.error("Error saving profile:", error);
      toast.error("Failed to save profile. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-sb-canvas flex flex-col items-center justify-center relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(13,79,60,0.05),transparent_60%)]" />
        <Loader2 className="w-8 h-8 border-2 border-sb-brand-600 border-t-transparent rounded-full animate-spin z-10" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-sb-canvas text-sb-ink p-6 pb-32 relative overflow-hidden">
      {/* Background glow effects */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(13,79,60,0.06),transparent_60%)] pointer-events-none" />

      <div className="max-w-2xl mx-auto z-10 relative">
      {loadError && (
        <div role="alert" className="mb-5 rounded-xl bg-red-50 p-4 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">
          <p>{loadError}</p>
          <Button type="button" variant="outline" className="mt-3" onClick={() => setLoadAttempt((attempt) => attempt + 1)}>Try again</Button>
        </div>
      )}
        <button
          onClick={() => router.push("/settings")}
          className="flex items-center gap-2 text-zinc-500 dark:text-zinc-400 hover:text-sb-ink dark:hover:text-white mb-8 transition-colors group cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5 group-hover:-translate-x-0.5 transition-transform" />
          <span className="text-sm font-semibold">Settings</span>
        </button>

        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-sb-ink via-zinc-700 to-zinc-500 dark:from-white dark:via-zinc-200 dark:to-zinc-400 bg-clip-text text-transparent">
              Profile
            </h1>
            <p className="text-zinc-400 dark:text-zinc-500 text-sm">Update your personal details below.</p>
          </div>
          {saveSuccess && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex items-center gap-1.5 text-sb-brand-600 text-sm bg-sb-brand-800/10 dark:bg-sb-brand-700/10 border border-sb-brand-600/20 px-3 py-1.5 rounded-full font-semibold"
            >
              <Check className="w-4 h-4" />
              Saved
            </motion.div>
          )}
        </div>

        <Card className="bg-white dark:bg-white/[0.02] border-sb-line backdrop-blur-md rounded-2xl overflow-hidden shadow-2xl">
          <CardHeader className="border-b border-sb-line p-6 bg-black/[0.01] dark:bg-white/[0.01]">
            <CardTitle className="text-lg font-bold text-sb-ink">Personal Information</CardTitle>
            <CardDescription className="text-zinc-500 dark:text-zinc-400 text-xs mt-1">
              Your profile details are loaded from and saved to your SousuBoxx account.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6 space-y-6">
            <div className="space-y-2">
              <Label htmlFor="username" className="text-sm font-semibold text-zinc-600 dark:text-zinc-300">Username</Label>
              <Input id="username" type="text" value={username} onChange={(e) => setUsername(e.target.value)} maxLength={50} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="fullName" className="text-sm font-semibold text-zinc-600 dark:text-zinc-300">First and last name</Label>
              <Input id="fullName" type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} maxLength={101} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email" className="text-sm font-semibold text-zinc-600 dark:text-zinc-300">Email</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="dateOfBirth" className="text-sm font-semibold text-zinc-600 dark:text-zinc-300">Date of birth</Label>
              <Input id="dateOfBirth" type="date" value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} />
            </div>
            {loadError && <div role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300"><p>{loadError}</p><Button type="button" variant="outline" className="mt-3" onClick={() => setLoadAttempt((attempt) => attempt + 1)}>Try again</Button></div>}
            <Button onClick={handleSave} disabled={isSaving || !!loadError || !username.trim() || !fullName.trim()} className="w-full">
              {isSaving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Saving Changes...</> : <><Save className="mr-2 h-4 w-4" />Save Profile</>}
            </Button>

          </CardContent>
        </Card>
      </div>
    </div>
  );
}
