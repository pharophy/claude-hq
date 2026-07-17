## ADDED Requirements

### Requirement: Task control operations must work
The system SHALL properly execute Start and Stop operations for launchd tasks.

#### Scenario: Start button functionality
- **WHEN** user clicks Start button on a stopped task
- **THEN** system SHALL execute launchctl start command and task SHALL begin running

#### Scenario: Stop button functionality
- **WHEN** user clicks Stop button on a running task
- **THEN** system SHALL execute launchctl stop command and task SHALL stop running

#### Scenario: Verify control operations
- **WHEN** a control operation is executed
- **THEN** system SHALL verify the operation succeeded by checking task status

### Requirement: Display running task status
The system SHALL show whether a task instance is currently running.

#### Scenario: Show running badge
- **WHEN** a task has an active running instance
- **THEN** the task card SHALL display a "Running" badge

#### Scenario: Show task PID
- **WHEN** a task is running
- **THEN** the task card SHALL display the process ID (PID) of the running instance

#### Scenario: Update status in real-time
- **WHEN** task status changes (starts or stops)
- **THEN** the UI SHALL update the running status within 2 seconds

### Requirement: Live log streaming for running tasks
The system SHALL provide live log streaming for tasks that are currently running.

#### Scenario: Show live logs button
- **WHEN** a task is running
- **THEN** the task detail view SHALL display a "View Live Logs" button

#### Scenario: Stream live logs
- **WHEN** user clicks "View Live Logs"
- **THEN** system SHALL open a log viewer that streams new log lines in real-time

#### Scenario: Auto-update logs
- **WHEN** the running task writes new log output
- **THEN** the live log viewer SHALL automatically append the new lines

#### Scenario: Hide live logs when stopped
- **WHEN** a task stops running
- **THEN** the "View Live Logs" button SHALL disappear or be disabled

### Requirement: Display operation feedback with toast notifications
The system SHALL show toast notifications for all task control operations to inform users of success or failure.

#### Scenario: Show operation start notification
- **WHEN** user initiates a task control operation (start/stop/load/unload)
- **THEN** system SHALL display a toast notification indicating the operation is in progress

#### Scenario: Show success notification
- **WHEN** a task control operation completes successfully
- **THEN** system SHALL update the toast to show success with a checkmark icon

#### Scenario: Show failure notification
- **WHEN** a task control operation fails
- **THEN** system SHALL display an error toast with the failure message from launchctl

#### Scenario: Auto-dismiss success toasts
- **WHEN** an operation succeeds
- **THEN** the success toast SHALL auto-dismiss after 3 seconds

#### Scenario: Keep error toasts visible
- **WHEN** an operation fails
- **THEN** the error toast SHALL remain visible until user dismisses it manually

### Requirement: Show inline operation status
The system SHALL display inline loading indicators on task cards during operations.

#### Scenario: Show spinner during operation
- **WHEN** a control operation is in progress for a task
- **THEN** the task card SHALL display a spinner icon

#### Scenario: Disable controls during operation
- **WHEN** a control operation is in progress for a task
- **THEN** all control buttons for that task SHALL be disabled

#### Scenario: Auto-refresh after operation
- **WHEN** a control operation completes
- **THEN** system SHALL refresh the task status from launchd after 2 seconds
