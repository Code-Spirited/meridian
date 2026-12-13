import { Search } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '../../components/ui/button';

/** A search box that opens Explore with the search already applied. */
export function HomeSearch() {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        navigate(q.trim() ? `/explore?q=${encodeURIComponent(q.trim())}` : '/explore');
      }}
      className="flex w-full max-w-xl items-center gap-2 rounded-full border border-line bg-surface p-1.5 shadow-float focus-within:border-accent-text focus-within:ring-4 focus-within:ring-accent/20"
    >
      <label className="flex flex-1 items-center gap-3 pl-4">
        <Search className="size-[18px] shrink-0 text-muted" aria-hidden />
        <span className="sr-only">Search courses</span>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="What do you want to learn?"
          className="h-11 w-full bg-transparent text-[15px] text-ink placeholder:text-muted/80 focus:outline-none"
        />
      </label>
      <Button type="submit">Search</Button>
    </form>
  );
}
