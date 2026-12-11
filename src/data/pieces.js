export const PIECES = [
  {
    id: 'b1_paperclip',
    instanceId: 1,
    slotIndex: 0,
    group: 'wrist',
    title: 'Pavé Paperclip Bracelet',
    shortTitle: 'Paperclip Bracelet',
    description:
      'Elongated architectural links hand-forged in warm yellow gold, alternating mirror-polished surfaces with micro-pavé diamond light.',
    metal: '18k Yellow Gold',
    stones: '1.85 ct Pavé Round Brilliant, F VS1',
    price: 9400,
    thumb: '/assets/thumbs/b1_paperclip.png',
    center: [0.1954, 0.6179],
    zoom: {
      primary: { label: '4K studio macro', focus: [0.16, 0.62], scale: 2.35 },
      alt: { label: 'Three-quarter detail', focus: [0.21, 0.58], scale: 2.85 },
    },
  },
  {
    id: 'b2_gold_bangle',
    instanceId: 2,
    slotIndex: 1,
    group: 'wrist',
    title: 'Collar Solitaire Bangle',
    shortTitle: 'Collar Bangle',
    description:
      'A sculptural oval cuff sculpted to hug the wrist, finished with a single bezel-set solitaire diamond embedded flush into the gold.',
    metal: '18k Yellow Gold',
    stones: '0.28 ct Flush Round Brilliant, E VVS2',
    price: 7600,
    thumb: '/assets/thumbs/b2_gold_bangle.png',
    center: [0.2795, 0.627],
    zoom: {
      primary: { label: '4K studio macro', focus: [0.24, 0.62], scale: 2.35 },
      alt: { label: 'Clasp detail', focus: [0.275, 0.61], scale: 3.1 },
    },
  },
  {
    id: 'b3_pave_bangle',
    instanceId: 3,
    slotIndex: 2,
    group: 'wrist',
    title: 'Pavé Hinged Bangle',
    shortTitle: 'Pavé Bangle',
    description:
      'A continuous ribbon of finely matched round brilliant diamonds set low in rhodium-finished white gold for fluid evening fire.',
    metal: '18k White Gold',
    stones: '3.40 ct Continuous Pavé, E VVS1',
    price: 16200,
    thumb: '/assets/thumbs/b3_pave_bangle.png',
    center: [0.3499, 0.629],
    zoom: {
      primary: { label: '4K studio macro', focus: [0.31, 0.63], scale: 2.4 },
      alt: { label: 'Diamond channel', focus: [0.35, 0.61], scale: 3.2 },
    },
  },
  {
    id: 'r1_thumb_band',
    instanceId: 4,
    slotIndex: 3,
    group: 'rings',
    title: 'Sculpted Dome Band',
    shortTitle: 'Dome Band',
    description:
      'A tactile domed cigar silhouette crafted in solid 18k yellow gold, anchored by a single recessed diamond catching warm skin reflections.',
    metal: '18k Yellow Gold',
    stones: '0.22 ct Flush Round Brilliant, F VVS2',
    price: 3800,
    thumb: '/assets/thumbs/r1_thumb_band.png',
    center: [0.5849, 0.7139],
    zoom: {
      primary: { label: '4K studio macro', focus: [0.55, 0.71], scale: 2.85 },
      alt: { label: 'Profile detail', focus: [0.585, 0.70], scale: 3.55 },
    },
  },
  {
    id: 'r2_index_solitaire',
    instanceId: 5,
    slotIndex: 4,
    group: 'rings',
    title: 'Crown Round Solitaire',
    shortTitle: 'Crown Solitaire',
    description:
      'An airy four-prong gallery elevating a round brilliant diamond clear of a slim rhodium-finished platinum band.',
    metal: '18k White Gold',
    stones: '1.50 ct Round Brilliant, E VVS1',
    price: 11800,
    thumb: '/assets/thumbs/r2_index_solitaire.png',
    center: [0.6487, 0.4191],
    macroImages: {
      primary: {
        label: '4K macro',
        src: '/assets/closeups/r2_primary.webp',
      },
      alt: {
        label: 'Three-quarter macro',
        src: '/assets/closeups/r2_alt.webp',
      },
    },
    zoom: {
      primary: { label: '4K live stack macro', focus: [0.61, 0.43], scale: 2.8 },
      alt: { label: 'Gallery detail', focus: [0.645, 0.41], scale: 3.5 },
    },
  },
  {
    id: 'r3_index_midi',
    instanceId: 6,
    slotIndex: 5,
    group: 'rings',
    title: 'Slim Midi Solitaire',
    shortTitle: 'Midi Solitaire',
    description:
      'A whisper-thin yellow gold band crowned with an understated bezel-set diamond engineered to sit effortlessly above the knuckle.',
    metal: '18k Yellow Gold',
    stones: '0.32 ct Bezel Round Brilliant, F VS1',
    price: 2950,
    thumb: '/assets/thumbs/r3_index_midi.png',
    center: [0.7587, 0.44],
    zoom: {
      primary: { label: '4K studio macro', focus: [0.71, 0.44], scale: 2.85 },
      alt: { label: 'Bezel detail', focus: [0.755, 0.43], scale: 3.6 },
    },
  },
  {
    id: 'r4_middle_pave',
    instanceId: 7,
    slotIndex: 6,
    group: 'rings',
    title: 'Twin Pavé Eternity Band',
    shortTitle: 'Twin Pavé Band',
    description:
      'Dual parallel rows of shared-prong diamonds creating luminous architectural symmetry designed to stack or shine solo.',
    metal: '18k White Gold',
    stones: '1.15 ct Shared-Prong Pavé, E VVS2',
    price: 6400,
    thumb: '/assets/thumbs/r4_middle_pave.png',
    center: [0.6511, 0.5519],
    zoom: {
      primary: { label: '4K studio macro', focus: [0.61, 0.55], scale: 3.0 },
      alt: { label: 'Pavé rows', focus: [0.65, 0.55], scale: 3.8 },
    },
  },
];

export const MATERIAL_NAMES = {
  0: 'Plaster Wall',
  1: 'Travertine',
  2: 'Skin',
  3: 'Fingernail',
  4: '18k Yellow Gold',
  5: '18k White Gold',
  6: 'Diamond',
};

export const MATERIAL_NAMES_NIGHT = {
  0: 'Lounge Backdrop',
  1: 'Mahogany',
  2: 'Skin',
  3: 'Fingernail',
  4: '18k Yellow Gold',
  5: '18k White Gold',
  6: 'Diamond',
};

export function formatPrice(amount) {
  return '$' + amount.toLocaleString('en-US');
}
