# Preserved context and delivery history

The current entry points are [PROJECT_STATE](../PROJECT_STATE.md) and [DELIVERY_PLAYBOOK](../DELIVERY_PLAYBOOK.md). Read snapshots only to resolve a specific historical decision or locate evidence; old pending statuses, commands and process IDs are not current instructions.

- [Committed V2 playbook before compaction](DELIVERY_PLAYBOOK_V2_BEFORE_2026-12-22.md): exact original Git blob, including completed evidence and outstanding requirements.
- [Previous automation prompt](AUTOMATION_PROMPT_BEFORE_2026-12-22.md): exact saved prompt, retaining historical authorizations and stopping conditions.
- [Previous working root playbook](DELIVERY_PLAYBOOK_ROOT_BEFORE_2026-12-22.md): byte-exact mirror for the focused history checkpoint. The original backup also remains in root `docs/archive/`, without staging unrelated root work.
- Local `.cache/context-compaction-2026-12-22/`: original full working/committed playbooks, original automation configuration, exact unstaged Writing tail and preservation receipt. The Writing spec and tail remain separate concurrent work, excluded from the focused checkpoint.

[Manifest](CONTEXT_COMPACTION_MANIFEST.json) records byte hashes, unchanged requirement-document hashes and coverage of every previously unchecked item. A narrowly scoped `.gitattributes` rule prevents newline conversion of verbatim snapshots. Their relative links retain the original `docs/` context; use current source-document links when navigating.

Compaction changes startup guidance and the existing prompt only. It preserves all underlying requirements, prior evidence, authorizations, cadence/status/target and open human/device gates. It does not change agent ownership, model settings, application source, published artifacts or live services. Future history belongs in focused evidence documents; keep the startup files short.
