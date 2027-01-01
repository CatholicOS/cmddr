# The rules of an assessment, checked in Lean

`Assessment.lean` models invariants 3, 4 and 5 of [`SCHEMA.md`](../SCHEMA.md), and the part of invariant 6 by which the register
fixes the intent. It does not model the note and the status that an `extraordinary` assessment needs. It proves three things:

- under the rules as they were before the register fixed the intent, an `authentic-ordinary` assessment could be computed as
  infallible;
- under the present rules none can;
- the present rules allow exactly six combinations of register, intent, object and assent. The tests check the same six against
  the schema and the validator ([`tools/test/assessment-combinations.ts`](../tools/test/assessment-combinations.ts)).

It proves properties of the rules. It does not say whether an assessment is right about its passage.

## Run it

Install [`elan`](https://github.com/leanprover/elan), the Lean version manager, then:

```bash
cd formal
lean Assessment.lean
```

`lean-toolchain` pins the Lean version, and `elan` fetches it the first time. The file uses core Lean only: no Mathlib, no
`lake build`. The proofs hold if the run has no errors and each of the three lines it prints names `propext` and
no other axiom. `sorryAx` there would mean that a proof is missing.

The model is not part of `npm run check`: when an invariant changes in `SCHEMA.md`, change it here too and run it again.
