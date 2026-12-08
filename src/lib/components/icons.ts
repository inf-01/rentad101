/**
 * Registro de iconos SVG dibujados a mano (trazo, 24×24).
 *
 * Se mantienen como marcado estático para que `Icon.svelte` pueda inyectarlo
 * sin dependencias externas ni fuentes de íconos.
 */
export const ICON_PATHS = {
	file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
	upload: '<path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
	trash: '<path d="M4 7h16"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
	check: '<path d="m5 13 4 4L19 7"/>',
	checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
	pencil: '<path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3z"/><path d="m13.5 6.5 3 3"/>',
	search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>',
	close: '<path d="M6 6 18 18"/><path d="M18 6 6 18"/>',
	menu: '<path d="M4 7h16"/><path d="M4 12h16"/><path d="M4 17h16"/>',
	alertTriangle: '<path d="M12 4.5 2.8 20h18.4L12 4.5z"/><path d="M12 10v4"/><path d="M12 17h.01"/>',
	alertCircle: '<circle cx="12" cy="12" r="9"/><path d="M12 8v5"/><path d="M12 16h.01"/>',
	info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/>',
	download: '<path d="M12 4v11"/><path d="m7 10 5 5 5-5"/><path d="M4 18v1a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-1"/>',
	chevronDown: '<path d="m6 9 6 6 6-6"/>',
	chevronLeft: '<path d="m14 6-6 6 6 6"/>',
	chevronRight: '<path d="m10 6 6 6-6 6"/>',
	arrowLeft: '<path d="M19 12H5"/><path d="m11 6-6 6 6 6"/>',
	arrowRight: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
	sort: '<path d="M8 4v16"/><path d="m4 8 4-4 4 4"/><path d="M16 20V4"/><path d="m12 16 4 4 4-4"/>',
	refresh: '<path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4v5h-5"/>',
	filter: '<path d="M4 5h16l-6.5 7.5V19l-3 1.5v-8L4 5z"/>',
	user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>',
	users:
		'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
	spreadsheet:
		'<rect x="4" y="4" width="16" height="16" rx="1.5"/><path d="M4 10h16"/><path d="M10 4v16"/>',
	pdf: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M8.5 13.5h7"/><path d="M8.5 16.5h4"/>',
	scale: '<path d="M12 4v16"/><path d="M6 8h12"/><path d="m4 16 2.5-6 2.5 6a2.5 2.5 0 0 1-5 0z"/><path d="m15 16 2.5-6 2.5 6a2.5 2.5 0 0 1-5 0z"/>',
	logo: '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H18a2 2 0 0 1 2 2v13.5A1.5 1.5 0 0 1 18.5 21H6a2 2 0 0 1-2-2V5.5z"/><path d="M8 8h8"/><path d="M8 12h8"/><path d="M8 16h5"/>',
	eye: '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
	eyeOff:
		'<path d="M10.6 6.2A9.8 9.8 0 0 1 12 6c6.4 0 10 6 10 6a17.6 17.6 0 0 1-3.3 4.1"/><path d="M6.4 6.5A17.4 17.4 0 0 0 2 12s3.6 6 10 6a9.8 9.8 0 0 0 4.1-.9"/><path d="m3 3 18 18"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
	lock: '<rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5"/>',
	calculator:
		'<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M8 7h8"/><path d="M8 11h.01"/><path d="M12 11h.01"/><path d="M16 11h.01"/><path d="M8 15h.01"/><path d="M12 15h.01"/><path d="M16 15h.01"/><path d="M8 18h4"/>',
	coins: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v5c0 1.7 3.1 3 7 3s7-1.3 7-3V6"/><path d="M5 11v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5"/>',
	building:
		'<path d="M4 21V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16"/><path d="M15 9h4a1 1 0 0 1 1 1v11"/><path d="M2 21h20"/><path d="M8 8h3"/><path d="M8 12h3"/><path d="M8 16h3"/>',
	percent: '<path d="m6 18 12-12"/><circle cx="7.5" cy="7.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/>',
	save: '<path d="M5 3h11l3 3v15H5z"/><path d="M8 3v5h7V3"/><path d="M8 21v-7h8v7"/>'
} as const;

export type IconName = keyof typeof ICON_PATHS;
