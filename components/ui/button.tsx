import type { VariantProps } from "class-variance-authority";

import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "relative inline-flex shrink-0 items-center justify-center rounded-md border border-transparent text-base whitespace-nowrap transition-[background-color,border-color,color] duration-140 ease-flow select-none disabled:pointer-events-none disabled:opacity-45 data-disabled:pointer-events-none data-disabled:opacity-45 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary font-semibold text-primary-foreground hover:bg-primary-hover active:bg-primary-pressed",
        break: "bg-break font-semibold text-break-foreground hover:bg-break-hover active:bg-break-pressed",
        secondary: "border-border bg-secondary font-medium text-secondary-foreground hover:bg-accent active:bg-secondary-pressed",
        ghost: "font-medium hover:bg-secondary active:bg-accent",
      },
      size: {
        default: "h-12 px-5.5",
        action: "h-12 px-5.5 max-sm:h-13 max-sm:text-lg",
        dock: "h-12 px-(--dock-padding,1.125rem)",
        segment: "h-11 flex-1 rounded-sm px-2 text-[15px] aria-pressed:bg-primary aria-pressed:font-semibold aria-pressed:text-primary-foreground aria-pressed:hover:bg-primary-hover aria-pressed:active:bg-primary-pressed",
        warning: "h-11 gap-1.75 px-2.5 text-[15px] [&_svg]:size-4",
        quiet: "h-11 px-3 text-[15px]",
        step: "size-11 [&_svg]:size-4.5",
        handle: "h-11 w-9 text-muted-foreground hover:text-foreground active:text-foreground [&_svg]:size-4.5",
        icon: "size-11 text-muted-foreground hover:text-foreground active:text-foreground [&_svg]:size-4.5",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant,
  size,
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
