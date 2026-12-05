import {
  RuleRegistry,
  instance as ruleRegistryInstances,
} from '@civ-clone/core-rule/RuleRegistry';
import {
  Engine,
  instance as engineInstance,
} from '@civ-clone/core-engine/Engine';
import {
  LandMassRegistry,
  instance as landMassRegistryInstance,
} from '@civ-clone/core-world/LandMassRegistry';
import Effect from '@civ-clone/core-rule/Effect';
import Start from '@civ-clone/core-engine/Rules/Start';
import {
  civ5EarthGeneratorId,
  earthGeneratorIds,
  isEarthGeneratorId,
} from '@civ-clone/civ1-earth-generator/EarthMap';
import startWorld from '@civ-clone/base-world-start/lib/startWorld';

export const getRules = (
  ruleRegistry: RuleRegistry = ruleRegistryInstances,
  engine: Engine = engineInstance,
  landMassRegistry: LandMassRegistry = landMassRegistryInstance
): Start[] => [
  new Start(
    new Effect((): void => {
      startWorld(ruleRegistry, engine, {
        landMassRegistry,
        // The grid the world is laid out on, unless the `topologyId` option names one of core-world's `topologyIds`.
        defaults: {
          topologyId: 'square',
          height: 100,
          width: 160,
          landCoverage: 0.4,
          landSize: 0.2,
          maxIterations: 20,
        },
        check: (topologyId: string): void => {
          const earth = engine.option('earth', false);

          // A string names which Earth, as its world records it (`World#generatorId()`).
          if (
            typeof earth === 'string' &&
            earth !== '' &&
            !isEarthGeneratorId(earth)
          ) {
            throw new Error(
              `start: the 'earth' option '${earth}' isn't one of the Earths (${earthGeneratorIds
                .map((id) => `'${id}'`)
                .join(', ')}).`
            );
          }

          const // Civilization's Earth is on the square and hexagonal grids, Civilization V's on the hexagonal only.
            grids =
              earth === civ5EarthGeneratorId
                ? ['hex-odd-r']
                : ['square', 'hex-odd-r'];

          if (earth && !grids.includes(topologyId)) {
            throw new Error(
              `start: the 'earth' option ${
                earth === civ5EarthGeneratorId ? `'${earth}' ` : ''
              }is only available on the ${grids
                .map((id) => `'${id}'`)
                .join(' and ')} grid${
                grids.length > 1 ? 's' : ''
              }, but 'topologyId' is '${topologyId}'.`
            );
          }
        },
      });
    })
  ),
];

export default getRules;
