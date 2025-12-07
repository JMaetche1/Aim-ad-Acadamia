import OpenAI from 'openai';
import { AIService } from './index';
import { AIMessage, ContextSource } from '../../types';

export class OpenAIService implements AIService {
  private client: OpenAI;
  private model: string;
  
  constructor(apiKey: string, model: string = 'gpt-4') {
    this.client = new OpenAI({ apiKey });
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
    
    const messages: any[] = [
      { role: 'system', content: systemPrompt }
    ];
    
    messages.push(...history.map(h => ({ role: h.role, content: h.content })));
    
    const stream = await this.client.chat.completions.create({
      model: this.model,
      messages,
      stream: true,
      stream_options: { include_usage: true }
    });
    
    let fullResponse = '';
    let inputTokens = 0;
    let outputTokens = 0;
    
    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || '';
      if (content) {
        fullResponse += content;
        onChunk(content);
      }
      
      // Get usage from final chunk
      if (chunk.usage) {
        inputTokens = chunk.usage.prompt_tokens;
        outputTokens = chunk.usage.completion_tokens;
      }
    }
    
    onTokenCount({ input: inputTokens, output: outputTokens });
  }
  
  async generateCompletion(prompt: string, context?: string): Promise<string> {
    const messages: any[] = [];
    
    if (context) {
      messages.push({ role: 'system', content: context });
    }
    
    messages.push({ role: 'user', content: prompt });
    
    const response = await this.client.chat.completions.create({
      model: this.model,
      messages
    });
    
    return response.choices[0].message.content || '';
  }
  
  calculateCost(inputTokens: number, outputTokens: number): number {
    const pricing: Record<string, { input: number; output: number }> = {
      // Frontier Models - GPT-5 Series (December 2025)
      'gpt-5.1': { input: 0.006 / 1000, output: 0.018 / 1000 },
      'gpt-5-pro': { input: 0.005 / 1000, output: 0.015 / 1000 },
      'gpt-5': { input: 0.004 / 1000, output: 0.012 / 1000 },
      'gpt-5-mini': { input: 0.0003 / 1000, output: 0.001 / 1000 },
      'gpt-5-nano': { input: 0.00008 / 1000, output: 0.0003 / 1000 },
      
      // GPT-4.1 - Smartest non-reasoning model
      'gpt-4.1': { input: 0.002 / 1000, output: 0.008 / 1000 },
      
      // O-Series Reasoning Models (2025)
      'o3': { input: 0.02 / 1000, output: 0.08 / 1000 },
      'o3-mini': { input: 0.004 / 1000, output: 0.016 / 1000 },
      'o1': { input: 0.015 / 1000, output: 0.06 / 1000 },
      'o1-preview': { input: 0.015 / 1000, output: 0.06 / 1000 },
      'o1-mini': { input: 0.003 / 1000, output: 0.012 / 1000 },
      
      // GPT-4 Series (Legacy)
      'gpt-4o': { input: 0.0025 / 1000, output: 0.01 / 1000 },
      'gpt-4o-mini': { input: 0.00015 / 1000, output: 0.0006 / 1000 },
      'gpt-4-turbo': { input: 0.01 / 1000, output: 0.03 / 1000 },
      'gpt-4-turbo-preview': { input: 0.01 / 1000, output: 0.03 / 1000 },
      'gpt-4': { input: 0.03 / 1000, output: 0.06 / 1000 },
      
      // GPT-3.5 Series (Legacy)
      'gpt-3.5-turbo': { input: 0.0005 / 1000, output: 0.0015 / 1000 },
      'gpt-3.5-turbo-16k': { input: 0.003 / 1000, output: 0.004 / 1000 }
    };
    
    const modelPricing = pricing[this.model] || pricing['gpt-5'];
    return (inputTokens * modelPricing.input) + (outputTokens * modelPricing.output);
  }
}



