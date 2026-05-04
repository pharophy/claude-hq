## ADDED Requirements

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
