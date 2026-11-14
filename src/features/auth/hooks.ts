import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { qk } from "@/shared/api/query-keys";
import { authApi } from "./api";
export { useAuth } from "./auth-context";

export const useCurrentUser = () =>
  useQuery({
    queryKey: qk.user,
    queryFn: authApi.currentUser,
  });

export const useLoginMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: authApi.login,
    onSuccess: (user) => {
      qc.setQueryData(qk.user, user);
    },
  });
};

export const useLogoutMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: authApi.logout,
    onSuccess: () => {
      qc.setQueryData(qk.user, null);
    },
  });
};

export const useChangePasswordMutation = () => {
  return useMutation({
    mutationFn: authApi.changePassword,
  });
};

export const useForgotPasswordMutation = () => {
  return useMutation({
    mutationFn: authApi.forgotPassword,
  });
};
