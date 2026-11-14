import { useQuery } from "@tanstack/react-query";
import { qk } from "@/shared/api/query-keys";
import { authApi } from "./api";

export const useCurrentUser = () => useQuery({ queryKey: qk.user, queryFn: authApi.currentUser });
