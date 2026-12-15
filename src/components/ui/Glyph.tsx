const paths = {
  search: 'm20 20-5-5M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0',
  next: 'm9 5 7 7-7 7',
  down: 'm6 9 6 6 6-6',
  close: 'm6 6 12 12M18 6 6 18',
  bookmark: 'M6 4h12v17l-6-4-6 4z',
  home: 'm3 10 9-7 9 7M5 9v11h14V9M10 20v-6h4v6',
  calendar: 'M5 5h14v15H5zM8 3v4m8-4v4M5 10h14',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0m-9-5v5l3 2',
  scan: 'M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5M7 8v8m3-8v8m4-8v8m3-8v8',
  pencil: 'm4 16 11-11 4 4L8 20l-5 1zM13 7l4 4',
  plus: 'M12 5v14M5 12h14',
  bag: 'M5 8h14l1 13H4zM9 9V6a3 3 0 0 1 6 0v3',
  filter: 'M3 7h7m4 0h7M3 17h11m4 0h3M10 4v6m6 4v6',
  box: 'm3 7 9-4 9 4v11l-9 4-9-4zm0 0 9 4 9-4M12 11v11',
  pin: 'M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 0 1 14 0m-5 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  check: 'm4 12 5 5L20 6',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  light: 'M13 2 4 14h7l-1 8 9-12h-7z',
  camera:
    'M4 8h3l2-3h6l2 3h3v11H4zM15.5 13.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0',
  help: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01',
};
export function Glyph({
  name,
  size = 20,
}: {
  name: keyof typeof paths;
  size?: number;
}) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={name === 'more' ? 3.8 : 1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
