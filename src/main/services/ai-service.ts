import { AppSettings, ParsedTask } from '../../shared/types';

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface ChatResponse {
  content: string;
}

export class AIService {
  private settings: AppSettings;

  constructor(settings: AppSettings) {
    this.settings = settings;
  }

  updateSettings(settings: AppSettings) {
    this.settings = settings;
  }

  private getApiKey(): string {
    if (this.settings.openaiApiKey) return this.settings.openaiApiKey;
    return process.env.OPENAI_API_KEY || '';
  }

  async testConnection(): Promise<{ ok: boolean; message: string }> {
    if (this.settings.aiProvider === 'none') {
      return { ok: false, message: 'No AI provider configured' };
    }

    try {
      const response = await this.chat([{ role: 'user', content: 'Say "ok" and nothing else.' }]);
      if (response.content) {
        return { ok: true, message: `Connected. Response: ${response.content.slice(0, 50)}` };
      }
      return { ok: false, message: 'Empty response from model' };
    } catch (e: any) {
      return { ok: false, message: e.message || 'Connection failed' };
    }
  }

  private async chat(messages: ChatMessage[]): Promise<ChatResponse> {
    if (this.settings.aiProvider === 'openai') {
      return this.chatOpenAI(messages);
    } else if (this.settings.aiProvider === 'ollama') {
      return this.chatOllama(messages);
    }
    throw new Error('No AI provider configured');
  }

