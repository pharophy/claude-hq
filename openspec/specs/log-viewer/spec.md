## ADDED Requirements

### Requirement: Display task run logs
The system SHALL display stdout and stderr logs for each launchd task run.

#### Scenario: View run logs
- **WHEN** user selects a task run from history
- **THEN** system displays the complete stdout and stderr output for that run

#### Scenario: Distinguish output streams
- **WHEN** user views logs for a run
- **THEN** system visually distinguishes stdout from stderr (e.g., different colors)

### Requirement: Search logs
The system SHALL allow users to search within log content for specific text.

#### Scenario: Search within run logs
- **WHEN** user enters a search query while viewing logs
- **THEN** system highlights all matches and provides navigation between them

#### Scenario: Search across runs
- **WHEN** user searches from the task level
- **THEN** system displays all runs containing the search term with context

### Requirement: Export logs
The system SHALL allow users to download log files for individual runs or entire tasks.

#### Scenario: Download single run logs
- **WHEN** user clicks "Download" on a run's logs
- **THEN** system downloads a text file with the complete log output

#### Scenario: Download all task logs
- **WHEN** user clicks "Download All" on a task
- **THEN** system downloads a zip file containing logs for all runs

### Requirement: Auto-refresh logs
The system SHALL automatically update logs for currently running tasks.

#### Scenario: Live log tailing
- **WHEN** user views logs for a currently running task
- **THEN** system automatically appends new log lines as they are written

#### Scenario: Auto-scroll option
- **WHEN** live logs are being displayed
- **THEN** system provides a toggle to auto-scroll to the latest output
