import { Desert, Grassland, Ocean, Plains } from '../Terrains';
import { Horse, Shield } from '../TerrainFeatures';
import LandMassRegistry from '@civ-clone/core-world/LandMassRegistry';
import Loader from '@civ-clone/simple-world-generator/tests/lib/Loader';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import Terrain from '@civ-clone/core-terrain/Terrain';
import TerrainFeature from '@civ-clone/core-terrain-feature/TerrainFeature';
import TerrainFeatureRegistry from '@civ-clone/core-terrain-feature/TerrainFeatureRegistry';
import World from '@civ-clone/core-world/World';
import { expect } from 'chai';
import siteValue from '../lib/siteValue';

// civ-clone/web-renderer#289: v474.05's `score_sites` (civd `WORLDGEN.C` ~438), on a 9 × 9 world, at its centre.
const valueOf = async (
  square: (x: number, y: number) => [Terrain, ...TerrainFeature[]]
): Promise<number> => {
  const terrainFeatureRegistry = new TerrainFeatureRegistry(),
    world = await new World(
      new Loader(
        9,
        9,
        Array.from({ length: 81 }, (_, i) => square(i % 9, Math.floor(i / 9))),
        terrainFeatureRegistry
      ),
      new RuleRegistry(),
      new LandMassRegistry()
    ).build();

  return siteValue(world.get(4, 4), terrainFeatureRegistry);
};

const withShield = (): [Terrain, ...TerrainFeature[]] => {
  const terrain = new Grassland();

  return [terrain, new Shield(terrain)];
};

describe('siteValue', (): void => {
  it('scores Grassland all round 15: 21 squares of 8, the 9 nearest twice and the centre four times, less 16 for no shield', async (): Promise<void> => {
    // 32 + 8 × 16 + 12 × 8 = 256; 256 - 16 - 120 = 120; 120 / 8 = 15; 15 / 2 + 8 = 15.
    expect(await valueOf(() => [new Grassland()])).to.equal(15);
  });

  it('scores Plains all round 14, with no penalty at the centre', async (): Promise<void> => {
    // 7 × (4 + 16 + 12) = 224; 224 - 120 = 104; 104 / 8 = 13; 13 / 2 + 8 = 14.
    expect(await valueOf(() => [new Plains()])).to.equal(14);
  });

  it('scores Grassland in the Ocean 10, and 11 with a shield on it', async (): Promise<void> => {
    // 32 + 8 × 10 + 12 × 5 = 172; 172 - 16 - 120 = 36; 36 / 8 = 4; 4 / 2 + 8 = 10.
    expect(
      await valueOf((x, y) =>
        x === 4 && y === 4 ? [new Grassland()] : [new Ocean()]
      )
    ).to.equal(10);
    // (8 + 2) × 4 + 140 = 180, with no penalty: 180 - 120 = 60; 60 / 8 = 7; 7 / 2 + 8 = 11.
    expect(
      await valueOf((x, y) =>
        x === 4 && y === 4 ? withShield() : [new Ocean()]
      )
    ).to.equal(11);
  });

  it('scores a special by its own weight', async (): Promise<void> => {
    // Plains, 7, in the Ocean: 28 + 140 = 168; 48 / 8 = 6; 6 / 2 + 8 = 11. With Horses, 11: 44 + 140 = 184; 64 / 8
    //  = 8; 8 / 2 + 8 = 12.
    expect(
      await valueOf((x, y) =>
        x === 4 && y === 4 ? [new Plains()] : [new Ocean()]
      )
    ).to.equal(11);
    expect(
      await valueOf((x, y) => {
        if (x === 4 && y === 4) {
          const terrain = new Plains();

          return [terrain, new Horse(terrain)];
        }

        return [new Ocean()];
      })
    ).to.equal(12);
  });

  it('scores at least 8 on Grassland, Plains or River, and 0 on anything else', async (): Promise<void> => {
    expect(await valueOf(() => [new Ocean()])).to.equal(0);
    expect(await valueOf(() => [new Desert()])).to.equal(0);
    expect(
      await valueOf((x, y) =>
        x === 4 && y === 4 ? [new Grassland()] : [new Desert()]
      )
    ).to.equal(8);
  });
});
