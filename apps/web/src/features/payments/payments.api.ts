import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { AdminOrderInfo, CheckoutStart, OrderInfo, PublicConfig } from '@meridian/shared';
import { openRazorpayCheckout } from '../../lib/razorpay-checkout';
import { learnKeys } from '../learning/learning.api';
import { api } from '../../lib/api';

/** Which features the server has switched on (e.g. payments need Razorpay keys). */
export function useConfig() {
  return useQuery({
    queryKey: ['config'],
    queryFn: () => api.get<PublicConfig>('/config'),
    staleTime: 10 * 60_000,
  });
}

/**
 * The whole purchase, step by step:
 * 1. our server creates the order (with OUR price) → 2. Razorpay's window opens →
 * 3. the learner pays there → 4. our server verifies Razorpay's signature and the payment
 * → 5. the course is unlocked. Resolves with the paid order, or null if the window was closed.
 */
export function useBuyCourse(slug: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (): Promise<OrderInfo | null> => {
      const { checkout } = await api.post<{ checkout: CheckoutStart }>(
        `/courses/${encodeURIComponent(slug)}/checkout`,
      );
      const accent =
        getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#F5B21B';
      const outcome = await openRazorpayCheckout(checkout, accent);
      if (outcome.kind === 'dismissed') return null;
      const { order } = await api.post<{ order: OrderInfo }>('/checkout/verify', {
        orderId: checkout.orderId,
        providerOrderId: outcome.providerOrderId,
        paymentId: outcome.paymentId,
        signature: outcome.signature,
      });
      return order;
    },
    onSuccess: (order) => {
      if (!order) return;
      void queryClient.invalidateQueries({ queryKey: ['learn', slug] });
      void queryClient.invalidateQueries({ queryKey: learnKeys.myCourses });
      void queryClient.invalidateQueries({ queryKey: ['me', 'orders'] });
    },
  });
}

export function useMyOrders() {
  return useQuery({
    queryKey: ['me', 'orders'],
    queryFn: async () => (await api.get<{ orders: OrderInfo[] }>('/me/orders')).orders,
  });
}

export function useAdminOrders() {
  return useQuery({
    queryKey: ['admin', 'orders'],
    queryFn: async () => (await api.get<{ orders: AdminOrderInfo[] }>('/admin/orders')).orders,
  });
}

export function useRefundOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      api.post<void>(`/admin/orders/${id}/refund`, { reason }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] }),
  });
}
