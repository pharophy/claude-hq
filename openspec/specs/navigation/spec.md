## ADDED Requirements

### Requirement: Active tab visual indicator
The system SHALL provide clear visual indication of which navigation tab is currently active.

#### Scenario: Highlight active tab
- **WHEN** user is viewing a specific section (Active, History, Tasks, Errors)
- **THEN** the corresponding navigation tab SHALL be visually highlighted

#### Scenario: Active tab styling
- **WHEN** a tab is active
- **THEN** it SHALL have distinct styling (e.g., different background color, border, or text color)

#### Scenario: Inactive tab styling
- **WHEN** a tab is not active
- **THEN** it SHALL have default styling that clearly differs from the active state

#### Scenario: Tab highlighting on route change
- **WHEN** user navigates to a different section
- **THEN** the active tab indicator SHALL immediately move to the new section's tab
