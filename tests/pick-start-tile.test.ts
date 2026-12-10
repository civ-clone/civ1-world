import { Desert, Grassland, Ocean } from '../Terrains';
import GoodyHut from '@civ-clone/core-goody-hut/GoodyHut';
import GoodyHutRegistry from '@civ-clone/core-goody-hut/GoodyHutRegistry';
import siteValue from '../lib/siteValue';
import Earth, { Civ5Earth } from '@civ-clone/civ1-earth-generator/Earth';
import EarthStartTile from '@civ-clone/civ1-earth-generator/EarthStartTile';
import EarthStartTileRegistry from '@civ-clone/civ1-earth-generator/EarthStartTileRegistry';
import Engine from '@civ-clone/core-engine/Engine';
import LandMassRegistry from '@civ-clone/core-world/LandMassRegistry';
import Loader from '@civ-clone/simple-world-generator/tests/lib/Loader';
import Player from '@civ-clone/core-player/Player';
import PickStartTile from '@civ-clone/core-world-generator/Rules/PickStartTile';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import StartTileAllowed from '@civ-clone/core-world-generator/Rules/StartTileAllowed';
import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import Terrain from '@civ-clone/core-terrain/Terrain';
import TerrainFeatureRegistry from '@civ-clone/core-terrain-feature/TerrainFeatureRegistry';
import Tile from '@civ-clone/core-world/Tile';
import World from '@civ-clone/core-world/World';
import civ1Distance from '../lib/civ1Distance';
import { expect } from 'chai';
import isEarth from '../lib/earth';
import pickStartTile, {
  pickSite,
  pickStartTile as pickStartTileOn,
} from '../Rules/Player/pick-start-tile';
import { instance as earthStartTileRegistryInstance } from '@civ-clone/civ1-earth-generator/EarthStartTileRegistry';
import '@civ-clone/civ1-earth-generator/registerEarthStartTiles';

const width = 20,
  height = 12,
  // A 10 × 4 continent of Grassland (40 tiles) in the top left, and three
  // one-tile islands well away from it.
  isLand = (x: number, y: number): boolean =>
    (x < 10 && y < 4) ||
    (x === 14 && y === 8) ||
    (x === 16 && y === 11) ||
    (x === 12 && y === 10),
  isContinent = (tile: Tile): boolean => tile.x() < 10 && tile.y() < 4,
  // Enough evenly spread values to land on every entry of a short list.
  randomValues = Array.from({ length: 200 }, (_, i) => i / 200),
  setUp = async (): Promise<{
    world: World;
    pick: (usedStartSquares: Tile[], random: number) => Tile | undefined;
  }> => {
    const ruleRegistry = new RuleRegistry(),
      world = await new World(
        new Loader(
          height,
          width,
          Array.from({ length: width * height }, (_, i): [Terrain] => [
            isLand(i % width, Math.floor(i / width))
              ? new Grassland()
              : new Ocean(),
          ]),
          new TerrainFeatureRegistry()
        ),
        ruleRegistry,
        new LandMassRegistry()
      ).build(),
      engine = new Engine(),
      player = new Player(ruleRegistry);

    return {
      world,
      pick: (usedStartSquares: Tile[], random: number): Tile | undefined => {
        const rules = new RuleRegistry();

        rules.register(...pickStartTile(undefined, engine, () => random));

        const [tile] = rules.process(
          PickStartTile,
          world,
          player,
          usedStartSquares
        );

        return tile;
      },
    };
  };

// v474.05's picker on `world`, with `used` start squares, its one roll `random`.
const startOn = (
  world: World,
  used: Tile[],
  random: number,
  goodyHutRegistry: GoodyHutRegistry = new GoodyHutRegistry(),
  terrainFeatureRegistry: TerrainFeatureRegistry = new TerrainFeatureRegistry()
): Tile | undefined =>
  pickStartTileOn(
    world,
    used,
    goodyHutRegistry,
    terrainFeatureRegistry,
    () => random
  );

