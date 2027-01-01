/-!
# The rules of a statement assessment

A model of invariants 3, 4 and 5 of `SCHEMA.md`, and of the first part of 6 (the register fixes the
intent), over every value of the four fields that say with what authority a passage teaches. Core Lean
only: no Mathlib, no project.

What it does not model: the ceiling of the genre (invariant 1), the provenance of an extraordinary
assessment (the rest of invariant 6), and whether an assessment is right about its passage.
-/

inductive Register | extraordinary | ordinaryUniversal | authenticOrdinary
inductive Intent | definitive | nonDefinitive
inductive Object | revealed | secondary
inductive Assent | divineAndCatholicFaith | ecclesiasticalFaith | religiousSubmission | prudential
/-- `supreme`: the pope or an ecumenical council, acting for the universal Church. -/
inductive Issuer | supreme | other

structure Assessment where
  register : Register
  intent : Intent
  object : Option Object
  assent : Assent
  issuer : Issuer

/-- Invariant 3: the object is set exactly when the intent is definitive. -/
def Invariant3 (a : Assessment) : Prop :=
  a.object.isSome ↔ a.intent = .definitive

/-- Invariant 4: the assent follows the object of a definitive teaching, or the lack of definitiveness.
A definitive teaching with no object already breaks invariant 3; its assent is one of faith all the same. -/
def Invariant4 (a : Assessment) : Prop :=
  match a.intent, a.object with
  | .nonDefinitive, _ => a.assent = .religiousSubmission ∨ a.assent = .prudential
  | .definitive, some .revealed => a.assent = .divineAndCatholicFaith
  | .definitive, some .secondary => a.assent = .ecclesiasticalFaith
  | .definitive, none => a.assent = .divineAndCatholicFaith ∨ a.assent = .ecclesiasticalFaith

/-- Invariant 6 as it was, for the intent: only the extraordinary register fixes the intent. -/
def OldInvariant6 (a : Assessment) : Prop :=
  a.register = .extraordinary → a.intent = .definitive

/-- Invariant 6, first part: the register fixes the intent. -/
def Invariant6 (a : Assessment) : Prop :=
  a.intent = match a.register with
    | .extraordinary | .ordinaryUniversal => .definitive
    | .authenticOrdinary => .nonDefinitive

/-- Invariant 5: infallibility is computed from the intent and the issuer. -/
def Infallible (a : Assessment) : Prop :=
  a.intent = .definitive ∧ a.issuer = .supreme

/-- Under the old rules an `authentic-ordinary` assessment could be computed as infallible. -/
theorem old_rules_allow_infallible_authentic_ordinary :
    ∃ a, Invariant3 a ∧ Invariant4 a ∧ OldInvariant6 a ∧ a.register = .authenticOrdinary ∧ Infallible a :=
  ⟨⟨.authenticOrdinary, .definitive, some .revealed, .divineAndCatholicFaith, .supreme⟩,
    by simp [Invariant3, Invariant4, OldInvariant6, Infallible]⟩

/-- Now none is. -/
theorem authentic_ordinary_is_never_infallible (a : Assessment) (h6 : Invariant6 a)
    (h : a.register = .authenticOrdinary) : ¬ Infallible a := by
  intro ⟨hd, _⟩
  simp [Invariant6, h, hd] at h6

/-- The rules allow exactly these six combinations of register, intent, object and assent. -/
theorem allowed_iff (a : Assessment) :
    (Invariant3 a ∧ Invariant4 a ∧ Invariant6 a) ↔
      (a.register, a.intent, a.object, a.assent) ∈
        [(.extraordinary, .definitive, some .revealed, .divineAndCatholicFaith),
         (.extraordinary, .definitive, some .secondary, .ecclesiasticalFaith),
         (.ordinaryUniversal, .definitive, some .revealed, .divineAndCatholicFaith),
         (.ordinaryUniversal, .definitive, some .secondary, .ecclesiasticalFaith),
         (.authenticOrdinary, .nonDefinitive, none, .religiousSubmission),
         (.authenticOrdinary, .nonDefinitive, none, .prudential)] := by
  obtain ⟨r, i, o, s, w⟩ := a
  cases r <;> cases i <;> cases s <;> rcases o with _ | _ | _ <;>
    simp [Invariant3, Invariant4, Invariant6]

#print axioms old_rules_allow_infallible_authentic_ordinary
#print axioms authentic_ordinary_is_never_infallible
#print axioms allowed_iff
