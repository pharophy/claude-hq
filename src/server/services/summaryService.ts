interface ConversationMessage {
  role: 'user' | 'assistant';
  content: string;
}

export class SummaryService {
  async generateSessionSummary(conversation: ConversationMessage[]): Promise<string> {
    try {
      const userMessages = conversation
        .filter(msg => msg.role === 'user')
        .map(msg => msg.content.trim())
        .filter(content => content.length > 0);

      if (userMessages.length === 0) {
        return 'Empty session';
      }

      return this.inferPurpose(userMessages);
    } catch (error) {
      console.error('Error generating summary:', error);
      return 'Error generating summary';
    }
  }

  private inferPurpose(userMessages: string[]): string {
    const commands = new Set<string>();
    const mainTopics: string[] = [];
    const allText = userMessages.join(' ').toLowerCase();

    // First, detect patterns across the entire conversation
    const overallPurpose = this.detectOverallPattern(allText, userMessages);
    if (overallPurpose) {
      return overallPurpose;
    }

    for (const msg of userMessages) {
      const trimmed = msg.trim();

      // Skip empty messages
      if (trimmed.length < 5) continue;

      // Skip meta messages about the tool itself
      if (/summary|XML|base directory|skill:|restart the|instead it says|for example this|could say|think about what/i.test(trimmed)) continue;

      // Extract slash commands
      if (trimmed.match(/\/([a-z-:]+)/)) {
        const cmdMatch = trimmed.match(/\/([a-z-:]+)/);
        if (cmdMatch) commands.add(cmdMatch[1]);
        continue;
      }

      // Clean content
      const cleaned = trimmed.replace(/<[^>]+>/g, '').trim();

      // Skip error messages and logs
      if (/^(error|GET |POST |http|TypeError)/i.test(cleaned)) continue;

      // Extract any message with substance
      if (cleaned.length >= 20) {
        const topic = cleaned.split(/\n\n/)[0].split(/[.!?]\n/)[0].trim();
        if (topic.length >= 15) {
          mainTopics.push(topic);
        }
      }
    }

    // Build summary
    const parts: string[] = [];

    // Add command purposes
    if (commands.size > 0) {
      const cmdPurpose = this.inferFromCommands([...commands]);
      if (cmdPurpose) parts.push(cmdPurpose);
    }

    // Add main topic
    if (mainTopics.length > 0) {
      parts.push(mainTopics[0]);
    }

    // Add later topic if significantly different
    if (mainTopics.length > 2) {
      const last = mainTopics[mainTopics.length - 1];
      if (!mainTopics[0].toLowerCase().includes(last.substring(0, 15).toLowerCase())) {
        parts.push(`Then: ${last}`);
      }
    }

    // NO GENERIC FALLBACK - always extract actual content
    if (parts.length === 0) {
      for (const msg of userMessages) {
        const cleaned = msg.replace(/<[^>]+>/g, '').trim();
        if (cleaned.length > 0) {
          return cleaned.substring(0, 120);
        }
      }
      return 'Empty session';
    }

    return parts.join('. ');
  }

  private detectOverallPattern(allText: string, userMessages: string[]): string | null {
    // Detect recurring themes and extract key entities

    // Pattern: Working on specific project/feature
    const projectMatch = allText.match(/\b(claude-hq|admin interface|dashboard|app|website|api|service)\b/i);
    const actionMatches = allText.match(/\b(fix|debug|improve|build|create|add|implement|update|refactor|setup)\b/gi);
    const featureMatches = allText.match(/\b(ux|ui|interface|session|history|summary|resume|error|bug|feature|authentication|login|database)\b/gi);

    if (projectMatch && (actionMatches || featureMatches)) {
      const project = projectMatch[0];

      // Get most common action
      const actions = actionMatches ? [...new Set(actionMatches.map(a => a.toLowerCase()))] : [];
      const actionCounts = new Map<string, number>();
      actions.forEach(a => actionCounts.set(a, (actionCounts.get(a) || 0) + 1));
      const topAction = [...actionCounts.entries()].sort((a, b) => b[1] - a[1])[0];

      // Get top features
      const features = featureMatches ? [...new Set(featureMatches.map(f => f.toLowerCase()))] : [];
      const featureCounts = new Map<string, number>();
      features.forEach(f => featureCounts.set(f, (featureCounts.get(f) || 0) + 1));
      const topFeatures = [...featureCounts.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(f => f[0]);

      if (topAction && topFeatures.length > 0) {
        const action = topAction[0];
        const featureText = topFeatures.length === 1
          ? topFeatures[0]
          : topFeatures.length === 2
          ? `${topFeatures[0]} and ${topFeatures[1]}`
          : topFeatures.slice(0, 2).join(' and ');

        return `${action.charAt(0).toUpperCase() + action.slice(1)} ${project} ${featureText}`;
      }
    }

    // Pattern: Multiple related questions/tasks about same topic
    const topics = new Set<string>();
    for (const msg of userMessages) {
      const cleaned = msg.toLowerCase().replace(/<[^>]+>/g, '');
      const nouns = cleaned.match(/\b(session|summary|history|error|api|server|database|interface|component|feature|bug|test|authentication|user|admin)\b/g);
      if (nouns) nouns.forEach(n => topics.add(n));
    }

    if (topics.size >= 3 && userMessages.length >= 5) {
      // Find the most relevant topics
      const topicCounts = new Map<string, number>();
      topics.forEach(t => {
        const count = allText.split(t).length - 1;
        topicCounts.set(t, count);
      });

      const topTopics = [...topicCounts.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 2)
        .map(t => t[0]);

      return `Working on ${topTopics.join(' and ')} features`;
    }

    return null;
  }

  private inferFromCommands(commands: string[]): string {
    const purposes: string[] = [];

    // Note-taking and documentation commands
    if (commands.includes('ocr-notes')) {
      purposes.push('Processed scanned notes with OCR');
    }

    // OpenSpec workflow
    if (commands.includes('opsx:propose') || commands.includes('propose')) {
      purposes.push('Designed feature proposal with OpenSpec');
    }
    if (commands.includes('opsx:apply') || commands.includes('apply')) {
      purposes.push('Implemented planned tasks from OpenSpec');
    }
    if (commands.includes('opsx:explore') || commands.includes('explore')) {
      purposes.push('Explored and clarified requirements');
    }
    if (commands.includes('opsx:archive') || commands.includes('archive')) {
      purposes.push('Archived completed work');
    }

    // Development workflow
    if (commands.includes('test')) {
      purposes.push('Ran test suite');
    }
    if (commands.includes('review')) {
      purposes.push('Conducted code review');
    }
    if (commands.includes('security-review')) {
      purposes.push('Security audit of changes');
    }

    // Project management
    if (commands.includes('init')) {
      purposes.push('Initialized project documentation');
    }

    // If we recognized commands but didn't map them, show them
    if (purposes.length === 0 && commands.length > 0) {
      return `Ran commands: ${commands.map(c => `/${c}`).join(', ')}`;
    }

    return purposes.join('. ');
  }
}
