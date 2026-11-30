import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FocusApi } from "../services/focus.api";
import { FOCUS_QUERY_KEYS } from "./useFocusSession";
import { StartFocusSessionInput, UpdateFocusSettingsInput } from "@/server/validators/focus.validator";

export function useFocusMutations() {
  const queryClient = useQueryClient();

  const invalidateFocusQueries = () => {
    queryClient.invalidateQueries({ queryKey: FOCUS_QUERY_KEYS.all });
    queryClient.invalidateQueries({ queryKey: ["today"] });
    queryClient.invalidateQueries({ queryKey: ["tasks"] });
    queryClient.invalidateQueries({ queryKey: ["analytics"] });
  };

  const startMutation = useMutation({
    mutationFn: (input: StartFocusSessionInput) => FocusApi.startSession(input),
    onSuccess: () => invalidateFocusQueries(),
  });

  const pauseMutation = useMutation({
    mutationFn: (sessionId: string) => FocusApi.pauseSession(sessionId),
    onSuccess: () => invalidateFocusQueries(),
  });

  const resumeMutation = useMutation({
    mutationFn: (sessionId: string) => FocusApi.resumeSession(sessionId),
    onSuccess: () => invalidateFocusQueries(),
  });

  const completeMutation = useMutation({
    mutationFn: ({ sessionId, notes }: { sessionId: string; notes?: string }) =>
      FocusApi.completeSession(sessionId, notes),
    onSuccess: () => invalidateFocusQueries(),
  });

  const finishEarlyMutation = useMutation({
    mutationFn: ({ sessionId, notes }: { sessionId: string; notes?: string }) =>
      FocusApi.finishEarly(sessionId, notes),
    onSuccess: () => invalidateFocusQueries(),
  });

  const interruptMutation = useMutation({
    mutationFn: ({ sessionId, notes }: { sessionId: string; notes?: string }) =>
      FocusApi.interruptSession(sessionId, notes),
    onSuccess: () => invalidateFocusQueries(),
  });

  const skipBreakMutation = useMutation({
    mutationFn: (sessionId: string) => FocusApi.skipBreak(sessionId),
    onSuccess: () => invalidateFocusQueries(),
  });

  const updateSettingsMutation = useMutation({
    mutationFn: (settings: UpdateFocusSettingsInput) => FocusApi.updateSettings(settings),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: FOCUS_QUERY_KEYS.settings() });
    },
  });

  return {
    startSession: startMutation.mutateAsync,
    isStarting: startMutation.isPending,
    pauseSession: pauseMutation.mutateAsync,
    isPausing: pauseMutation.isPending,
    resumeSession: resumeMutation.mutateAsync,
    isResuming: resumeMutation.isPending,
    completeSession: completeMutation.mutateAsync,
    isCompleting: completeMutation.isPending,
    finishEarly: finishEarlyMutation.mutateAsync,
    isFinishingEarly: finishEarlyMutation.isPending,
    interruptSession: interruptMutation.mutateAsync,
    isInterrupting: interruptMutation.isPending,
    skipBreak: skipBreakMutation.mutateAsync,
    isSkipping: skipBreakMutation.isPending,
    updateSettings: updateSettingsMutation.mutateAsync,
    isUpdatingSettings: updateSettingsMutation.isPending,
  };
}
