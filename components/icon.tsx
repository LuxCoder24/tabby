const paths = {
  home: 'M4 11 L5 4 L9.5 7 H14.5 L19 4 L20 11 V17 Q20 20 17 20 H7 Q4 20 4 17 Z M9.5 13.5 V14 M14.5 13.5 V14',
  receipt: 'M6 3 H18 V21 L15 19 L12 21 L9 19 L6 21 Z M9.5 8 H14.5 M9.5 12 H14.5',
  friends: 'M12.5 8.5 A3.5 3.5 0 1 1 5.5 8.5 A3.5 3.5 0 1 1 12.5 8.5 Z M2.5 20 Q2.5 14.5 9 14.5 Q15.5 14.5 15.5 20 M15.5 5.2 A3.5 3.5 0 0 1 15.5 11.8 M18 14.9 Q21.5 16 21.5 20',
  swap: 'M4 8.5 H19 M15 4.5 L19 8.5 L15 12.5 M20 15.5 H5 M9 11.5 L5 15.5 L9 19.5',
  plus: 'M12 5 V19 M5 12 H19',
  close: 'M6 6 L18 18 M18 6 L6 18',
  search: 'M17.5 11 A6.5 6.5 0 1 1 4.5 11 A6.5 6.5 0 1 1 17.5 11 Z M16 16 L20.5 20.5',
  refresh: 'M20 12 A8 8 0 1 1 17.5 6.2 M20 3.5 V8 H15.5',
  check: 'M5 12.5 L10 17.5 L19 7',
  arrow: 'M3 12 H20 M14 6 L20 12 L14 18',
};

export default function Icon({ name, size = 22 }: { name: keyof typeof paths; size?: number }) {
  return <svg className="tb-icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;
}

export function PawPlus() {
  return <svg viewBox="0 0 74 80" aria-hidden="true">
    <g fill="var(--tb-orange)">
      {[[11, 27, -24], [27, 12, -8], [47, 12, 8], [63, 27, 24]].map(([x, y, turn]) =>
        <ellipse key={x} cx={x} cy={y} rx="7.5" ry="9.5" transform={`rotate(${turn} ${x} ${y})`} />)}
      <path d="M37,25 C54,25 66,44 65,57 C64,72 50,73 37,73 C24,73 10,72 9,57 C8,44 20,25 37,25 Z" />
    </g>
    <path d="M37,40 V62 M26,51 H48" stroke="var(--tb-ink)" strokeWidth="4.5" strokeLinecap="round" />
  </svg>;
}
