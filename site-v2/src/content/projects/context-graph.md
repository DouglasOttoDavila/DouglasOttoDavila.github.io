---
title: Operational Context Graph
description: A relationship-first interface for inspecting delivery entities, dependencies, evidence, and the context an AI assistant should use.
kind: experiment
status: prototype
year: 2026
featured: true
skills: [Prompt engineering, Context engineering, Knowledge graphs, AI assistants]
signal: violet
labUrl: /lab/context-graph
---

## The quality problem

AI recommendations become unreliable when delivery context is scattered across requirements, tests, systems, and ownership boundaries.

## The experiment

The graph lets a visitor traverse relationships and assemble relevant context before asking an assistant for analysis. It explores a practical question: what should an AI quality system know before it recommends an action?

## Current status

The interactive graph, entity details, and assistant workflow are available as a portfolio prototype.

## Prompt engineering evidence

System and user prompt templates receive the graph schema, current view, question, conversation history, and graph context. This makes the assistant's input explicit and inspectable. It demonstrates context assembly and prompt engineering; this graph prototype does not by itself demonstrate embedding-based retrieval or a RAG evaluation benchmark.
