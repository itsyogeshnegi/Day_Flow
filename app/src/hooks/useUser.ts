import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ApiClient } from "@/services/api/client";
import { IUserProfile } from "@/types";

export const USER_QUERY_KEYS = {
  profile: () => ["user", "profile"] as const,
};

export function useUserProfile() {
  return useQuery({
    queryKey: USER_QUERY_KEYS.profile(),
    queryFn: async () => {
      const res = await ApiClient.get<{ success: boolean; data: IUserProfile }>("/me");
      return res.data;
    },
  });
}

export function useUpdateUserProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: Partial<IUserProfile>) => {
      const res = await ApiClient.patch<{ success: boolean; data: IUserProfile }>("/me", payload);
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: USER_QUERY_KEYS.profile() });
    },
  });
}
