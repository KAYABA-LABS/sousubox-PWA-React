"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { ArrowRight, Users, TrendingUp, Shield, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";

const SLIDES = [
  {
    icon: Wallet,
    title: "Save & Grow",
    description: "Start saving with as little as GH₵20. Watch your money grow with competitive interest rates.",
    color: "var(--sb-brand-800)",
    tint: "var(--sb-tint)",
  },
  {
    icon: Users,
    title: "Susu Pools",
    description: "Join savings pools with friends and community. Contribute together, take turns receiving the payout.",
    color: "var(--sb-blue)",
    tint: "var(--sb-blue-tint)",
  },
  {
    icon: TrendingUp,
    title: "Invest Smart",
    description: "Choose from Flex Save, Fixed Savings, Goal Booster, or Auto Save plans that fit your lifestyle.",
    color: "var(--sb-amber)",
    tint: "var(--sb-amber-tint)",
  },
  {
    icon: Shield,
    title: "Secure & Verified",
    description: "Your identity is verified with bank-level security. Your money is safe with us.",
    color: "var(--sb-brand-600)",
    tint: "var(--sb-tint)",
  },
];
export default function OnboardingPage() {
  const router = useRouter();
  const [currentSlide, setCurrentSlide] = useState(0);
  const shouldReduceMotion = useReducedMotion();

  const handleNext = () => {
    if (currentSlide < SLIDES.length - 1) {
      setCurrentSlide(currentSlide + 1);
    } else {
      localStorage.setItem("Sousubox_onboarded", "true");
      router.push("/signup");
    }
  };

  const handleSkip = () => {
    localStorage.setItem("Sousubox_onboarded", "true");
    router.push("/signup");
  };

  const slide = SLIDES[currentSlide];
  const Icon = slide.icon;

  return (
    <div className="min-h-screen bg-sb-canvas flex flex-col">
      {/* Skip button */}
      <div className="flex justify-end px-5 pt-6">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleSkip}
          className="text-sb-ink-2 hover:text-sb-ink dark:hover:text-white"
        >
          Skip
        </Button>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-8">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={currentSlide}
            initial={currentSlide === 0 || shouldReduceMotion ? false : { opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: -50 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.3 }}
            className="text-center"
          >
            {/* Icon */}
            <div
              className="mx-auto mb-8 flex size-24 items-center justify-center rounded-3xl"
              style={{ backgroundColor: slide.tint }}
            >
              <Icon className="size-12" style={{ color: slide.color }} />
            </div>

            {/* Text */}
            <h1 className="text-3xl font-extrabold text-sb-ink mb-4">
              {slide.title}
            </h1>
            <p className="text-base text-sb-ink-2 max-w-sm mx-auto leading-relaxed">
              {slide.description}
            </p>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Dots */}
      <div className="mb-8 flex justify-center gap-2" role="group" aria-label={`Slide ${currentSlide + 1} of ${SLIDES.length}`}>
        {SLIDES.map((item, i) => (
          <span
            key={item.title}
            aria-hidden="true"
            className={`h-1.5 rounded-full transition-all duration-300 motion-reduce:transition-none ${
              i === currentSlide ? "w-8" : "w-2"
            }`}
            style={{
              backgroundColor: i === currentSlide ? item.color : "var(--sb-line-strong)",
            }}
          />
        ))}
      </div>

      {/* Buttons */}
      <div className="px-5 pb-8 space-y-3">
        <Button
          variant="hero"
          size="xl"
          onClick={handleNext}
          className="w-full text-white font-bold"
          style={{ backgroundColor: slide.color }}
        >
          {currentSlide === SLIDES.length - 1 ? "Get Started" : "Next"}
          <ArrowRight className="w-5 h-5" />
        </Button>
      </div>
    </div>
  );
}
