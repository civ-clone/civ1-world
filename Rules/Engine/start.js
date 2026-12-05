"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = void 0;
const RuleRegistry_1 = require("@civ-clone/core-rule/RuleRegistry");
const Engine_1 = require("@civ-clone/core-engine/Engine");
const LandMassRegistry_1 = require("@civ-clone/core-world/LandMassRegistry");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const Start_1 = require("@civ-clone/core-engine/Rules/Start");
const EarthMap_1 = require("@civ-clone/civ1-earth-generator/EarthMap");
const startWorld_1 = require("@civ-clone/base-world-start/lib/startWorld");
const getRules = (ruleRegistry = RuleRegistry_1.instance, engine = Engine_1.instance, landMassRegistry = LandMassRegistry_1.instance) => [
    new Start_1.default(new Effect_1.default(() => {
        (0, startWorld_1.default)(ruleRegistry, engine, {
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
            check: (topologyId) => {
                const earth = engine.option('earth', false);
                // A string names which Earth, as its world records it (`World#generatorId()`).
                if (typeof earth === 'string' &&
                    earth !== '' &&
                    !(0, EarthMap_1.isEarthGeneratorId)(earth)) {
                    throw new Error(`start: the 'earth' option '${earth}' isn't one of the Earths (${EarthMap_1.earthGeneratorIds
                        .map((id) => `'${id}'`)
                        .join(', ')}).`);
                }
                const // Civilization's Earth is on the square and hexagonal grids, Civilization V's on the hexagonal only.
                grids = earth === EarthMap_1.civ5EarthGeneratorId
                    ? ['hex-odd-r']
                    : ['square', 'hex-odd-r'];
                if (earth && !grids.includes(topologyId)) {
                    throw new Error(`start: the 'earth' option ${earth === EarthMap_1.civ5EarthGeneratorId ? `'${earth}' ` : ''}is only available on the ${grids
                        .map((id) => `'${id}'`)
                        .join(' and ')} grid${grids.length > 1 ? 's' : ''}, but 'topologyId' is '${topologyId}'.`);
                }
            },
        });
    })),
];
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=start.js.map