  private async chatOpenAI(messages: ChatMessage[]): Promise<ChatResponse> {
    const apiKey = this.getApiKey();
    if (!apiKey) throw new Error('OpenAI API key not configured');

    const baseUrl = this.settings.openaiBaseUrl || 'https://api.openai.com/v1';
    const model = this.settings.openaiModel || 'gpt-4o-mini';

    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.3,
        max_tokens: 4096,
      }),
    });

    if (!res.ok) {
      const errorBody = await res.text();
      throw new Error(`OpenAI API error (${res.status}): ${errorBody}`);
    }

    const data = await res.json();
    return { content: data.choices[0]?.message?.content || '' };
  }

  private async chatOllama(messages: ChatMessage[]): Promise<ChatResponse> {
    const endpoint = this.settings.ollamaEndpoint || 'http://localhost:11434';
    const model = this.settings.ollamaModel || 'llama3.2';

    const res = await fetch(`${endpoint}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages,
        stream: false,
      }),
    });

    if (!res.ok) {
      const errorBody = await res.text();
      throw new Error(`Ollama API error (${res.status}): ${errorBody}`);
    }

    const data = await res.json();
    return { content: data.message?.content || '' };
  }

  async parseTasks(rawText: string): Promise<ParsedTask[]> {
    if (this.settings.aiProvider === 'none') {
      return this.fallbackParseTasks(rawText);
    }

    const systemPrompt = `You are a task parsing assistant. Given messy, unstructured text describing work items, parse them into structured tasks.

Return a JSON array of task objects. Each object must have exactly these fields:
- title: string (concise task title)
- description: string (brief description)
- project: string (inferred project name or "General")
- category: string (one of: research, writing, collaboration, meeting, admin, reading, coding, review, reporting, personal)
- priority: string (one of: low, medium, high, critical)
- estimatedMinutes: number (realistic estimate, 30-240 range typical)
- dueDate: string | null (ISO date like "2026-04-18" if inferable, null otherwise. Today is ${new Date().toISOString().slice(0, 10)})
- expectedDeliverable: string (what tangible output this task should produce)
- energyType: string (deep or shallow)
- tags: string[] (relevant tags)
- recurrenceRule: string | null (one of: daily, weekly, biweekly, monthly, or null)
- confidence: number (0.0 to 1.0, how confident you are in the parsing)

Return ONLY valid JSON, no markdown fences, no explanation.`;

    try {
      const response = await this.chat([
        { role: 'system', content: systemPrompt },
        { role: 'user', content: rawText },
      ]);
      return JSON.parse(response.content);
    } catch (e) {
      console.error('AI parse failed, using fallback:', e);
      return this.fallbackParseTasks(rawText);
    }
  }

  private fallbackParseTasks(rawText: string): ParsedTask[] {
    const lines = rawText.split('\n').map(l => l.replace(/^[-*•\d.)\s]+/, '').trim()).filter(Boolean);
    return lines.map(line => ({
      title: line.slice(0, 100),
      description: '',
      project: 'General',
      category: 'research',
      priority: 'medium' as const,
      estimatedMinutes: 60,
      dueDate: null,
      expectedDeliverable: '',
      energyType: 'deep' as const,
      tags: [],
      recurrenceRule: null,
      confidence: 0.3,
    }));
  }

  async decompose(taskTitle: string, taskDescription: string): Promise<ParsedTask[]> {
    if (this.settings.aiProvider === 'none') {
      return this.fallbackDecompose(taskTitle);
    }

    const systemPrompt = `You are a task decomposition assistant for academic/professional work. Given a complex task, break it into smaller, actionable subtasks that can each be done in 30-120 minutes.

Return a JSON array of subtask objects with the same schema as task parsing:
- title, description, project, category, priority, estimatedMinutes, dueDate, expectedDeliverable, energyType, tags, recurrenceRule, confidence

Return ONLY valid JSON, no markdown fences.`;

    try {
      const response = await this.chat([
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `Task: ${taskTitle}\nDescription: ${taskDescription}\n\nBreak this into smaller subtasks.` },
      ]);
      return JSON.parse(response.content);
    } catch (e) {
      console.error('AI decompose failed, using fallback:', e);
      return this.fallbackDecompose(taskTitle);
    }
  }

  private fallbackDecompose(title: string): ParsedTask[] {
    const subtasks = [
      `Review existing materials for: ${title}`,
      `Draft initial content for: ${title}`,
      `Revise and polish: ${title}`,
      `Final review and submit: ${title}`,
    ];
    return subtasks.map(t => ({
      title: t,
      description: '',
      project: 'General',
      category: 'research',
      priority: 'medium' as const,
      estimatedMinutes: 60,
      dueDate: null,
      expectedDeliverable: '',
      energyType: 'deep' as const,
      tags: [],
      recurrenceRule: null,
      confidence: 0.2,
    }));
  }

  async generateWeeklySummary(completedTasks: string[], inProgressTasks: string[], upcomingTasks: string[]): Promise<string> {
    if (this.settings.aiProvider === 'none') {
      return this.fallbackWeeklySummary(completedTasks, inProgressTasks, upcomingTasks);
    }

    const systemPrompt = `You are a professional academic/research weekly summary writer. Generate a concise, clear weekly progress report based on the completed tasks, in-progress tasks, and upcoming tasks provided.

Format the output as a clean markdown report with sections:
## Completed This Week
## In Progress
## Risks / Blockers
## Next Week Plan

Be concise and professional.`;

    const userContent = `Completed tasks:\n${completedTasks.map(t => `- ${t}`).join('\n') || '- None'}\n\nIn-progress tasks:\n${inProgressTasks.map(t => `- ${t}`).join('\n') || '- None'}\n\nUpcoming tasks:\n${upcomingTasks.map(t => `- ${t}`).join('\n') || '- None'}`;

    try {
      const response = await this.chat([
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userContent },
      ]);
      return response.content;
    } catch (e) {
      console.error('AI summary failed, using fallback:', e);
      return this.fallbackWeeklySummary(completedTasks, inProgressTasks, upcomingTasks);
    }
  }

  private fallbackWeeklySummary(completed: string[], inProgress: string[], upcoming: string[]): string {
    return `## Completed This Week\n${completed.map(t => `- ${t}`).join('\n') || '- None'}\n\n## In Progress\n${inProgress.map(t => `- ${t}`).join('\n') || '- None'}\n\n## Risks / Blockers\n- (Review manually)\n\n## Next Week Plan\n${upcoming.map(t => `- ${t}`).join('\n') || '- (Plan pending)'}`;
  }
}
