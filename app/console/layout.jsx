// Owner-only route: no public metadata — robots noindex only.
export const metadata = {
  robots: { index: false, follow: false },
};

export default function SeoLayout({ children }) {
  return children;
}
