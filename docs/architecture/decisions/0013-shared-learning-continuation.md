# ADR 0013: Share course continuation between the browser and MCP

Date: 2026-11-29
Status: Accepted

## Context

The browser Dashboard and MCP each recommended a next step from a different
learning state. Learners could open a course in the browser but needed a
separate conversation to start or locate a session. The read-only browser
model in [ADR 0011](0011-agent-writable-learning-record.md) needs one narrow
exception to support that handoff.

## Decision

The signed-in browser consumes the adaptive recommendation used by MCP. It
retains web practice and due work as a distinct action, with the existing
browser planner available to guests and offline. An active course session
takes the place of the start action and carries its saved checkpoint and
linked reading. The same default start command converges on the active
session in D1 even when clients send different retry keys. A fresh start
requires an explicit action and preserves earlier sessions. Starting a lesson
keeps its assigned reading with the session. Reading activity is recorded
when the learner or assistant explicitly logs it.

The browser can start an eligible lesson through a same-origin authenticated
request scoped to its learner. Course, resource, and assessment mutations
continue through MCP. Existing lessons can resolve their named source links
without rewriting course records.

## Consequences

Learning-record assessments and web FSRS reviews appear together on Progress.
Each retains its own evidence and scheduling rules. A browser lesson start
records a session. It does not generate assessment evidence.
