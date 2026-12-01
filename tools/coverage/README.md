# Authored application coverage

Use Node 24 or newer and the isolated pinned npm lock:

```sh
npm ci --prefix tools/coverage --ignore-scripts --no-audit
node tools/coverage/run.mjs
```

An optional new output filename writes detailed counters. The report covers all
three authored runtime modules: game, save, and main. It runs the existing
engine and spells tests, additional deterministic mechanics/save checks, and
one real controller-entry test with DOM and storage doubles. The stylesheet
import is a no-op in the fixture. This is not browser or visual testing and does
not change the production build, existing tests, or deployment behavior.
