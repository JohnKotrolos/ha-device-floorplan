import { dfT } from "./../i18n/i18n.js";
/** The name DF gives a door or window: its rooms, its kind and a number when a room has several, in the language of who
 *  looks. `not`: a room left out, where the place already says it. */
const dfOpName = (rooms, kind, no, not = null) => {
  const l = rooms.filter((r) => r && r !== not), n = no ? ` ${no}` : "";
  return l.length ? dfT(`op.nmr_${kind}`, { room: l.join(" ↔ "), n }) : dfT(`op.nm_${kind}`, { n });
};
/* TX-1 (UI rule 31, John 11 Dec 18:49): the name as a logo, wherever it is a title or header (the Floorplan Editor's
 * header, Settings & tools, What's New, the upgrade dialog, the card editor): a heavier D and F (.dfname). Never typed. */
const dfName = () => `<span class="dfname"><b>D</b>evice <b>F</b>loorplan</span>`;

export { dfName };

export { dfOpName };
