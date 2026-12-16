# Strategy Pattern Drill for Checkout Discounts

> Design a checkout using the Strategy pattern. Give fixed, percentage, buy-one-get-one and member discounts the same price(cart) interface.

Canonical: https://learn.significanthobbies.com/curriculum/drills/design-pricing-strategies

Design a checkout using the Strategy pattern. Give fixed, percentage, buy-one-get-one and member discounts the same price(cart) interface.

## The mechanism

The strategy pattern lets you swap an algorithm at runtime by hiding it behind a common interface. The caller does not know (or care) which version is used. Reach for it when "the same operation has many implementations" — pricing rules, sort orders, routing strategies.

## Expected evidence

Describe the shared interface, the four strategy classes and how the cart picks one at runtime. The check covers the outline, not design quality.

## Hints

- Inject the strategy; do not let cart code know its type.
- Compose strategies for stacked discounts.

## Sources and practice

- [Refactoring Guru — Strategy](https://refactoring.guru/design-patterns/strategy)
- [Study Strategy Pattern](https://learn.significanthobbies.com/curriculum/concepts/strategy-pattern)
- [Try the interactive drill](https://learn.significanthobbies.com/drills/design-pricing-strategies)
- [All practice briefs](https://learn.significanthobbies.com/curriculum/drills/)
