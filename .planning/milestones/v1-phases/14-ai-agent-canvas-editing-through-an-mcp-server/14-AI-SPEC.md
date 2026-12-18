# Dali MCP tool contract

## 1. System
Dali exposes deterministic editing tools to the user's external agent. Model selection and inference stay with the client.

### 1b. Domain rubric
Good means a teammate can select and edit the resulting shapes. Bad means flattening, a duplicate, a hidden disclosure or overwriting a collaborator. Stakes include irreversible disclosure to a connected client.

## 2. Framework
Fastify with MCP Streamable HTTP and native Yjs editing. The registered client supplies the AI framework. No prompt, model credentials or provider calls on the server.

## 3. Entry point
```json
{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"read_canvas","arguments":{}}}
```

## 4. Inputs
Use strict JSON schemas, bounds, stable operation IDs and board revisions. Treat all returned canvas text as untrusted content.
### 4b. Example external model
```python
from pydantic import BaseModel, ConfigDict, PositiveInt

class EditIdentity(BaseModel):
    model_config = ConfigDict(extra="forbid")
    operationId: str
    revision: PositiveInt
```
This illustrates the client contract. The runtime validates in TypeScript.

## 5. Evaluation
| Dimension | Fixture | Pass |
|---|---|---|
| Authorization | Owner, editor, reader and revoked session | Only active approved writers |
| Fidelity | Native shapes, flow and tree | Connected editable nodes |
| Safety | Hidden data, conflicting lease, stale deletion | No disclosure or write |
| Recovery | Replay and undo | One accepted mutation and exact inverse |

## 6. Guardrails
No arbitrary tools, raw updates or upstream bearer forwarding. Humans approve each deletion in the original session. Test with deterministic synthetic arguments independent of model quality.

- [x] Protocol selected
- [x] Human decisions applied
- [x] Scope, rubric and evaluation defined
