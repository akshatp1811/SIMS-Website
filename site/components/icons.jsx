/** Line icons on a 24 by 24 grid. The names of content icons match the options in shared/schema.js. */
const icons = {
  search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></>, menu: <path d="M3 7h18M3 12h18M3 17h18" />, close: <path d="m5 5 14 14M19 5 5 19" />, chevron: <path d="m6 9 6 6 6-6" />, arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  phone: <path d="M5 3h4l2 5-2.5 1.8a13 13 0 0 0 5.7 5.7L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z" />, mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7.5 8 5.5 8-5.5" /></>, pin: <><path d="M12 21s-7-6-7-11.500a7 7 0 0 1 14 0C19 15 12 21 12 21z" /><circle cx="12" cy="9.500" r="2.500" /></>,
  play: <path d="M8 5v14l11-7z" fill="currentColor" stroke="none" />, check: <><circle cx="12" cy="12" r="9" /><path d="m8.300 12.300 2.500 2.500 4.900-5.200" /></>, quote: <path d="M4 7h6v6c0 2.500-1.500 4-4 4.500v-2c1-.4 1.600-1.200 1.600-2.500H4zM14 7h6v6c0 2.500-1.500 4-4 4.500v-2c1-.4 1.600-1.200 1.600-2.500H14z" fill="currentColor" stroke="none" />,
  heart: <><path d="M12 20s-8.500-4.700-8.500-10.800A4.600 4.600 0 0 1 12 6.900a4.600 4.600 0 0 1 8.500 2.300C20.500 15.300 12 20 12 20z" /><path d="M7 12h2.700l1.500-2.700 2 4.700 1.200-2H17" /></>,
  bone: <path d="M17 10c.7-.7 1.690 0 2.500 0a2.500 2.500 0 1 0 0-5 .5.5 0 0 1-.5-.5 2.500 2.500 0 1 0-5 0c0 .81.7 1.800 0 2.500l-7 7c-.7.7-1.690 0-2.500 0a2.500 2.500 0 0 0 0 5c.28 0 .5.22.5.5a2.500 2.500 0 1 0 5 0c0-.81-.7-1.800 0-2.500Z" />,
  brain: <><path d="M12 5.200A3 3 0 0 0 6.600 6 3.400 3.400 0 0 0 4.500 11a3.600 3.600 0 0 0 1 5.600A3.400 3.400 0 0 0 12 18z" /><path d="M12 5.200A3 3 0 0 1 17.400 6a3.400 3.400 0 0 1 2.100 5 3.600 3.600 0 0 1-1 5.600A3.400 3.400 0 0 1 12 18zM8 11.500h1.500M14.500 11.500H16" /></>,
  child: <><circle cx="12" cy="12" r="8.500" /><path d="M8.500 14.200a4.400 4.400 0 0 0 7 0M9 10h.01M15 10h.01M12 3.500c1.500.3 2 1.700 1 2.500" /></>,
  stomach: <path d="M9 3v5a4 4 0 0 1-1 2.700A6 6 0 0 0 6.500 15v5M13 3v3.500C13 7.500 13.800 8 15 8a4.500 4.500 0 0 1 4.500 4.600c0 4-3 6.900-6.800 6.900-1.500 0-2.400-.6-2.700.5" />,
  shield: <path d="m12 3 7 2.500V11c0 4.600-3 8-7 10-4-2-7-5.400-7-10V5.500zM12 8.500v6M9 11.500h6" />,
  kidney: <path d="M9.500 5C6.500 4 4 6.800 4 10.500S6 18 8.300 18c2 0 2.400-1.800 1.700-3.400-.7-1.500-.7-2.600 0-4 1-2.100 1.300-4.900-.5-5.600zM14.500 5c3-1 5.500 1.800 5.500 5.500S18 18 15.700 18c-2 0-2.400-1.800-1.700-3.400.7-1.500.7-2.600 0-4-1-2.100-1.300-4.900.5-5.600z" />,
  stethoscope: <><path d="M6.500 3.500H5v4.500a4.500 4.500 0 0 0 9 0V3.500h-1.500M9.500 12.500V16a4.800 4.800 0 0 0 9.500 0v-2.500" /><circle cx="19" cy="11.500" r="2" /></>,
  scan: <><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3" /><circle cx="12" cy="12" r="3.500" /></>,
  emergency: <path d="M12 4v16M5 8l14 8M19 8 5 16" strokeWidth="3" />, mother: <><circle cx="12" cy="8.500" r="5" /><path d="M12 13.500V21M9 17.500h6" /></>,
  robot: <><path d="M5 20h10M10 20v-4L6.500 11 10 6.500 15 5M15 5l3.500-1.500M15 5l2.500 3" /><circle cx="6.500" cy="11" r="1.300" /><circle cx="10" cy="6.500" r="1.300" /></>,
  microscope: <path d="M5 20h14M8 16h5M7 6l3-1.700 3.700 6.500-3 1.700zM8 3.800l1-.6M13 7a6.600 6.600 0 0 1 2 13" />, records: <><ellipse cx="12" cy="6" rx="7" ry="2.800" /><path d="M5 6v12c0 1.500 3.100 2.800 7 2.800s7-1.300 7-2.800V6M5 12c0 1.500 3.100 2.800 7 2.800s7-1.300 7-2.800" /></>,
  users: <><circle cx="9" cy="8" r="3.500" /><path d="M2.500 20c0-3.800 2.800-6 6.500-6s6.500 2.200 6.500 6M16 4.800a3.500 3.500 0 0 1 0 6.400M18 14.500c2.200.8 3.500 2.700 3.500 5.500" /></>, calendar: <><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M8 3v4M16 3v4" /></>
};
export const Icon = ({ name, size = 20 }) => icons[name] ? <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[name]}</svg> : null;
/** Icon on a small tinted square. */
export const IconTile = ({ name, tone = 'mint' }) => icons[name] ? <span className={`tile tile-${tone}`}><Icon name={name} size={24} /></span> : null;
