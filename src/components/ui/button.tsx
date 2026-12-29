import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'press-feedback inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6A23C] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0D1321] disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        primary:
          'bg-[#E6A23C] text-[#0D1321] hover:bg-[#F0B454] shadow-[0_6px_24px_rgba(230,162,60,0.22)]',
        secondary:
          'border border-[#2D3E5E] bg-[#151E30]/85 text-[#F0F4F8] backdrop-blur-md hover:border-[#E6A23C]/55 hover:bg-[#1B263C]',
        ghost:
          'text-[#94A3B8] hover:bg-[#1B2436]/75 hover:text-[#F0F4F8]',
        outline:
          'border border-[#334669] bg-transparent text-[#F0F4F8] hover:border-[#E6A23C]/65 hover:text-[#E6A23C]',
      },
      size: {
        sm: 'h-8 px-3.5 text-xs',
        md: 'h-10 px-5 text-sm',
        lg: 'h-12 px-6 text-sm font-semibold',
        icon: 'h-9 w-9 p-0',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';
