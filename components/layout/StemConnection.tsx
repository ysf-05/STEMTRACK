/** Decorative shared lattice; no timers, interaction, or accessibility-tree noise. */
export function StemConnection() {
  return (
    <div className="stem-connection" aria-hidden="true">
      <svg viewBox="0 0 800 40" preserveAspectRatio="xMidYMid meet" focusable="false">
        <path className="stem-connection__links" d="M0 30H160L205 10H300L350 30H470L515 10H610L660 30H800 M160 30H350 M205 10L255 30L300 10 M470 30H660 M515 10L565 30L610 10" />
        <g className="stem-connection__nodes">
          {[[160,30],[205,10],[255,30],[300,10],[350,30],[470,30],[515,10],[565,30],[610,10],[660,30]].map(([cx,cy]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="2.5" />)}
        </g>
        <circle className="stem-connection__signal" r="2.5" />
        <circle className="stem-connection__signal stem-connection__signal--second" r="2" />
      </svg>
    </div>
  );
}
