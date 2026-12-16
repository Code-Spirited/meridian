import { useState } from 'react';
import { toast } from 'sonner';
import { formatPrice, type AdminOrderInfo } from '@meridian/shared';
import { TextAreaField } from '../../components/form/fields';
import { Button } from '../../components/ui/button';
import { Dialog } from '../../components/ui/dialog';
import { Spinner } from '../../components/ui/loader';
import { useAdminOrders, useRefundOrder } from '../../features/payments/payments.api';
import { ApiRequestError } from '../../lib/api';
import { cn } from '../../lib/cn';
import { usePageTitle } from '../../lib/usePageTitle';

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

/** Recent purchases, with refunds (Razorpay returns the money; access is removed). */
export function OrdersPage() {
  usePageTitle('Orders');
  const { data: orders, isPending } = useAdminOrders();
  const refund = useRefundOrder();
  const [target, setTarget] = useState<AdminOrderInfo | null>(null);
  const [reason, setReason] = useState('');

  return (
    <div className="mx-auto max-w-5xl px-5 py-10 sm:px-8 sm:py-12">
      <p className="text-sm font-semibold text-accent-text">Admin</p>
      <h1 className="mt-1 text-3xl font-bold tracking-tight text-ink sm:text-4xl">Orders</h1>
      <p className="mt-2 text-muted">The 200 most recent paid and refunded orders.</p>

      {isPending ? (
        <div className="mt-8 h-32 animate-pulse rounded-card bg-surface" aria-hidden />
      ) : !orders || orders.length === 0 ? (
        <p className="mt-8 rounded-card border border-dashed border-line px-6 py-14 text-center text-muted">
          No orders yet.
        </p>
      ) : (
        <div className="mt-8 overflow-x-auto rounded-card bg-surface shadow-card">
          <table className="w-full min-w-[640px] text-left text-sm">
            <caption className="sr-only">Orders</caption>
            <thead className="border-b border-line text-muted">
              <tr>
                <th scope="col" className="px-5 py-3 font-semibold">
                  Course
                </th>
                <th scope="col" className="px-5 py-3 font-semibold">
                  Buyer
                </th>
                <th scope="col" className="px-5 py-3 font-semibold">
                  Date
                </th>
                <th scope="col" className="px-5 py-3 text-right font-semibold">
                  Amount
                </th>
                <th scope="col" className="px-5 py-3 font-semibold">
                  Status
                </th>
                <th scope="col" className="px-5 py-3">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="px-5 py-3 font-medium text-ink">{o.course.title}</td>
                  <td className="px-5 py-3 text-ink">
                    {o.buyer.name}
                    {o.buyer.email && (
                      <span className="block text-xs text-muted">{o.buyer.email}</span>
                    )}
                  </td>
                  <td className="px-5 py-3 whitespace-nowrap text-muted">
                    {dateFormat.format(new Date(o.paidAt ?? o.createdAt))}
                  </td>
                  <td className="px-5 py-3 text-right font-semibold text-ink tabular-nums">
                    {formatPrice(o.amountCents, o.currency)}
                  </td>
                  <td className="px-5 py-3">
                    <span
                      className={cn(
                        'rounded-full px-2.5 py-1 text-xs font-semibold',
                        o.status === 'paid'
                          ? 'bg-success-soft text-success'
                          : 'bg-surface-2 text-muted',
                      )}
                    >
                      {o.status === 'paid' ? 'Paid' : 'Refunded'}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right">
                    {o.status === 'paid' && (
                      <Button variant="ghost" size="sm" onClick={() => setTarget(o)}>
                        Refund
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog
        open={target !== null}
        onOpenChange={(open) => !open && (setTarget(null), setReason(''))}
        title="Refund this order?"
        description={
          target
            ? `${formatPrice(target.amountCents, target.currency)} goes back to ${target.buyer.name}, and their access to “${target.course.title}” is removed. Refunds can’t be undone.`
            : undefined
        }
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!target) return;
            refund.mutate(
              { id: target.id, reason },
              {
                onSuccess: () => {
                  toast.success('Refunded');
                  setTarget(null);
                  setReason('');
                },
                onError: (err) =>
                  toast.error(err instanceof ApiRequestError ? err.message : 'The refund failed.'),
              },
            );
          }}
        >
          <TextAreaField
            label="Reason (optional, for your records)"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={500}
          />
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" disabled={refund.isPending}>
              {refund.isPending && <Spinner />}
              Refund
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
