import { useCountUp } from '../../hooks/useCountUp';
import { fmt } from '../../lib/format';

export function Counter({ value, delay = 0, className = '', format = fmt }: { value: number; delay?: number; className?: string; format?: (n: number) => string }) {
  const v = useCountUp(value, { delay });
  return (
    <span className={className} aria-label={format(value)}>
      <span aria-hidden>{format(v)}</span>
    </span>
  );
}
