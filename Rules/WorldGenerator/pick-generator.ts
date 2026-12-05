import {
  Engine,
  instance as engineInstance,
} from '@civ-clone/core-engine/Engine';
import {
  GeneratorRegistry,
  instance as generatorRegistryInstance,
} from '@civ-clone/core-world-generator/GeneratorRegistry';
import Earth, {
  Civ5Earth,
  civ5EarthGeneratorId,
} from '@civ-clone/civ1-earth-generator/Earth';
import Effect from '@civ-clone/core-rule/Effect';
import PickGenerator from '@civ-clone/core-world-generator/Rules/PickGenerator';
import pickGenerator from '@civ-clone/base-world-start/lib/pickGenerator';
import { instance as rngInstance } from '@civ-clone/core-random';

export const getRules: (
  generatorRegistry?: GeneratorRegistry,
  engine?: Engine,
  randomNumberGenerator?: () => number
) => PickGenerator[] = (
  generatorRegistry: GeneratorRegistry = generatorRegistryInstance,
  engine: Engine = engineInstance,
  randomNumberGenerator: () => number = rngInstance
): PickGenerator[] => [
  new PickGenerator(
    new Effect(() => {
      const earth = engine.option('earth', false);

      // `earth` is `true` (or `'earth'`) for Civilization's Earth, or `'earth-civ5'` for Civilization V's.
      if (earth === civ5EarthGeneratorId) {
        return Civ5Earth;
      }

      if (earth) {
        return Earth;
      }

      return pickGenerator(generatorRegistry, randomNumberGenerator);
    })
  ),
];

export default getRules;
