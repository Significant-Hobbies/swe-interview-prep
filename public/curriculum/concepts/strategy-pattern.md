# Strategy Pattern

> Interchangeable algorithms.

Canonical: https://learn.significanthobbies.com/curriculum/concepts/strategy-pattern

Interchangeable algorithms.

- Difficulty: core
- Tracks: System Design

## Mental model

The strategy pattern lets you swap an algorithm at runtime by hiding it behind a common interface. The caller does not know (or care) which version is used. Reach for it when "the same operation has many implementations" — pricing rules, sort orders, routing strategies.



## Primary sources

- [Refactoring Guru — Strategy](https://refactoring.guru/design-patterns/strategy) (doc)

## Practice

### Strategy Pattern Drill for Checkout Discounts

Design a checkout using the Strategy pattern. Give fixed, percentage, buy-one-get-one and member discounts the same price(cart) interface.

**Expected evidence:** Describe the shared interface, the four strategy classes and how the cart picks one at runtime. The check covers the outline, not design quality.

## Review prompts

- Strategy pattern versus a switch statement — what concretely changes?


## Prerequisites

- [Object Modeling](https://learn.significanthobbies.com/curriculum/concepts/object-modeling)

## Related concepts

- None assigned.

## Learning paths

- [Runtime — what every runtime has to do](https://learn.significanthobbies.com/curriculum/roadmaps/runtime)
- [The Software Engineering Landscape (2026)](https://learn.significanthobbies.com/curriculum/roadmaps/swe-landscape)
- [LLD Practice](https://learn.significanthobbies.com/curriculum/roadmaps/lld-practice)
