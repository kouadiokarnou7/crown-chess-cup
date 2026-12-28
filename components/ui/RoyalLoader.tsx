"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type MouseEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

interface RoyalLoadingContextValue {
  isLoading: boolean;
  label: string;
  startRouteLoading: (targetHref: string, customLabel?: string) => void;
  pulseLoading: (customLabel?: string, durationMs?: number) => void;
  withLoader: <T>(customLabel: string, task: () => Promise<T>) => Promise<T>;
}

const RoyalLoadingContext = createContext<RoyalLoadingContextValue | null>(null);

const ROUTE_LABELS: Record<string, string> = {
  "/": "Ouverture de l'arène...",
  "/inscription": "Chargement de l'inscription...",
  "/tournoi": "Chargement du classement & rondes...",
  "/reglement": "Chargement du règlement...",
  "/admin": "Accès à l'espace organisateur...",
};

export function RoyalLoadingProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [activeTasks, setActiveTasks] = useState(0);
  const [routeLoading, setRouteLoading] = useState(false);
  const [label, setLabel] = useState("Chargement...");
  const finishTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pulseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = useCallback(() => {
    if (finishTimerRef.current) {
      clearTimeout(finishTimerRef.current);
      finishTimerRef.current = null;
    }
    if (pulseTimerRef.current) {
      clearTimeout(pulseTimerRef.current);
      pulseTimerRef.current = null;
    }
  }, []);

  // À chaque arrivée sur une nouvelle route, termine en douceur la barre de chargement
  useEffect(() => {
    const timer = setTimeout(() => {
      setRouteLoading(false);
    }, 340);
    return () => clearTimeout(timer);
  }, [pathname]);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  const startRouteLoading = useCallback(
    (targetHref: string, customLabel?: string) => {
      const cleanHref = targetHref.split("#")[0].split("?")[0] || "/";
      if (cleanHref === pathname) return;
      if (finishTimerRef.current) {
        clearTimeout(finishTimerRef.current);
        finishTimerRef.current = null;
      }
      setLabel(customLabel || ROUTE_LABELS[cleanHref] || "Chargement...");
      setRouteLoading(true);
      // Sécurité : ne jamais rester bloqué si la navigation est annulée
      finishTimerRef.current = setTimeout(() => {
        setRouteLoading(false);
      }, 3000);
    },
    [pathname]
  );

  const pulseLoading = useCallback((customLabel = "Mise à jour...", durationMs = 360) => {
    if (pulseTimerRef.current) {
      clearTimeout(pulseTimerRef.current);
    }
    setLabel(customLabel);
    setRouteLoading(true);
    pulseTimerRef.current = setTimeout(() => {
      setRouteLoading(false);
    }, durationMs);
  }, []);

  const withLoader = useCallback(
    async <T,>(customLabel: string, task: () => Promise<T>): Promise<T> => {
      setLabel(customLabel);
      setActiveTasks((count) => count + 1);
      try {
        return await task();
      } finally {
        setActiveTasks((count) => Math.max(0, count - 1));
      }
    },
    []
  );

  const isLoading = routeLoading || activeTasks > 0;

  return (
    <RoyalLoadingContext.Provider
      value={{
        isLoading,
        label,
        startRouteLoading,
        pulseLoading,
        withLoader,
      }}
    >
      <RoyalTopLoadingBar active={isLoading} label={label} />
      {children}
    </RoyalLoadingContext.Provider>
  );
}

export function useRoyalLoader(): RoyalLoadingContextValue {
  const ctx = useContext(RoyalLoadingContext);
  if (!ctx) {
    return {
      isLoading: false,
      label: "",
      startRouteLoading: () => {},
      pulseLoading: () => {},
      withLoader: async (_label, task) => task(),
    };
  }
  return ctx;
}

/**
 * Barre supérieure fixe + médaillon flottant avec l'icône officielle /icon.svg
 */
export function RoyalTopLoadingBar({
  active,
  label,
}: {
  active: boolean;
  label: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy={active}
      style={{ paddingTop: "env(safe-area-inset-top)" }}
      className={`pointer-events-none fixed inset-x-0 top-0 z-50 transition-opacity duration-200 ease-out ${
        active ? "opacity-100" : "opacity-0"
      }`}
    >
      {/* Piste fine dorée tout en haut */}
      <div className="relative h-1 w-full overflow-hidden bg-[#121118]/90">
        <div
          className={`h-full w-full bg-gradient-to-r from-transparent via-[#f7df8b] to-[#d4af37] ${
            active ? "animate-royal-bar" : ""
          }`}
        />
      </div>

      {/* Pilule discrète centrée avec l'icône officielle */}
      <div className="flex justify-center px-4 pt-2.5">
        <div
          className={`inline-flex items-center gap-2.5 rounded-full border border-[#d4af37]/45 bg-[#09090f]/95 px-3.5 py-1.5 shadow-lg transition-transform duration-200 ease-out ${
            active ? "translate-y-0" : "-translate-y-2"
          }`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/icon.svg"
            alt=""
            aria-hidden="true"
            className={`size-5 shrink-0 object-contain ${
              active ? "animate-royal-crest" : ""
            }`}
          />
          <span className="text-xs font-medium text-[#f7df8b] whitespace-nowrap">
            {label}
          </span>
          <span className="relative h-1 w-14 overflow-hidden rounded-full bg-white/10">
            <span
              className={`block h-full w-full bg-gradient-to-r from-[#d4af37] to-[#fff0b4] ${
                active ? "animate-royal-bar" : ""
              }`}
            />
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * Écran de chargement plein cadre (utilisé par app/loading.tsx et les sous-routes)
 */
export function RoyalPageLoader({
  label = "Préparation de l'arène...",
}: {
  label?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="min-h-dvh flex flex-col items-center justify-center gap-5 bg-[#050507] px-6 text-center"
    >
      <div className="relative flex size-20 items-center justify-center rounded-2xl border border-[#d4af37]/35 bg-[#0d0d14] p-3 shadow-xl">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/icon.svg"
          alt="Crown Chess Cup"
          className="size-14 object-contain animate-royal-crest"
        />
      </div>

      <div className="w-56 space-y-2.5">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div className="h-full w-full bg-gradient-to-r from-transparent via-[#f7df8b] to-[#d4af37] animate-royal-bar" />
        </div>
        <p className="text-xs font-medium text-zinc-300 text-pretty">{label}</p>
      </div>
    </div>
  );
}

type RoyalLinkProps = ComponentProps<typeof Link> & {
  loadingLabel?: string;
};

/**
 * Lien Next.js qui déclenche immédiatement la barre de chargement royale au clic
 */
export function RoyalLink({
  href,
  loadingLabel,
  onClick,
  ...props
}: RoyalLinkProps) {
  const { startRouteLoading } = useRoyalLoader();

  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (
      e.defaultPrevented ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey ||
      e.button !== 0
    ) {
      return;
    }
    const target = typeof href === "string" ? href : href.pathname || "/";
    startRouteLoading(target, loadingLabel);
  };

  return <Link href={href} onClick={handleClick} {...props} />;
}
