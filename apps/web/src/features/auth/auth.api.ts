import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  ForgotPasswordInput,
  LoginInput,
  PublicUser,
  ResetPasswordInput,
  SignupInput,
} from '@meridian/shared';
import { api } from '../../lib/api';

/**
 * Who is signed in, as "server state" managed by TanStack Query (ARCHITECTURE.md §9.3).
 * Every component that needs the user calls useMe(); they all share ONE cached answer.
 */
export const meQueryKey = ['me'] as const;

export function useMe() {
  return useQuery({
    queryKey: meQueryKey,
    queryFn: async () => (await api.get<{ user: PublicUser | null }>('/auth/me')).user,
    staleTime: 5 * 60_000,
    retry: false,
  });
}

/** After sign-in/up the API returns the user: put it straight into the cache. */
function useSetUser() {
  const queryClient = useQueryClient();
  return (user: PublicUser | null) => queryClient.setQueryData(meQueryKey, user);
}

export function useSignup() {
  const setUser = useSetUser();
  return useMutation({
    mutationFn: (input: SignupInput) => api.post<{ user: PublicUser }>('/auth/signup', input),
    onSuccess: ({ user }) => setUser(user),
  });
}

export function useLogin() {
  const setUser = useSetUser();
  return useMutation({
    mutationFn: (input: LoginInput) => api.post<{ user: PublicUser }>('/auth/login', input),
    onSuccess: ({ user }) => setUser(user),
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.post<void>('/auth/logout'),
    // Forget everything cached about this person, so the next user of this browser sees none of it.
    onSettled: () => {
      queryClient.clear();
      queryClient.setQueryData(meQueryKey, null);
    },
  });
}

export function useVerifyEmail() {
  const setUser = useSetUser();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (token: string) => api.post<{ user: PublicUser }>('/auth/verify-email', { token }),
    onSuccess: ({ user }) => {
      // Only update the cache if the confirmed account is the one signed in here.
      const current = queryClient.getQueryData<PublicUser | null>(meQueryKey);
      if (current?.id === user.id) setUser(user);
    },
  });
}

export function useResendVerification() {
  return useMutation({ mutationFn: () => api.post<void>('/auth/resend-verification') });
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: (input: ForgotPasswordInput) => api.post<void>('/auth/forgot-password', input),
  });
}

export function useResetPassword() {
  const setUser = useSetUser();
  return useMutation({
    mutationFn: (input: ResetPasswordInput) =>
      api.post<{ user: PublicUser }>('/auth/reset-password', input),
    onSuccess: ({ user }) => setUser(user),
  });
}
