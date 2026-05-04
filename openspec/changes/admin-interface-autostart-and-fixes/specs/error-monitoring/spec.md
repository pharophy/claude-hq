## ADDED Requirements

### Requirement: Handle database access failures gracefully
The system SHALL handle missing or corrupted session database files without crashing.

#### Scenario: Database file missing
- **WHEN** ~/.claude/sessions.db does not exist
- **THEN** system SHALL return empty error arrays and log a warning

#### Scenario: Database file corrupted
- **WHEN** the database file is corrupted or unreadable
- **THEN** system SHALL catch the error, log details, and return empty error arrays

#### Scenario: Database locked
- **WHEN** the database is locked by another process
- **THEN** system SHALL retry 3 times with exponential backoff (1s, 2s, 4s) before returning empty arrays

### Requirement: Display database connection status
The system SHALL inform users when the error database is unavailable.

#### Scenario: Show database unavailable state
- **WHEN** the error database cannot be accessed after retries
- **THEN** the UI SHALL display "Error database unavailable" message in the error monitoring view

#### Scenario: Auto-reconnect on recovery
- **WHEN** the database becomes available after being unavailable
- **THEN** system SHALL automatically reconnect and refresh error data within 10 seconds
