import type { CSSProperties, HTMLAttributes, ReactNode } from "react";

export type StackDirection =
  | "row"
  | "column"
  | "row-reverse"
  | "column-reverse";

export type StackJustifyContent =
  | "baseline"
  | "center"
  | "end"
  | "first baseline"
  | "flex-end"
  | "flex-start"
  | "last baseline"
  | "left"
  | "right"
  | "safe"
  | "space-around"
  | "space-between";

export type StackAlignItems =
  | "flex-start"
  | "center"
  | "flex-end"
  | "stretch"
  | "baseline";

export const DEFAULT_DIVIDER_MARGIN = 0;

export const VERTICAL_DIRECTIONS: StackDirection[] = [
  "column",
  "column-reverse",
];

export type StackProps = {
  /**
   * Specify custom class name on root level
   */
  className?: string;
  /**
   * Specify text to display
   */
  children: ReactNode;
  /**
   * Maps to flex-direction CSS property. Defaults to "row".
   */
  direction?: StackDirection;
  /**
   * Maps to flex justify-content CSS property.
   */
  justifyContent?: StackJustifyContent;
  /**
   * Maps to flex align-items CSS property.
   */
  alignItems?: StackAlignItems;
  /**
   * Maps to gap CSS property. A number is px; a string can be a token, e.g. "var(--cl-size-space-3)".
   */
  gap?: number | string;
  /**
   * Add borders between the children (StackItem instances)
   */
  hasDividers?: boolean;
  /**
   * Vertical or horizontal margins to be applied to the dividers (in px)
   */
  dividerMargin?: number;
} & HTMLAttributes<HTMLDivElement>;

export type StackItemProps = {
  /**
   * Specify custom class name on root level
   */
  className?: string;
  /**
   * CSS properties
   */
  style?: CSSProperties;
} & HTMLAttributes<HTMLDivElement>;
