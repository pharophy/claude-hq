## Context

The Claude Code admin interface was built as a web service that monitors sessions and scheduled tasks. It requires manual startup via `npm run dev` or `npm start`. Several bugs have been discovered during initial testing that affect reliability and user experience.

**Current State:**
- Service runs on port 3737 (configurable via PORT env var)
- Reads from `~/.claude/sessions.db` for session data
- Integrates with launchd for task monitoring
- Uses Server-Sent Events (SSE) for real-time updates
- Log viewer loads entire log files into memory

**Constraints:**
- Must run as user-level launchd agent (not system daemon)
- Cannot require sudo/root access
- Must handle ~/.claude directory being unavailable at boot
- Must coexist with other services on the system

## Goals / Non-Goals

**Goals:**
- Auto-start service on user login (not system boot)
- Restart service automatically on crashes
- Fix all identified bugs before production use
- Maintain backward compatibility with existing API
- Keep memory footprint reasonable (<100MB for typical usage)

**Non-Goals:**
- System-level daemon installation (remains user service)
- Multi-user support (one instance per user)
- Service discovery or clustering
- Windows/Linux autostart (macOS only for now)

## Decisions

### 1. Launchd vs Login Items

**Decision:** Use launchd LaunchAgent (not Login Items)

**Rationale:**
- Launchd provides automatic restart on failure
- Can delay startup until network is available
- Better logging integration
- Standard pattern for background services on macOS
- Login Items are for GUI applications

**Alternatives Considered:**
- Login Items: No automatic restart, harder to manage
- Cron @reboot: Deprecated on macOS, less reliable
- PM2/forever: Additional dependency, overkill for single service

### 2. Service Start Timing

**Decision:** RunAtLoad + KeepAlive for immediate start with restart on failure

**Rationale:**
- RunAtLoad starts service when user logs in
- KeepAlive ensures restart if process exits
- No complex scheduling needed
- User sees errors immediately on login (not hidden)

**Alternatives Considered:**
- StartInterval: Polling restart is wasteful
- StartCalendarInterval: Delayed startup not user-friendly
- SuccessfulExit=false: Would restart even on clean shutdown

### 3. Database Error Handling

**Decision:** Graceful degradation with retry logic

**Approach:**
- Check if ~/.claude/sessions.db exists before opening
- Retry failed reads with exponential backoff (1s, 2s, 4s)
- Return empty arrays if database unavailable after retries
- Log errors but don't crash the server
- Frontend shows "Database unavailable" state

**Rationale:**
- Database might not exist on fresh install
- File could be locked by another process
- Better to show degraded UI than crash entirely

**Alternatives Considered:**
- Crash on database error: Poor UX, causes restart loop
- Create database if missing: Outside scope (Claude owns DB schema)
- Wait indefinitely: Blocks server startup

### 4. SSE Race Condition Fix

**Decision:** Add connection debouncing + client-side deduplication

**Problem:** Multiple rapid reconnects cause duplicate events and state desync

**Approach:**
- Server: Track connection IDs, ignore events for closed connections
- Server: 100ms debounce on database polling to batch updates
- Client: Deduplicate events by ID within 1-second window
- Client: Full state refresh on reconnect (not incremental updates)

**Rationale:**
- Prevents event storms on network hiccups
- Full refresh is simpler than state reconciliation
- 100ms debounce is imperceptible to users

**Alternatives Considered:**
- WebSockets: More complex, not needed for one-way updates
- Long polling: Higher latency, more server load
- Optimistic client-side state: Complex, prone to bugs

### 5. Log Viewer Memory Fix

**Decision:** Streaming with pagination + virtual scrolling

**Current Problem:** Loads entire log file into memory, crashes on large files (>50MB)

**Approach:**
- Server: Stream log files in 64KB chunks
- Server: Add pagination API (offset + limit)
- Client: Virtual scrolling (only render visible lines)
- Client: Load initial 1000 lines, fetch more on scroll
- Add file size check: warn if >10MB before opening

**Rationale:**
- 64KB chunks fit comfortably in memory
- Virtual scrolling keeps DOM size constant
- Progressive loading improves perceived performance

