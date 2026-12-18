import { Link } from 'react-router';
import { formatPrice, type OrderStatus } from '@meridian/shared';
import { buttonStyles } from '../../components/ui/button';
import { useMyOrders } from '../../features/payments/payments.api';
import { cn } from '../../lib/cn';
import { usePageTitle } from '../../lib/usePageTitle';

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
const statusStyle: Partial<Record<OrderStatus, { label: string; className: string }>> = {
  paid: { label: 'Paid', className: 'bg-success-soft text-success' },
  refunded: { label: 'Refunded', className: 'bg-surface-2 text-muted' },
};

export function PurchasesPage() {
  usePageTitle('Purchases');
  const { data: orders, isPending } = useMyOrders();
  return (
    <div className="mx-auto max-w-3xl px-5 py-10 sm:px-8 sm:py-12">
      <h1 className="text-3xl font-bold tracking-tight text-ink">Purchases</h1>
      <p className="mt-2 text-muted">
        Courses you’ve bought. Payments are handled securely by Razorpay.
      </p>
      {isPending ? (
        <div className="mt-8 h-24 animate-pulse rounded-card bg-surface" aria-hidden />
      ) : !orders || orders.length === 0 ? (
        <div className="mt-8 rounded-card border border-dashed border-line px-6 py-14 text-center">
          <p className="font-bold text-ink">No purchases yet</p>
          <p className="mt-1 text-muted">Free courses don’t appear here; they’re in My Learning.</p>
          <Link to="/courses" className={cn(buttonStyles('secondary'), 'mt-6')}>
            Explore courses
          </Link>
        </div>
      ) : (
        <ul className="mt-8 divide-y divide-line rounded-card bg-surface shadow-card">
          {orders.map((order) => {
            const style = statusStyle[order.status];
            return (
              <li key={order.id} className="flex flex-wrap items-center gap-4 px-6 py-4">
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/courses/${order.course.slug}`}
                    className="font-semibold text-ink hover:underline"
                  >
                    {order.course.title}
                  </Link>
                  <p className="text-sm text-muted">
                    {dateFormat.format(new Date(order.paidAt ?? order.createdAt))}
                    {order.refundedAt &&
                      ` · refunded ${dateFormat.format(new Date(order.refundedAt))}`}
                  </p>
                </div>
                <span className="font-semibold text-ink tabular-nums">
                  {formatPrice(order.amountCents, order.currency)}
                </span>
                {style && (
                  <span
                    className={cn(
                      'rounded-full px-2.5 py-1 text-xs font-semibold',
                      style.className,
                    )}
                  >
                    {style.label}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
