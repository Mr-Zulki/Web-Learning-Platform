import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { AiTutorContext, AiTutorMode } from "@codecraft/shared";

interface TutorOpenRequest {
  id: number;
  mode?: AiTutorMode;
}

interface AiTutorContextValue {
  tutorContext: AiTutorContext | null;
  setTutorContext: (context: AiTutorContext | null) => void;
  openRequest: TutorOpenRequest | null;
  requestOpenTutor: (mode?: AiTutorMode) => void;
  clearOpenRequest: () => void;
}

const Context = createContext<AiTutorContextValue | null>(null);

export function AiTutorContextProvider({ children }: { children: ReactNode }) {
  const [tutorContext, setTutorContext] = useState<AiTutorContext | null>(null);
  const [openRequest, setOpenRequest] = useState<TutorOpenRequest | null>(null);

  const requestOpenTutor = useCallback((mode?: AiTutorMode) => {
    setOpenRequest({ id: Date.now() + Math.random(), mode });
  }, []);

  const clearOpenRequest = useCallback(() => {
    setOpenRequest(null);
  }, []);

  const value = useMemo(
    () => ({
      tutorContext,
      setTutorContext,
      openRequest,
      requestOpenTutor,
      clearOpenRequest,
    }),
    [tutorContext, openRequest, requestOpenTutor, clearOpenRequest]
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useAiTutorContext(): AiTutorContextValue {
  const value = useContext(Context);
  if (!value) {
    return {
      tutorContext: null,
      setTutorContext: () => undefined,
      openRequest: null,
      requestOpenTutor: () => undefined,
      clearOpenRequest: () => undefined,
    };
  }
  return value;
}
