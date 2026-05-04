## ADDED Requirements

### Requirement: List launchd tasks
The system SHALL display all Claude-created launchd tasks with their current status.

#### Scenario: View task list
- **WHEN** user opens the task monitoring view
- **THEN** system displays all launchd tasks created by Claude Code with their labels and status

#### Scenario: Show task status
- **WHEN** user views a launchd task
- **THEN** system displays whether the task is loaded, running, or stopped

### Requirement: Display task configuration
The system SHALL show configuration details for each launchd task including schedule, command, and working directory.

#### Scenario: View task details
- **WHEN** user selects a launchd task
- **THEN** system displays the task's cron schedule or interval, command being executed, and working directory

#### Scenario: View task plist
- **WHEN** user requests to see raw configuration
- **THEN** system displays the launchd plist file content

### Requirement: Show task run history
The system SHALL display historical run information for each launchd task including start time, duration, and exit code.

#### Scenario: View recent runs
- **WHEN** user selects a launchd task
- **THEN** system displays the 50 most recent runs with timestamps, duration, and exit codes

#### Scenario: Filter runs by status
- **WHEN** user filters by exit code (success/failure)
- **THEN** system displays only runs matching that criteria

### Requirement: Enable task control
The system SHALL allow users to manually start, stop, load, and unload launchd tasks.

#### Scenario: Start a task
- **WHEN** user clicks "Start" on a stopped task
- **THEN** system executes the task immediately and shows the output

#### Scenario: Stop a running task
- **WHEN** user clicks "Stop" on a running task
- **THEN** system terminates the task and updates the status

#### Scenario: Unload a task
- **WHEN** user clicks "Unload" on a loaded task
- **THEN** system unloads the task from launchd and marks it as unloaded
