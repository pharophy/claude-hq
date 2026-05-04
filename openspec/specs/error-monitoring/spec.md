## ADDED Requirements

### Requirement: Display failed task runs
The system SHALL display a list of all task runs that failed with non-zero exit codes.

#### Scenario: View failure dashboard
- **WHEN** user opens the error monitoring view
- **THEN** system displays all failed task runs ordered by most recent first

#### Scenario: Show failure summary
- **WHEN** user views a failed task run
- **THEN** system displays task name, timestamp, exit code, and error excerpt

#### Scenario: Filter by time range
- **WHEN** user selects a time range (last hour, last day, last week)
- **THEN** system displays only failures within that period

### Requirement: Group errors by task
The system SHALL allow users to view errors grouped by task to identify problematic tasks.

#### Scenario: View errors by task
- **WHEN** user selects "Group by Task" option
- **THEN** system groups failures by task name with failure count per task

#### Scenario: View task error rate
- **WHEN** user views a task in the error dashboard
- **THEN** system displays the failure rate (failures / total runs) for that task

### Requirement: Display error details
The system SHALL show detailed error information including stderr output and stack traces when available.

#### Scenario: View error details
- **WHEN** user clicks on a failed run
- **THEN** system displays the full stderr output and exit code

#### Scenario: View error context
- **WHEN** user views error details
- **THEN** system shows the last 20 lines of stdout before the failure

### Requirement: Provide error notifications
The system SHALL display a badge or indicator when new task failures occur.

#### Scenario: Show error count badge
- **WHEN** new task failures occur since last view
- **THEN** system displays a badge with the count of new errors on the error monitoring tab

#### Scenario: Clear error badge
- **WHEN** user views the error monitoring dashboard
- **THEN** system clears the new error count badge

### Requirement: Enable quick navigation to task
The system SHALL allow users to navigate directly from an error to the task detail page.

#### Scenario: Navigate to task from error
- **WHEN** user clicks on a task name in the error dashboard
- **THEN** system navigates to that task's detail page in the task monitoring view

#### Scenario: View task configuration from error
- **WHEN** user is viewing an error
- **THEN** system provides a link to view the full task configuration

### Requirement: Support error dismissal
The system SHALL allow users to dismiss or acknowledge errors to keep the dashboard focused on new issues.

#### Scenario: Dismiss individual error
- **WHEN** user clicks "Dismiss" on an error
- **THEN** system marks the error as dismissed and removes it from the active error list

#### Scenario: Dismiss all errors for task
- **WHEN** user clicks "Dismiss All" on a grouped task view
- **THEN** system marks all errors for that task as dismissed

#### Scenario: View dismissed errors
- **WHEN** user toggles "Show Dismissed" option
- **THEN** system displays previously dismissed errors with a visual indicator

### Requirement: Integrate with task monitoring view
The system SHALL display error indicators within the task monitoring view for quick identification.

#### Scenario: Show error badge on task card
- **WHEN** a task has recent failures
- **THEN** system displays an error badge with failure count on the task card

#### Scenario: Highlight failing tasks
- **WHEN** user views the task list
- **THEN** system visually highlights tasks with failures in the last 24 hours
