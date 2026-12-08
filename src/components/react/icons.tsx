import type { SVGProps } from 'react';

function Base({ strokeWidth = 1.75, children, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      {children}
    </svg>
  );
}

export const ChevronDown = (props: SVGProps<SVGSVGElement>) => (
  <Base className="size-3.5 shrink-0 text-muted" {...props}>
    <path d="m4 6 4 4 4-4" />
  </Base>
);

export const Check = (props: SVGProps<SVGSVGElement>) => (
  <Base className="menu-check" strokeWidth={2} {...props}>
    <path d="m3.5 8.5 3 3 6-7" />
  </Base>
);
