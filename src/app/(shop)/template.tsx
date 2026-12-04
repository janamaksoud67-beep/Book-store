/** Re-mounts on every navigation → each screen slides in like an app screen. */
export default function ShopTemplate({ children }: { children: React.ReactNode }) {
  return <div className="screen-enter">{children}</div>;
}
