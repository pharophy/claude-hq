## ADDED Requirements

### Requirement: Display active sessions
The system SHALL display all currently running Claude Code sessions with real-time status updates.

#### Scenario: View active sessions list
- **WHEN** user opens the admin interface
- **THEN** system displays a list of all active Claude Code sessions

#### Scenario: Real-time status updates
- **WHEN** a session status changes (e.g., model output, tool execution)
- **THEN** system updates the session display without page refresh

### Requirement: Show session details
The system SHALL display detailed information for each active session including working directory, model, start time, and current activity.

#### Scenario: View session metadata
- **WHEN** user selects an active session
- **THEN** system displays session working directory, model name, start timestamp, and current status

#### Scenario: View session activity
- **WHEN** user views an active session
- **THEN** system shows current tool executions, model responses, and conversation turns

### Requirement: Filter active sessions
The system SHALL allow users to filter active sessions by working directory, model, or status.

#### Scenario: Filter by working directory
- **WHEN** user selects a working directory filter
- **THEN** system displays only sessions running in that directory or its subdirectories

#### Scenario: Filter by model
- **WHEN** user selects a model filter (e.g., "opus", "sonnet")
- **THEN** system displays only sessions using that model
