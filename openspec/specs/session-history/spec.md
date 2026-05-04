## ADDED Requirements

### Requirement: Browse historical sessions
The system SHALL allow users to browse and search past Claude Code sessions.

#### Scenario: View session history
- **WHEN** user opens the session history view
- **THEN** system displays a list of all past sessions ordered by end time (most recent first)

#### Scenario: Search sessions by content
- **WHEN** user enters a search query
- **THEN** system displays sessions containing that text in prompts or responses

#### Scenario: Paginate session history
- **WHEN** session history exceeds 50 entries
- **THEN** system provides pagination controls to navigate through pages

### Requirement: Display session metadata
The system SHALL display key metadata for each historical session including working directory, duration, model, and conversation length.

#### Scenario: View session summary
- **WHEN** user views a historical session in the list
- **THEN** system displays working directory, start/end timestamps, total duration, model used, and number of conversation turns

### Requirement: View historical session details
The system SHALL allow users to view the complete conversation history for past sessions.

#### Scenario: Open historical session
- **WHEN** user clicks on a historical session
- **THEN** system displays the full conversation including all prompts, responses, and tool executions

#### Scenario: View tool executions
- **WHEN** user views a historical session with tool usage
- **THEN** system displays all tool calls with parameters and results

### Requirement: Filter historical sessions
The system SHALL allow users to filter historical sessions by working directory, date range, and model.

#### Scenario: Filter by date range
- **WHEN** user selects a start and end date
- **THEN** system displays only sessions that occurred within that range

#### Scenario: Filter by working directory
- **WHEN** user selects a working directory
- **THEN** system displays only sessions that ran in that directory or its subdirectories
