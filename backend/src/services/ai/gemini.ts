import { GoogleGenerativeAI } from '@google/generative-ai';
import { AIService } from './index';
import { AIMessage, ContextSource } from '../../types';

export class GeminiService implements AIService {
  private genAI: GoogleGenerativeAI;
  private model: any;
  
  constructor(apiKey: string, modelName: string = 'gemini-3-pro') {
    this.genAI = new GoogleGenerativeAI(apiKey);
    // Map user-friendly names to actual API model names
    const modelMap: Record<string, string> = {
      'gemini-3-pro': 'gemini-3-pro',
      'gemini-3-deep-think': 'gemini-3-deep-think',
      'gemini-1.5-pro': 'gemini-1.5-pro',
      'gemini-1.5-flash': 'gemini-1.5-flash',
      'gemini-pro': 'gemini-pro'
    };
    const actualModelName = modelMap[modelName] || modelName;
    this.model = this.genAI.getGenerativeModel({ model: actualModelName });
  }
  
  async streamChat(
    history: AIMessage[],
    context: ContextSource[],
    onChunk: (chunk: string) => void,
    onTokenCount: (tokens: { input: number; output: number }) => void
  ): Promise<void> {
    // Build comprehensive system prompt with actual content
    let contextMessage = `You are an intelligent AI assistant specifically designed to help university students with their coursework. Your role is to:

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

    if (context.length > 0) {
      contextMessage += '## COURSE MATERIALS PROVIDED:\n\n';
      for (const source of context) {
        contextMessage += `### ${source.name}\n`;
        if (source.content) {
          contextMessage += `${source.content}\n\n`;
        }
      }
      contextMessage += '\n---\n\n';
    } else {
      contextMessage += '\nNote: No specific course materials have been uploaded yet. Provide general academic guidance.\n\n';
    }
    
    // Convert history to Gemini format
    const chat = this.model.startChat({
      history: history.slice(0, -1).map(h => ({
        role: h.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: h.content }]
      })),
      generationConfig: {
        maxOutputTokens: 4096,
      },
    });
    
    const lastMessage = history[history.length - 1];
    const prompt = contextMessage + lastMessage.content;
    
    const result = await chat.sendMessageStream(prompt);
    
    for await (const chunk of result.stream) {
      const chunkText = chunk.text();
      onChunk(chunkText);
    }
    
    // Gemini doesn't provide accurate token counts in streaming mode
    // Estimate based on text length (rough approximation: 1 token ≈ 4 characters)
    const estimatedInputTokens = Math.ceil(prompt.length / 4);
    const estimatedOutputTokens = Math.ceil((await result.response).text().length / 4);
    
    onTokenCount({ input: estimatedInputTokens, output: estimatedOutputTokens });
  }
  
  async generateCompletion(prompt: string, context?: string): Promise<string> {
    const fullPrompt = context ? `${context}\n\n${prompt}` : prompt;
    
    const result = await this.model.generateContent(fullPrompt);
    const response = await result.response;
    return response.text();
  }
  
  calculateCost(inputTokens: number, outputTokens: number): number {
    // Gemini pricing (as of Dec 2025)
    const pricing: Record<string, { input: number; output: number }> = {
      // Gemini 3 Series (2025) - Estimated pricing
      'gemini-3-pro': { input: 0.002 / 1000, output: 0.008 / 1000 },
      'gemini-3-deep-think': { input: 0.003 / 1000, output: 0.012 / 1000 },
      // Gemini 1.5 Series (Legacy)
      'gemini-1.5-pro': { input: 0.00125 / 1000, output: 0.005 / 1000 },
      'gemini-1.5-flash': { input: 0.000075 / 1000, output: 0.0003 / 1000 },
      'gemini-pro': { input: 0.000125 / 1000, output: 0.000375 / 1000 }
    };
    
    const modelPricing = pricing[this.model.model] || pricing['gemini-3-pro'];
    return (inputTokens * modelPricing.input) + (outputTokens * modelPricing.output);
  }
}



