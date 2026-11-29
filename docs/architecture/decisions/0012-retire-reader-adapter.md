# ADR 0012: Retire the Reader adapter

Date: 2026-11-29
Status: Accepted

## Context

The private Reader adapter was never activated. The saved links were imported
into the SWE Interview Prep learning record as `learning_resources`. ChatGPT
accesses that record through the native MCP server described in
[ADR 0011](0011-agent-writable-learning-record.md).

## Decision

Remove the Reader adapter and its source from the learning catalog. This
supersedes the Reader adapter portion of
[ADR 0007](0007-unified-learning-sources-registry.md). The
[archived runbook](../../archive/reader-adapter.md) records how the former
integration was designed to operate.
