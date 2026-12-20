import { cn } from '@/lib/utils';

const ProgressBar = ({ value, className }: { value: number; className?: string }) => (
    <div className={cn('h-1 w-full overflow-hidden rounded-full bg-foreground/15', className)}>
        <div className="h-full rounded-full bg-primary" style={{ width: `${value}%` }} />
    </div>
);

export default ProgressBar;
