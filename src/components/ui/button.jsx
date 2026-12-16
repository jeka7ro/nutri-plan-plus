import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva } from "class-variance-authority";

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-base font-semibold transition-[transform,opacity,background-color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-40 active:scale-[0.97] active:opacity-80 cursor-pointer select-none [&_svg]:pointer-events-none [&_svg]:size-[18px] [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-tint-fill text-white hover:opacity-90",
        destructive:
          "bg-destructive text-white hover:opacity-90",
        success:
          "bg-tint-fill text-white hover:opacity-90",
        outline:
          "bg-fill text-tint-text hover:bg-fill-2",
        secondary:
          "bg-fill text-label hover:bg-fill-2",
        ghost: "text-tint-text font-normal hover:bg-fill",
        link: "text-tint-text font-normal underline-offset-4 hover:underline",
      },
      size: {
        default: "min-h-11 px-5 py-2.5 rounded-full",
        sm: "min-h-11 px-4 text-sm rounded-full",
        lg: "min-h-[50px] px-7 text-base rounded-[14px]",
        icon: "h-11 w-11 rounded-full p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

const Button = React.forwardRef(({ className, variant, size, asChild = false, ...props }, ref) => {
  const Comp = asChild ? Slot : "button"
  return (
    (<Comp
      className={cn(buttonVariants({ variant, size, className }))}
      ref={ref}
      {...props} />)
  );
})
Button.displayName = "Button"

export { Button, buttonVariants }
