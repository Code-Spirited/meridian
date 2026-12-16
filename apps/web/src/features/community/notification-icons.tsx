import {
  CircleCheck,
  CircleAlert,
  HelpCircle,
  MessageCircle,
  MessageSquareReply,
} from 'lucide-react';
import type { NotificationType } from '@meridian/shared';
import { cn } from '../../lib/cn';

const icons = {
  question_answered: { Icon: MessageCircle, className: 'bg-accent-soft text-accent-text' },
  new_question: { Icon: HelpCircle, className: 'bg-accent-soft text-accent-text' },
  review_replied: { Icon: MessageSquareReply, className: 'bg-accent-soft text-accent-text' },
  course_approved: { Icon: CircleCheck, className: 'bg-success-soft text-success' },
  course_rejected: { Icon: CircleAlert, className: 'bg-danger-soft text-danger' },
} satisfies Record<NotificationType, unknown>;

export function NotificationIcon({ type }: { type: NotificationType }) {
  const { Icon, className } = icons[type];
  return (
    <span
      className={cn('grid size-9 shrink-0 place-items-center rounded-full', className)}
      aria-hidden
    >
      <Icon className="size-[18px]" />
    </span>
  );
}
