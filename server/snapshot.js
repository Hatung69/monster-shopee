// Remote Hunters need visible pose and HUD data. Only the owner predicts from the full state.
const visibleHunterFields = [
  'id',
  'weapon',
  'hp',
  'x',
  'y',
  'f',
  'action',
  'at',
  'duration',
  'charge',
  'combo',
  'demon',
  'glint',
  'heavy',
  'inv',
  'level',
  'pre',
  'ls',
  'moving',
  'rollF',
  'scarf',
  'sheathed',
  'spirit',
  'sprinting',
  'st',
  'stepPhase',
  'swat',
  'vx',
  'vy',
  'ward',
  'aimUp',
  'aimAngle',
  'struck',
  'aimDown',
];

function snapshotForHunter(packet, id) {
  return {
    ...packet,
    inputAcks: { [id]: packet.inputAcks?.[id] },
    view: {
      ...packet.view,
      hunters: packet.view.hunters.map((hunter) =>
        hunter.id === id
          ? hunter
          : Object.fromEntries(
              visibleHunterFields
                .filter((field) => hunter[field] !== undefined)
                .map((field) => [field, hunter[field]]),
            ),
      ),
    },
  };
}

export { snapshotForHunter };
