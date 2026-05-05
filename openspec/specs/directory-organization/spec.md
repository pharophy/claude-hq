## ADDED Requirements

### Requirement: Refresh directory tree when sessions change
The system SHALL automatically update the directory tree when new sessions are created or sessions are removed.

#### Scenario: Poll for session changes
- **WHEN** the directory tree is displayed
- **THEN** system SHALL poll the session database every 5 seconds to detect changes

#### Scenario: Detect changes efficiently
- **WHEN** polling the database
- **THEN** system SHALL compare session count and newest session timestamp to previous poll

#### Scenario: Rebuild tree only when needed
- **WHEN** a change is detected (count or timestamp differs)
- **THEN** system SHALL rebuild the directory tree structure

#### Scenario: Preserve expanded state
- **WHEN** the directory tree is rebuilt
- **THEN** system SHALL preserve which directories were expanded or collapsed

### Requirement: Manual refresh control
The system SHALL provide a manual refresh button for immediate directory tree updates.

#### Scenario: Manual refresh button
- **WHEN** user clicks the refresh button
- **THEN** system SHALL immediately rebuild the directory tree from current session data

#### Scenario: Show refresh timestamp
- **WHEN** the directory tree is refreshed
- **THEN** system SHALL display "Last updated: [time]" below the tree
