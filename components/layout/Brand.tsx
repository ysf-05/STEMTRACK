import { AppLink as Link } from '@/components/shared/AppLink';
export function Brand() {
  return (
    <Link className="brand" href="/">
      <svg
        viewBox="0 0 38 32"
        width="36"
        height="32"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M2 25h6c8 0 9-18 18-18h10M2 19h5c6 0 8-17 18-17h11M2 30h8c10 0 10-18 18-18h8"
          stroke="currentColor"
          strokeWidth="3.6"
          strokeLinecap="round"
        />
      </svg>
      STEMTRACK
    </Link>
  );
}
