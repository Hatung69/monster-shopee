import { armorPieces } from '../armor.ts';
export interface Recipe {
  id: string;
  station: 'smithy';
  output: { type: 'weapon' | 'armor' | 'item'; id: string };
  upgradeFrom?: string;
  cost: number;
  materials: readonly { id: string; quantity: number }[];
}
export const recipeDefinitions: readonly Recipe[] = [
  {
    id: 'forge-cinder',
    station: 'smithy',
    cost: 400,
    materials: [{ id: 'cinder-scale', quantity: 3 }],
    output: { type: 'weapon', id: 'variant-cinder' },
  },
  {
    id: 'upgrade-cinder',
    station: 'smithy',
    upgradeFrom: 'variant-cinder',
    cost: 600,
    materials: [
      { id: 'cinder-scale', quantity: 4 },
      { id: 'cinder-wing', quantity: 1 },
    ],
    output: { type: 'weapon', id: 'variant-cinder-ii' },
  },
  ...armorPieces.map(
    (piece): Recipe => ({
      id: 'forge-' + piece.id,
      station: 'smithy',
      cost: piece.tier === 1 ? 150 : 250,
      materials:
        piece.tier === 1
          ? [{ id: 'cinder-scale', quantity: 1 }]
          : [
              { id: 'cinder-scale', quantity: 2 },
              { id: 'cinder-wing', quantity: 1 },
            ],
      upgradeFrom: piece.parent,
      output: { type: 'armor', id: piece.id },
    }),
  ),
];