**Alternatives Considered:**
- Tail only (last N lines): Users need full history
- External tool (less): Poor UX, need integrated viewer
- Truncate files: Lossy, violates principle of complete data

### 6. Directory Tree Refresh

**Decision:** Polling with smart invalidation

**Current Problem:** Tree builds once on load, never updates

**Approach:**
- Poll session database every 5 seconds
- Compare session count + newest timestamp to detect changes
- Rebuild tree only if changes detected
- Preserve expanded/collapsed state across rebuilds
- Add manual refresh button for immediate update

**Rationale:**
- 5-second polling is acceptable for background updates
- Smart invalidation avoids unnecessary rebuilds
- Manual refresh gives users control

**Alternatives Considered:**
- Filesystem watching: Overkill, database is source of truth
- SSE for tree updates: Adds complexity, polling is sufficient
- Invalidate on every SSE: Too aggressive, causes UI flicker

### 7. Task Control Feedback

**Decision:** Toast notifications + inline status updates

**Current Problem:** Operations succeed/fail silently

**Approach:**
- Show toast on operation start ("Starting task...")
- Update toast on completion (success/failure)
- Display error message from launchctl on failure
- Inline spinner on task card during operation
- Auto-refresh task status after 2 seconds

**Rationale:**
- Immediate feedback improves perceived responsiveness
- Error messages help debugging
- Status refresh confirms operation result

**Alternatives Considered:**
- Modal dialogs: Too disruptive for simple operations
- Status bar only: Easy to miss
- No feedback: Current problem, poor UX

## Risks / Trade-offs

**[Risk]** Launchd agent fails to start if port 3737 is in use  
**→ Mitigation:** Add KeepAlive.SuccessfulExit=false + check port availability in startup script, log clear error message

**[Risk]** Database locked by Claude Code prevents reads  
**→ Mitigation:** Open database with SQLITE_OPEN_READONLY flag, retry on SQLITE_BUSY with timeout

**[Risk]** Memory usage grows unbounded with many SSE connections  
**→ Mitigation:** Limit max connections to 10, close oldest on overflow, document limitation

**[Risk]** Virtual scrolling breaks copy/paste or search  
**→ Mitigation:** Implement custom copy handler, search operates on full data (not just rendered)

**[Risk]** Polling every 5 seconds on battery drains power  
**→ Mitigation:** Acceptable trade-off (minimal CPU), could add battery-aware throttling later

**[Trade-off]** Auto-restart on crash could hide persistent failures  
**→ Mitigation:** Log restart count, alert user if >3 restarts in 10 minutes

**[Trade-off]** User-level agent won't start until user logs in  
**→ Accept:** Intended behavior, service is for logged-in user

## Migration Plan

**Installation:**
1. Build production bundle: `npm run build`
2. Generate plist from template with user's home directory
3. Copy plist to `~/Library/LaunchAgents/com.anthropic.claude-admin.plist`
4. Load agent: `launchctl load ~/Library/LaunchAgents/com.anthropic.claude-admin.plist`
5. Verify service started: `launchctl list | grep claude-admin`

**Update Process:**
1. Unload current agent: `launchctl unload ~/Library/LaunchAgents/com.anthropic.claude-admin.plist`
2. Deploy new code
3. Reload agent: `launchctl load ~/Library/LaunchAgents/com.anthropic.claude-admin.plist`

**Rollback:**
- Unload agent: `launchctl unload ~/Library/LaunchAgents/com.anthropic.claude-admin.plist`
- Remove plist: `rm ~/Library/LaunchAgents/com.anthropic.claude-admin.plist`
- Start manually with previous version: `npm start`

**Monitoring:**
- Check logs: `tail -f ~/Library/Logs/claude-admin/stdout.log`
- Check status: `launchctl list com.anthropic.claude-admin`
- Test health: `curl http://localhost:3737/api/health`

## Open Questions

1. Should we add a system tray icon for quick access? (Likely no - keep it headless)
2. Do we need rate limiting on API endpoints? (Likely yes for production, add to future change)
3. Should logs rotate automatically? (Yes, add MaxFiles to launchd config)
4. What's the right balance for SSE connection limit? (Start with 10, monitor usage)
