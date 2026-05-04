## ADDED Requirements

### Requirement: Resume session functionality must include session ID
The system SHALL provide a working resume command that includes the session ID.

#### Scenario: Resume command generation
- **WHEN** user clicks "Resume" button on a session
- **THEN** system SHALL generate a command that includes the session ID

#### Scenario: Resume command format
- **WHEN** resume command is generated
- **THEN** it SHALL be in the format: `claude resume <session-id>`

#### Scenario: Clipboard copy
- **WHEN** resume command is copied to clipboard
- **THEN** the clipboard SHALL contain the complete command with session ID included

### Requirement: Session click must not duplicate to history
The system SHALL NOT replicate active sessions to the history view when they are clicked.

#### Scenario: First click behavior
- **WHEN** user clicks on an active session for the first time
- **THEN** the session SHALL remain only in the Active sessions view and NOT appear in history

#### Scenario: Multiple clicks behavior
- **WHEN** user clicks on an active session multiple times
- **THEN** the session SHALL remain only in the Active sessions view regardless of click count

#### Scenario: Session state immutability
- **WHEN** viewing session details
- **THEN** the session's active/history status SHALL NOT be modified by the view operation

### Requirement: Prevent SSE race conditions
The system SHALL prevent duplicate events and state desynchronization when SSE connections reconnect rapidly.

#### Scenario: Debounce database polling
- **WHEN** multiple SSE clients are connected
- **THEN** system SHALL debounce database polling to 100ms to batch updates

#### Scenario: Track connection IDs
- **WHEN** an SSE connection is established
- **THEN** system SHALL assign a unique connection ID and track connection state

#### Scenario: Ignore events for closed connections
- **WHEN** an SSE connection closes
- **THEN** system SHALL ignore all events for that connection ID

#### Scenario: Full state refresh on reconnect
- **WHEN** an SSE client reconnects
- **THEN** system SHALL send a complete state snapshot instead of incremental updates

### Requirement: Client-side event deduplication
The system SHALL prevent duplicate events from being processed on the client.

#### Scenario: Deduplicate events by ID
- **WHEN** the client receives an event with an ID it has seen within the last 1 second
- **THEN** the client SHALL ignore the duplicate event

#### Scenario: Clear deduplication cache
- **WHEN** 1 second has elapsed since an event was received
- **THEN** the client SHALL remove that event ID from the deduplication cache
