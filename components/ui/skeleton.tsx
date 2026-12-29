import { cn } from '@/lib/utils';

function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('animate-pulse rounded-md bg-zinc-800/70 motion-reduce:animate-none', className)}
      {...props}
    />
  );
}

export { Skeleton };