describe('player:pick-start-tile', (): void => {
  // civ-clone/web-renderer#289: v474.05's start squares (civd `NEWGAME.C` ~238).
  it('should start as far from a used start square as it can, up to 10, and never on one', async (): Promise<void> => {
    const { world, pick } = await setUp(),
      used = world.get(2, 1);

    randomValues.forEach((random) => {
      const tile = pick([used], random)!;

      expect(tile).to.be.instanceOf(Tile);
      expect(tile).not.equal(used);
      // The continent reaches no further than 8 from (2, 1), at (9, 3), so the distance asked for relaxes to 8.
      expect(civ1Distance(used, tile)).to.equal(8);
    });
  });

  it('should start 10 or more from every other start while there is room', async (): Promise<void> => {
    // 40 × 30 of Grassland, all of it worth 15: room for every start the first time round.
    const world = await new World(
        new Loader(
          30,
          40,
          Array.from({ length: 40 * 30 }, (): [Terrain] => [new Grassland()]),
          new TerrainFeatureRegistry()
        ),
        new RuleRegistry(),
        new LandMassRegistry()
      ).build(),
      used: Tile[] = [];

    [0.1, 0.9, 0.5, 0.3, 0.7].forEach((random) => {
      const tile = startOn(world, used, random)!;

      used.forEach((other) =>
        expect(civ1Distance(tile, other)).to.be.at.least(10)
      );

      used.push(tile);
    });

    expect(used).length(5);
  });

  it('should not start on a small island while a large landmass has room', async (): Promise<void> => {
    const { pick } = await setUp();

    randomValues.forEach((random) =>
      expect(isContinent(pick([], random)!)).to.equal(true)
    );
  });

  it('should fall back to a small island once the large landmass is full', async (): Promise<void> => {
    const { world, pick } = await setUp(),
      used = world.filter(isContinent);

    randomValues.forEach((random) => {
      const tile = pick(used, random);

      expect(tile).to.be.instanceOf(Tile);
      expect(isContinent(tile!)).to.equal(false);
    });
  });

  // civ-clone/web-renderer#1647: the same loop puts a civilization that comes back, with less room asked for as the
  //  game goes on and some squares ruled out.
  it('should pick a site with the room asked for, and never a square ruled out', async (): Promise<void> => {
    const { world } = await setUp(),
      site = (
        random: number,
        options: Partial<Parameters<typeof pickSite>[0]> = {}
      ): Tile | undefined =>
        pickSite({
          width: world.width(),
          height: world.height(),
          landMasses: world.landMasses(),
          away: [],
          goodyHutRegistry: new GoodyHutRegistry(),
          terrainFeatureRegistry: new TerrainFeatureRegistry(),
          randomNumberGenerator: () => random,
          ...options,
        });

    randomValues.forEach((random) => {
      // The continent ruled out: the islands, as when it is full.
      expect(
        isContinent(
          site(random, { excludes: (tile: Tile) => isContinent(tile) })!
        )
      ).to.equal(false);
      // Squares ruled out one by one.
      expect(
        site(random, { excludes: (tile: Tile) => tile.x() !== 5 })!.x()
      ).to.equal(5);
      // More room asked for than the continent's 40 squares: it still gets there, as the room asked relaxes.
      expect(isContinent(site(random, { room: 48 })!)).to.equal(true);
      // So much more that 2,000 tries, which relax it by 31, never come down to 40: nowhere.
      expect(site(random, { room: 72 })).to.equal(undefined);
    });
  });

  it('should never pick a square a `StartTileAllowed` rule rules out', async (): Promise<void> => {
    const { world } = await setUp(),
      ruleRegistry = new RuleRegistry(),
      site = (random: number): Tile | undefined =>
        pickSite({
          width: world.width(),
          height: world.height(),
          landMasses: world.landMasses(),
          away: [],
          goodyHutRegistry: new GoodyHutRegistry(),
          terrainFeatureRegistry: new TerrainFeatureRegistry(),
          randomNumberGenerator: () => random,
          ruleRegistry,
        });

    ruleRegistry.register(
      new StartTileAllowed(
        new Criterion((tile: Tile): boolean => tile.x() !== 5),
        new Effect((): boolean => false)
      )
    );

    randomValues.forEach((random) => expect(site(random)!.x()).to.equal(5));

    ruleRegistry.register(
      new StartTileAllowed(new Effect((): boolean => false))
    );

    expect(site(0)).to.equal(undefined);
  });

  // civ-clone/web-renderer#1756: a continent's room is counted away from the map's outer 2 columns and rows, as
  //  v474.05's `score_sites` counts it.
  it("should leave the map's outer squares out of a continent's room", async (): Promise<void> => {
    // 80 × 50: a strip along row 20 from the west edge, 16 of its squares in from the edge, joined to 68 squares in
    //  the two westmost columns.
    const onStrip = (x: number, y: number): boolean =>
        (y === 20 && x < 18) || (x < 2 && y >= 8 && y < 42),
      world = await new World(
        new Loader(
          50,
          80,
          Array.from({ length: 80 * 50 }, (_, i): [Terrain] => [
            onStrip(i % 80, Math.floor(i / 80)) ? new Grassland() : new Ocean(),
          ]),
          new TerrainFeatureRegistry()
        ),
        new RuleRegistry(),
        new LandMassRegistry()
      ).build(),
      site = (room: number): Tile | undefined =>
        pickSite({
          width: world.width(),
          height: world.height(),
          landMasses: world.landMasses(),
          away: [],
          goodyHutRegistry: new GoodyHutRegistry(),
          terrainFeatureRegistry: new TerrainFeatureRegistry(),
          randomNumberGenerator: () => 0,
          room,
        });

    // The room asked relaxes by 31 at most: 47 comes down to the 16 counted, 48 never does, though the land has 84.
    expect(site(47)).to.be.instanceOf(Tile);
    expect(site(48)).to.equal(undefined);
  });

  it('should never start on a hut, or near the edges of the map', async (): Promise<void> => {
    const { world } = await setUp(),
      goodyHutRegistry = new GoodyHutRegistry(),
      hut = world.get(5, 2);

    goodyHutRegistry.register(new GoodyHut(hut, new RuleRegistry()));

    const picked = new Set(
      randomValues.map((random) => startOn(world, [], random, goodyHutRegistry))
    );

    expect(picked.has(hut)).false;
    // 12 rows: v474.05's 8 rows in 50 at each pole is 1 here. 20 columns: its 8 columns in 80 at each side is 2.
    expect(
      [...picked].some(
        (tile) => tile.y() < 1 || tile.y() > 10 || tile.x() < 2 || tile.x() > 17
      )
    ).false;
    expect(picked.size).above(10);
  });

  it('should start on the best land while there is land worth 12', async (): Promise<void> => {
    // Grassland, 36 squares of it, with a column of Desert to the east, which scores 0.
    const terrainFeatureRegistry = new TerrainFeatureRegistry(),
      world = await new World(
        new Loader(
          height,
          width,
          Array.from({ length: width * height }, (_, i): [Terrain] => {
            const x = i % width,
              y = Math.floor(i / width);

            if (!isLand(x, y)) {
              return [new Ocean()];
            }

            return [x < 9 ? new Grassland() : new Desert()];
          }),
          terrainFeatureRegistry
        ),
        new RuleRegistry(),
        new LandMassRegistry()
      ).build();

    expect(
      world
        .entries()
        .some((tile) => siteValue(tile, terrainFeatureRegistry) >= 12)
    ).true;

    randomValues.forEach((random) => {
      const tile = startOn(
        world,
        [],
        random,
        new GoodyHutRegistry(),
        terrainFeatureRegistry
      )!;

      expect(tile.terrain()).instanceOf(Grassland);
      expect(siteValue(tile, terrainFeatureRegistry)).to.be.at.least(12);
    });
  });

  describe('on the Earth', (): void => {
    const pickOn = (
      world: World,
      engine: Engine,
      rules: RuleRegistry = new RuleRegistry()
    ): Tile | undefined => {
      const ruleRegistry = new RuleRegistry(),
        player = new Player(ruleRegistry),
        [startTile] = earthStartTileRegistryInstance.entries(),
        CivilizationType = startTile.civilizationType();

      player.setCivilization(new CivilizationType());
      rules.register(
        ...pickStartTile(
          undefined,
          engine,
          () => 0,
          undefined,
          undefined,
          rules
        )
      );

      const [tile] = rules.process(PickStartTile, world, player, []);

      return tile;
    };

    it("starts a civilization on its own square, from the world alone: a loaded game has no 'earth' option", async (): Promise<void> => {
      const world = await new World(
          new Earth(),
          new RuleRegistry(),
          new LandMassRegistry()
        ).build(),
        [startTile] = earthStartTileRegistryInstance.entries();

      expect(isEarth(world)).true;
      expect(pickOn(world, new Engine())).equal(
        startTile.startTileForMap(world)
      );
    });

    it("starts a civilization away from its own square when an add-on's `StartTileAllowed` rules rule it out", async (): Promise<void> => {
      const world = await new World(
          new Earth(),
          new RuleRegistry(),
          new LandMassRegistry()
        ).build(),
        [startTile] = earthStartTileRegistryInstance.entries(),
        own = startTile.startTileForMap(world),
        rules = new RuleRegistry();

      rules.register(
        new StartTileAllowed(
          new Criterion((tile: Tile): boolean => tile === own),
          new Effect((): boolean => false)
        )
      );

      const picked = pickOn(world, new Engine(), rules);

      expect(picked instanceof Tile, 'a square was picked').to.be.true;
      expect(picked === own, 'its own square was picked').to.be.false;
    });

    it("starts a civilization on its own hex on Civilization V's Earth, or away from the others' when it has none there", async (): Promise<void> => {
      const world = await new World(
          new Civ5Earth(52, 80, { topologyId: 'hex-odd-r' }),
          new RuleRegistry(),
          new LandMassRegistry()
        ).build(),
        [startTile, other] = earthStartTileRegistryInstance.entries(),
        // A civilization with no start on this map, which falls back to the picker.
        withoutStart = new EarthStartTile(startTile.civilizationType(), {}),
        pick = (registry: EarthStartTileRegistry): Tile => {
          const rules = new RuleRegistry(),
            player = new Player(new RuleRegistry()),
            CivilizationType = startTile.civilizationType();

          player.setCivilization(new CivilizationType());
          rules.register(...pickStartTile(registry, new Engine(), () => 0));

          return rules.process(PickStartTile, world, player, [])[0];
        },
        alone = new EarthStartTileRegistry();

      expect(isEarth(world)).true;
      expect(pickOn(world, new Engine())).equal(
        startTile.startTileForMap(world)
      );
      expect(withoutStart.startTileForMapOrNull(world)).null;

      alone.register(withoutStart);

      // Where it starts with no one else on the map: give another civilization its start there, and it must start
      //  away from it.
      const unconstrained = pick(alone),
        withOther = new EarthStartTile(other.civilizationType(), {
          'hex-odd-r/earth-civ5/80x52': {
            x: unconstrained.x(),
            y: unconstrained.y(),
          },
        }),
        both = new EarthStartTileRegistry();

      both.register(withoutStart, withOther);

      const tile = pick(both);

      expect(unconstrained.isLand()).true;
      expect(tile.isLand()).true;
      expect(civ1Distance(tile, unconstrained)).greaterThan(4);
    });

    it("doesn't treat a world as the Earth for the option alone", async (): Promise<void> => {
      const { world } = await setUp(),
        engine = new Engine();

      engine.setOption('earth', true);

      expect(isEarth(world)).false;

      const tile = pickOn(world, engine);

      expect(tile).not.undefined;
      expect(isContinent(tile!)).true;
    });
  });
});
