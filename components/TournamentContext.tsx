"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  TOURNAMENT_CONFIG,
  type MatchRecord,
  type PublicPlayer,
  type RoundRecord,
} from "@/lib/tournament-config";
import { useRoyalLoader } from "@/components/ui/RoyalLoader";

export interface TournamentData {
  maxPlayers: number;
  totalCount: number;
  confirmedCount: number;
  spotsRemaining: number;
  players: PublicPlayer[];
  standings: PublicPlayer[];
  rounds: RoundRecord[];
  matches: MatchRecord[];
  backend: "supabase" | "local";
}

interface TournamentContextValue {
  data: TournamentData;
  loading: boolean;
  refreshTournament: (showBar?: boolean) => Promise<void>;
}

const DEFAULT_ROUNDS: RoundRecord[] = TOURNAMENT_CONFIG.roundsSchedule.map(
  (r) => ({
    roundNumber: r.roundNumber,
    status: "upcoming",
    scheduledLabel: r.title,
  })
);

const INITIAL_DATA: TournamentData = {
  maxPlayers: TOURNAMENT_CONFIG.maxPlayers,
  totalCount: 0,
  confirmedCount: 0,
  spotsRemaining: TOURNAMENT_CONFIG.maxPlayers,
  players: [],
  standings: [],
  rounds: DEFAULT_ROUNDS,
  matches: [],
  backend: "local",
};

const TournamentContext = createContext<TournamentContextValue>({
  data: INITIAL_DATA,
  loading: true,
  refreshTournament: async () => {},
});

export function TournamentProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<TournamentData>(INITIAL_DATA);
  const [loading, setLoading] = useState(true);
  const { withLoader } = useRoyalLoader();

  const fetchRaw = useCallback(async () => {
    const res = await fetch("/api/tournament", { cache: "no-store" });
    if (res.ok) {
      const json = (await res.json()) as TournamentData;
      setData(json);
    }
  }, []);

  const refreshTournament = useCallback(
    async (showBar = true) => {
      setLoading(true);
      try {
        if (showBar) {
          await withLoader("Actualisation du tournoi...", fetchRaw);
        } else {
          await fetchRaw();
        }
      } catch {
        // Conservation du dernier état valide
      } finally {
        setLoading(false);
      }
    },
    [fetchRaw, withLoader]
  );

  useEffect(() => {
    let cancelled = false;
    fetch("/api/tournament", { cache: "no-store" })
      .then((res) => (res.ok ? (res.json() as Promise<TournamentData>) : null))
      .then((json) => {
        if (!cancelled && json) {
          setData(json);
        }
      })
      .catch(() => {
        // Conservation du dernier état valide
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <TournamentContext.Provider value={{ data, loading, refreshTournament }}>
      {children}
    </TournamentContext.Provider>
  );
}

export function useTournament() {
  return useContext(TournamentContext);
}
