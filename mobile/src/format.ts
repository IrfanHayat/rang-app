function trim(value: string) {
  return value.replace(/\.0$/, '');
}

export function compact(n: number): string {
  const value = Math.max(0, Math.round(n));
  if (value >= 1_000_000) {
    const millions = value / 1_000_000;
    return `${millions >= 10 ? Math.round(millions) : trim(millions.toFixed(1))}M`;
  }
  if (value >= 10_000) return `${trim((value / 1000).toFixed(1))}K`;
  if (value >= 1000) {
    if (value % 100 === 0) return `${trim((value / 1000).toFixed(1))}K`;
    return value.toLocaleString('en-US');
  }
  return String(value);
}

export function timeAgo(iso: string, withAgo = false): string {
  const seconds = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  let label = 'now';
  if (seconds >= 86400) label = `${Math.floor(seconds / 86400)}d`;
  else if (seconds >= 3600) label = `${Math.floor(seconds / 3600)}h`;
  else if (seconds >= 60) label = `${Math.floor(seconds / 60)}m`;
  if (label === 'now') return 'now';
  return withAgo ? `${label} ago` : label;
}

export function dayBucket(iso: string): 'Today' | 'This week' | 'Earlier' {
  const age = Date.now() - new Date(iso).getTime();
  if (age < 86400000) return 'Today';
  if (age < 7 * 86400000) return 'This week';
  return 'Earlier';
}

export function clock(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

export function dayLabel(iso: string): string {
  const date = new Date(iso);
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const yesterday = new Date(start);
  yesterday.setDate(yesterday.getDate() - 1);
  if (date >= start) return 'Today';
  if (date >= yesterday) return 'Yesterday';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function money(n: number): string {
  return `Rs ${Math.round(n).toLocaleString('en-US')}`;
}

export function reach(min: number, max: number): string {
  return `${compact(min)} – ${compact(max)}`;
}
