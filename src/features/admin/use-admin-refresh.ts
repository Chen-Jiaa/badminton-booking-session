import { useQueryClient } from "@tanstack/react-query";

/** After an admin or host changes something: every admin list, the to-do counts, the sessions and their own wallet. */
export function useAdminRefresh() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin"] }),
      queryClient.invalidateQueries({ queryKey: ["sessions"] }),
      queryClient.invalidateQueries({ queryKey: ["current-user"] }),
      queryClient.invalidateQueries({ queryKey: ["wallet"] }),
    ]);
}
