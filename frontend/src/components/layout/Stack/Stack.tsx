import { Children } from "react";
import { cn } from "@/lib/utils";
import { StackDivider } from "./Stack.components";
import {
  DEFAULT_DIVIDER_MARGIN,
  VERTICAL_DIRECTIONS,
  type StackProps,
} from "./Stack.shared";
import "./Stack.scss";

export const Stack = ({
  children,
  className,
  direction = "row",
  justifyContent,
  alignItems,
  gap,
  hasDividers = false,
  dividerMargin,
  style,
  ...restOfProps
}: StackProps) => {
  const childrenArr = Children.toArray(children);
  const isVertical = VERTICAL_DIRECTIONS.includes(direction);
  const horizontalMargin =
    hasDividers && isVertical ? dividerMargin : DEFAULT_DIVIDER_MARGIN;
  const verticalMargin =
    hasDividers && !isVertical ? dividerMargin : DEFAULT_DIVIDER_MARGIN;

  const content = hasDividers
    ? childrenArr.flatMap((child, i) =>
        i === childrenArr.length - 1
          ? [child]
          : [
              child,
              <StackDivider
                key={`stack-divider-${i}`}
                style={{
                  marginTop: verticalMargin,
                  marginBottom: verticalMargin,
                  marginLeft: horizontalMargin,
                  marginRight: horizontalMargin,
                }}
              />,
            ]
      )
    : childrenArr;

  return (
    <div
      className={cn("stack", direction && `stack--${direction}`, className)}
      style={{
        justifyContent,
        alignItems,
        gap,
        ...style,
      }}
      {...restOfProps}
    >
      {content}
    </div>
  );
};
