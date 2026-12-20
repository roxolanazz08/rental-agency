// Ілюстрація-обкладинка оголошення (SVG), що не потребує зовнішніх зображень.
const PALETTES = [
  ['#173B6B', '#D9A62E', '#E8EEF6'], ['#2C5F5D', '#E3B04B', '#E6F0EE'],
  ['#4A4E69', '#E0A458', '#ECECF2'], ['#1F4E79', '#F2C14E', '#E3EDF7'],
];

export default function PropertyArt({ id, rooms = 1, type = 'apartment' }) {
  const [wall, accent, sky] = PALETTES[id % PALETTES.length];
  const floors = type === 'house' ? 2 : 4;
  const cols = Math.min(Math.max(rooms, 2), 4);
  const w = type === 'house' ? 150 : 110;
  const x0 = (240 - w) / 2;
  const wins = [];
  for (let r = 0; r < floors; r++)
    for (let c = 0; c < cols; c++)
      wins.push(<rect key={`${r}-${c}`} x={x0 + 14 + c * ((w - 28) / cols)} y={44 + r * (type === 'house' ? 36 : 22)} width={(w - 28) / cols - 8} height={12}
        rx="1.5" fill={(r * 3 + c + id) % 4 === 0 ? accent : '#ffffff'} opacity={(r * 3 + c + id) % 4 === 0 ? 1 : 0.55} />);
  const h = floors * (type === 'house' ? 36 : 22) + 20;
  return (
    <svg viewBox="0 0 240 150" className="property-art" role="img" aria-label="Ілюстрація житла" preserveAspectRatio="xMidYMid slice">
      <rect width="240" height="150" fill={sky} />
      <circle cx="40" cy="30" r="14" fill={accent} opacity="0.85" />
      <rect x="0" y="128" width="240" height="22" fill={wall} opacity="0.18" />
      <rect x={x0} y={128 - h} width={w} height={h} fill={wall} />
      {type === 'house' && <polygon points={`${x0 - 8},${128 - h} ${x0 + w / 2},${128 - h - 26} ${x0 + w + 8},${128 - h}`} fill={accent} />}
      {wins}
      <rect x={120 - 9} y="110" width="18" height="18" rx="2" fill={accent} />
    </svg>
  );
}
