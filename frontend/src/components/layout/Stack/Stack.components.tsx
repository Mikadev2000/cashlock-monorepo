import { cn } from "@/lib/utils";
import type { StackItemProps } from "./Stack.shared";

export const StackDivider = ({ style }: StackItemProps) => {
  return <div className="stack__divider" style={style}></div>;
};

export const StackItem = ({
  children,
  className,
  ...restOfProps
}: StackItemProps) => {
  return (
    <div className={cn("stack__item", className)} {...restOfProps}>
      {children}
    </div>
  );
};
