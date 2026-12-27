import { expect, it } from 'vitest';
import { everyoneSends, sixteenToOne } from '../../src/data/scenarios';
import { trafficPattern } from '../support';

it('the lesson uses the same traffic as the research files', () => {
  expect(everyoneSends).toEqual(trafficPattern('perm', 4));
  expect(sixteenToOne).toEqual(trafficPattern('incast', 4));
});
