## ADDED Requirements

### Requirement: Launchd agent configuration
The system SHALL provide a launchd plist configuration file that defines the service as a LaunchAgent for automatic startup.

#### Scenario: Plist file structure
- **WHEN** the plist file is generated
- **THEN** it SHALL include Label, ProgramArguments, RunAtLoad, and KeepAlive keys

#### Scenario: User-level agent
- **WHEN** the service is installed
- **THEN** it SHALL be installed at ~/Library/LaunchAgents/ (not /Library/LaunchDaemons/)

#### Scenario: Working directory configuration
- **WHEN** the plist is loaded
- **THEN** WorkingDirectory SHALL point to the project root directory

### Requirement: Automatic startup on user login
The system SHALL start automatically when the user logs in without requiring manual intervention.

#### Scenario: Service starts on login
- **WHEN** user logs into macOS
- **THEN** the service SHALL start within 10 seconds

#### Scenario: Port availability check
- **WHEN** the service attempts to start and port 3737 is already in use
- **THEN** the service SHALL log a clear error message and exit with non-zero status

### Requirement: Automatic restart on failure
The system SHALL automatically restart if the process crashes or exits unexpectedly.

#### Scenario: Restart after crash
- **WHEN** the service process crashes
- **THEN** launchd SHALL restart the service within 5 seconds

#### Scenario: Restart limit
- **WHEN** the service crashes more than 3 times within 10 minutes
- **THEN** the system SHALL log a warning about persistent failures

#### Scenario: Clean shutdown not restarted
- **WHEN** the service is stopped via launchctl stop
- **THEN** the service SHALL NOT automatically restart until launchctl start is called

### Requirement: Logging configuration
The system SHALL redirect stdout and stderr to log files for debugging and monitoring.

#### Scenario: Log file location
- **WHEN** the service writes to stdout or stderr
- **THEN** output SHALL be written to ~/Library/Logs/claude-admin/stdout.log and stderr.log

#### Scenario: Log rotation
- **WHEN** log files exceed 10MB
- **THEN** logs SHALL rotate, keeping the last 3 files

### Requirement: Service management commands
The system SHALL provide clear documentation for managing the service lifecycle.

#### Scenario: Load service
- **WHEN** user runs the installation script
- **THEN** the script SHALL execute launchctl load ~/Library/LaunchAgents/com.anthropic.claude-admin.plist

#### Scenario: Unload service
- **WHEN** user wants to stop the service permanently
- **THEN** documentation SHALL instruct to run launchctl unload with the plist path

#### Scenario: Service status check
- **WHEN** user wants to verify service status
- **THEN** documentation SHALL show how to use launchctl list to check service state

### Requirement: Environment configuration
The system SHALL support environment variables for runtime configuration without modifying code.

#### Scenario: Port configuration
- **WHEN** PORT environment variable is set in the plist
- **THEN** the service SHALL listen on the specified port instead of 3737

#### Scenario: Node environment
- **WHEN** NODE_ENV is set to production in the plist
- **THEN** the service SHALL run in production mode with optimizations enabled

### Requirement: Health check endpoint
The system SHALL expose a health check endpoint that launchd and monitoring tools can query.

#### Scenario: Health endpoint responds
- **WHEN** GET request is made to /api/health
- **THEN** response SHALL return 200 OK with {"status": "healthy"}

#### Scenario: Health check validates dependencies
- **WHEN** database connection fails
- **THEN** health endpoint SHALL return 503 Service Unavailable with error details
