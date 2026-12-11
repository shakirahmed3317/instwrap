import { motion, type HTMLMotionProps } from 'framer-motion';
import type { ReactNode } from 'react';

type Variant = 'primary' | 'glass' | 'ghost';
const styles: Record<Variant, string> = {
  primary: 'text-ink bg-mist hover:bg-white shadow-[0_10px_40px_-10px_rgba(255,61,139,0.7)]',
  glass: 'glass text-mist hover:bg-white/15',
  ghost: 'text-haze hover:text-mist',
};

export function Button({
  variant = 'primary', icon, children, className = '', size = 'md', ...rest
}: HTMLMotionProps<'button'> & { variant?: Variant; icon?: ReactNode; size?: 'sm' | 'md' | 'lg'; children?: ReactNode }) {
  const sz = size === 'lg' ? 'h-14 px-7 text-[17px]' : size === 'sm' ? 'h-9 px-4 text-sm' : 'h-12 px-6 text-[15px]';
  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
      className={`inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-colors disabled:opacity-40 disabled:pointer-events-none ${sz} ${styles[variant]} ${className}`}
      {...rest}
    >
      {children}
      {icon}
    </motion.button>
  );
}

export function IconButton({ label, children, className = '', ...rest }: HTMLMotionProps<'button'> & { label: string; children: ReactNode }) {
  return (
    <motion.button
      aria-label={label}
      title={label}
      whileTap={{ scale: 0.9 }}
      className={`grid h-10 w-10 place-items-center rounded-full text-mist/90 transition-colors hover:bg-white/10 hover:text-white ${className}`}
      {...rest}
    >
      {children}
    </motion.button>
  );
}
