import { useId } from 'react'

interface SparklesIconProps {
  size?: number
}

export function SparklesIcon({ size = 16 }: Readonly<SparklesIconProps>) {
  // Unique per instance so several icons on one page don't share a gradient id.
  // useId() can contain characters like ":" or "«»" that break url(#…), so strip them.
  const gradientId = `sparkle-grad-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const fill = `url(#${gradientId})`

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient
          id={gradientId}
          x1="0"
          y1="0"
          x2="0"
          y2="16"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFCDDA" />
          <stop offset="50%" stopColor="#9D57E8" />
          <stop offset="100%" stopColor="#6022E4" />
        </linearGradient>
      </defs>
      <path
        d="M8.56831 5.43122C7.54645 4.40905 6.84702 2.62409 6.49992 1C6.15228 2.62442 5.4536 4.40976 4.43136 5.43192C3.4095 6.45338 1.62387 7.15276 0 7.50054C1.62453 7.84762 3.40983 8.54658 4.43169 9.56879C5.45355 10.5906 6.15298 12.3759 6.50062 14C6.84772 12.3756 7.54694 10.5902 8.56864 9.56808C9.5905 8.54629 11.3761 7.84724 13 7.49946C11.3758 7.15238 9.59054 6.45305 8.56831 5.43122Z"
        fill={fill}
      />
      <path
        d="M14.2955 1.70431C13.9025 1.31117 13.6335 0.624649 13.5 0C13.3663 0.624777 13.0975 1.31144 12.7044 1.70458C12.3113 2.09745 11.6246 2.36644 11 2.50021C11.6248 2.6337 12.3115 2.90253 12.7045 3.29569C13.0975 3.68868 13.3665 4.37535 13.5002 5C13.6337 4.37522 13.9027 3.68856 14.2956 3.29542C14.6887 2.90242 15.3754 2.63355 16 2.49979C15.3753 2.3663 14.6887 2.09733 14.2955 1.70431Z"
        fill={fill}
      />
      <path
        d="M13.6137 11.386C13.0635 10.8356 12.6869 9.87451 12.5 9C12.3128 9.87469 11.9366 10.836 11.3861 11.3864C10.8359 11.9364 9.87439 12.313 9 12.5003C9.87475 12.6872 10.8361 13.0635 11.3863 13.614C11.9365 14.1642 12.3131 15.1255 12.5003 16C12.6872 15.1253 13.0637 14.164 13.6139 13.6136C14.1641 13.0634 15.1256 12.687 16 12.4997C15.1255 12.3128 14.1641 11.9363 13.6137 11.386Z"
        fill={fill}
      />
    </svg>
  )
}
