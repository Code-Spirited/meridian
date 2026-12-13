import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { cn } from '../../lib/cn';

/**
 * Shows Markdown text (course descriptions, article lessons) as formatted text.
 * Safe by default: react-markdown never runs raw HTML found in the text, so content
 * cannot inject scripts (XSS). remark-gfm adds tables and other common extras.
 */
export function Markdown({ children, className }: { children: string; className?: string }) {
  return (
    <div className={cn('prose-meridian', className)}>
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{children}</ReactMarkdown>
    </div>
  );
}
