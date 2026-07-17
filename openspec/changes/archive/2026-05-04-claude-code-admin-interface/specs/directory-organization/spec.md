## ADDED Requirements

### Requirement: Display directory hierarchy
The system SHALL organize sessions and tasks in a tree view based on their working directory paths.

#### Scenario: View directory tree
- **WHEN** user opens the admin interface
- **THEN** system displays a hierarchical tree of all working directories containing sessions or tasks

#### Scenario: Expand directory nodes
- **WHEN** user clicks on a directory node
- **THEN** system expands to show subdirectories and associated sessions/tasks

#### Scenario: Show item counts
- **WHEN** user views a directory node
- **THEN** system displays the count of active sessions, historical sessions, and tasks in that directory and its subdirectories

### Requirement: Filter by directory
The system SHALL allow users to filter all views by selecting a directory.

#### Scenario: Select directory filter
- **WHEN** user clicks on a directory in the tree
- **THEN** system filters all views (sessions, history, tasks) to show only items in that directory

#### Scenario: Clear directory filter
- **WHEN** user clicks "Show All" or deselects the directory
- **THEN** system removes the directory filter and shows all items

### Requirement: Navigate to directory
The system SHALL provide shortcuts to open directories in Finder or terminal.

#### Scenario: Open in Finder
- **WHEN** user right-clicks a directory and selects "Open in Finder"
- **THEN** system opens that directory in macOS Finder

#### Scenario: Open in terminal
- **WHEN** user right-clicks a directory and selects "Open in Terminal"
- **THEN** system opens a new terminal window at that directory path

### Requirement: Collapse empty directories
The system SHALL automatically collapse directory nodes that contain no sessions or tasks.

#### Scenario: Hide empty parent directories
- **WHEN** a directory contains only subdirectories with no direct sessions or tasks
- **THEN** system collapses it by default in the tree view
