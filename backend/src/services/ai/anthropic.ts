import Anthropic from '@anthropic-ai/sdk';
import { AIService } from './index';
import { AIMessage, ContextSource } from '../../types';

export class AnthropicService implements AIService {
  private client: Anthropic;
  private model: string;
  
  constructor(apiKey: string, model: string = 'claude-3-5-sonnet-20241022') {
    this.client = new Anthropic({ apiKey });
    this.model = model;
  }
  
  async streamChat(
    history: AIMessage[],
    context: ContextSource[],
    onChunk: (chunk: string) => void,
    onTokenCount: (tokens: { input: number; output: number }) => void
  ): Promise<void> {
    // Build comprehensive system prompt
    let systemPrompt = `You are an intelligent AI assistant specifically designed to help university students with their coursework. Your role is to:

1. Answer questions based PRIMARILY on the provided course materials
2. Help students understand concepts from their syllabus, lecture notes, and assignments
3. Provide clear, accurate explanations that reference the course content
4. Guide students toward deeper understanding rather than just giving answers
5. Stay focused on the course context and materials provided

When answering:
- Always cite specific course materials when relevant (e.g., "According to the syllabus...")
- For questions about grading, assessment breakdown, course policies, or scheduling, ALWAYS check the SYLLABUS first
- If the answer isn't in the provided materials, say so and offer general knowledge as a supplement
- Be encouraging and educational in your tone
- Help students learn HOW to think about problems, not just WHAT the answer is

IMPORTANT: The course materials below contain the COMPLETE TEXT from uploaded files. Read them carefully to answer questions accurately.

`;

    // Add actual course content
    if (context.length > 0) {
      systemPrompt += '\n## COURSE MATERIALS PROVIDED:\n\n';
      for (const source of context) {
        systemPrompt += `### ${source.name}\n`;
        if (source.content) {
          systemPrompt += `${source.content}\n\n`;
        }
      }
      systemPrompt += '\n---\n\n';
    } else {
      systemPrompt += '\nNote: No specific course materials have been uploaded yet. Provide general academic guidance.\n\n';
    }
    
    // Remove system messages from history (Anthropic uses separate system parameter)
    const messages = history
      .filter(h => h.role !== 'system')
      .map(h => ({ role: h.role as 'user' | 'assistant', content: h.content }));
    
    const stream = await this.client.messages.stream({
      model: this.model,
      max_tokens: 4096,
      system: systemPrompt,
      messages
    });
    
    let inputTokens = 0;
    let outputTokens = 0;
    
    for await (const chunk of stream) {
      if (chunk.type === 'content_block_delta' && chunk.delta.type === 'text_delta') {
        onChunk(chunk.delta.text);
      } else if (chunk.type === 'message_start') {
        inputTokens = chunk.message.usage.input_tokens;
      } else if (chunk.type === 'message_delta') {
        outputTokens = chunk.usage.output_tokens;
      }
    }
    
    onTokenCount({ input: inputTokens, output: outputTokens });
  }
  
  async generateCompletion(prompt: string, context?: string): Promise<string> {
    const systemPrompt = context || 'You are a helpful AI tutor for university courses.';
    
    const message = await this.client.messages.create({
      model: this.model,
      max_tokens: 4096,
      system: systemPrompt,
      messages: [{ role: 'user', content: prompt }]
    });
    
    return message.content[0].type === 'text' ? message.content[0].text : '';
  }
  
  calculateCost(inputTokens: number, outputTokens: number): number {
    const pricing: Record<string, { input: number; output: number }> = {
      'claude-3-5-sonnet-20241022': { input: 0.003 / 1000, output: 0.015 / 1000 },
      'claude-3-opus-20240229': { input: 0.015 / 1000, output: 0.075 / 1000 },
      'claude-3-sonnet-20240229': { input: 0.003 / 1000, output: 0.015 / 1000 },
      'claude-3-haiku-20240307': { input: 0.00025 / 1000, output: 0.00125 / 1000 }
    };
    
    const modelPricing = pricing[this.model] || pricing['claude-3-5-sonnet-20241022'];
    return (inputTokens * modelPricing.input) + (outputTokens * modelPricing.output);
  }
}



