# Frontend unit tests

These tests exercise frontend source modules directly. They are unit tests: the initial suite covers the pure helper `src/shared/room-icon.js`. It does not start Home Assistant or a browser and does not test integration behavior.

## Structure

```text
test/
└── unit/
    └── room-icon.test.js
```

Add unit tests under `test/unit/` with the `.test.js` suffix. The project is configured as native ES modules, so import the production code instead of copying it into the test:

```js
import { expect } from "chai";
import { dfRoomIcon } from "../../src/shared/room-icon.js";

describe("dfRoomIcon", () => {
  it("returns the icon for a kitchen", () => {
    expect(dfRoomIcon("Kitchen")).to.equal("mdi:silverware-fork-knife");
  });
});
```

Mocha provides the test runner and `describe` / `it`; Chai provides assertions. Source modules export their declarations so tests can import the implementation directly. Sinon is not included because the current tests do not need spies or stubs. Add it only when a test needs to observe or replace a side effect such as a timer, storage call, or Home Assistant API.

## Commands

```sh
npm test                     # run unit tests
npm run test:coverage        # run tests and enforce coverage thresholds
npm run test:junit           # write JUnit-compatible XUnit XML
npm run build:check          # compile the frontend bundles and check generated files
```

Coverage uses c8's native V8 instrumentation, which works with the project's ESM modules. The current scope and thresholds are in `.c8rc.json`: only `src/shared/room-icon.js` is included, with 100% required for statements, branches, functions, and lines. The command writes text, HTML, and LCOV reports under `reports/coverage/`.

`npm run test:junit` writes `reports/mocha/test-results.xml`. Both report directories are ignored by Git and uploaded as a CI artifact by `.github/workflows/validate.yml`.

The build check is separate from unit coverage. It runs esbuild for both entry points, so missing imports and other bundler errors fail the check; it also compares the generated bundles and translation data with the checked-in files. Run `npm run build` to regenerate them after source changes.

The validation workflow also runs ESLint and the translation validator. See [`src/README.md`](../src/README.md) for source organization, build details, and localization.
