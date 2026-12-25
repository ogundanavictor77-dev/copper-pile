export function TitleArt() {
  const crate = (x: number, y: number, w: number, tone: string) => <g key={x + ":" + y}>
    <path d={"M" + x + " " + y + "h" + w + "l12-12h-" + w + "z"} fill="#f2c98a" stroke="#4a2a12" strokeWidth="3" strokeLinejoin="round" />
    <path d={"M" + (x + w) + " " + y + "l12-12v34l-12 12z"} fill="#a8682e" stroke="#4a2a12" strokeWidth="3" strokeLinejoin="round" />
    <rect x={x} y={y} width={w} height="34" fill={tone} stroke="#4a2a12" strokeWidth="3" />
    <path d={"M" + (x + 6) + " " + (y + 11) + "h" + (w - 12) + "M" + (x + 6) + " " + (y + 23) + "h" + (w - 12)} stroke="#4a2a12" strokeOpacity=".35" strokeWidth="2" />
  </g>;
  return <svg viewBox="0 0 320 260" role="img" aria-label="">
    <path d="M30 120h260l-20-40H50z" fill="var(--signal)" />
    {Array.from({ length: 7 }, (_, i) => <path key={i} d={"M" + (50 + i * 32) + " 80h16l-4 40h-24z"} fill="#fff5e6" opacity=".9" />)}
    <path d="M40 120v130M280 120v130" stroke="#4a2a12" strokeWidth="6" />
    {crate(100, 214, 120, "#d9a05b")}
    {crate(104, 180, 112, "#e3b06b")}
    {crate(110, 146, 102, "#d9a05b")}
    <path d="M200 0v70" stroke="#2b2b3a" strokeWidth="3" />
    <path d="M192 70h16l-8 10z" fill="#2b2b3a" />
    {crate(150, 84, 100, "#e3b06b")}
  </svg>;
}
