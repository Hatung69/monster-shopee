import { cindercrest } from '../cindercrest.ts';
export interface Quest {
  id: string;
  name: string;
  encounterId: string;
  stars: number;
  objective:
    | { type: 'hunt' | 'capture'; monsterId: string }
    | { type: 'break'; monsterId: string; part: string };
  timeLimit?: number;
  faintLimit?: number;
  requirements: readonly string[];
  rewardTableId?: string;
}

export const questDefinitions: readonly Quest[] = [
  {
    id: 'hunt-cindercrest',
    name: 'Hunt ' + cindercrest.name,
    encounterId: 'verdant-hollow',
    stars: cindercrest.stars,
    objective: { type: 'hunt', monsterId: cindercrest.id },
    requirements: [],
    rewardTableId: 'cinder-hunt',
  },
  {
    id: 'broken-wings',
    name: 'Broken Wings',
    encounterId: 'verdant-hollow',
    stars: cindercrest.stars,
    objective: { type: 'break', monsterId: cindercrest.id, part: 'wings' },
    requirements: ['hunt-cindercrest'],
    faintLimit: 2,
    rewardTableId: 'cinder-wings',
  },
  {
    id: 'against-the-clock',
    name: 'Against the Clock',
    encounterId: 'verdant-hollow',
    stars: cindercrest.stars,
    objective: { type: 'hunt', monsterId: cindercrest.id },
    timeLimit: 300,
    requirements: ['hunt-cindercrest'],
    rewardTableId: 'cinder-speed',
  },
];
