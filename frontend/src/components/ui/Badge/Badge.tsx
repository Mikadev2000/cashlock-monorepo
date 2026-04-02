import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cn } from "@/lib/utils"
import './Badge.scss'

type BadgeVariant = 'default' | 'secondary' | 'destructive' | 'outline' | 'ghost' | 'link'

function Badge({
  className,
  variant = 'default',
  render,
  ...props
}: useRender.ComponentProps<"span"> & { variant?: BadgeVariant }) {
  return useRender({
    defaultTagName: "span",
    props: mergeProps<"span">(
      { className: cn('badge', variant !== 'default' && `badge--${variant}`, className) },
      props,
    ),
    render,
    state: { slot: "badge", variant },
  })
}

export { Badge }
export type { BadgeVariant }
