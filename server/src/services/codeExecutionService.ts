import axios from 'axios';
import { ProgrammingLanguage } from '../entities/CodeRun';
import { logger } from '../utils/logger';

interface ExecutionResult {
  stdout: string;
  stderr: string;
  exitCode: number;
  executionTime: number;
  memoryUsage: number;
}

const LANGUAGE_IDS = {
  [ProgrammingLanguage.JAVASCRIPT]: 63, // Node.js
  [ProgrammingLanguage.PYTHON]: 71,     // Python 3
  [ProgrammingLanguage.JAVA]: 62,       // Java
  [ProgrammingLanguage.CPP]: 54,        // C++
  [ProgrammingLanguage.C]: 50           // C
};

export const executeCode = async (
  language: ProgrammingLanguage,
  sourceCode: string,
  stdin?: string
): Promise<ExecutionResult> => {
  try {
    const languageId = LANGUAGE_IDS[language];
    if (!languageId) {
      throw new Error(`Unsupported language: ${language}`);
    }

    // Submit code for execution
    const submitResponse = await axios.post(
      `${process.env.JUDGE0_API_URL}/submissions`,
      {
        language_id: languageId,
        source_code: sourceCode,
        stdin: stdin || '',
        wait: true,
        cpu_time_limit: 5, // 5 seconds
        memory_limit: 128000, // 128MB
        wall_time_limit: 10 // 10 seconds
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'X-RapidAPI-Key': process.env.JUDGE0_API_KEY,
          'X-RapidAPI-Host': 'judge0-ce.p.rapidapi.com'
        }
      }
    );

    const submission = submitResponse.data;
    
    // If not waiting for result, poll for completion
    let result = submission;
    if (!result.stdout && !result.stderr && result.status?.id <= 2) {
      // Poll for result
      const token = result.token;
      let attempts = 0;
      const maxAttempts = 10;
      
      while (attempts < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1 second
        
        const pollResponse = await axios.get(
          `${process.env.JUDGE0_API_URL}/submissions/${token}`,
          {
            headers: {
              'X-RapidAPI-Key': process.env.JUDGE0_API_KEY,
              'X-RapidAPI-Host': 'judge0-ce.p.rapidapi.com'
            }
          }
        );
        
        result = pollResponse.data;
        
        if (result.status?.id > 2) { // Completed
          break;
        }
        
        attempts++;
      }
    }

    return {
      stdout: result.stdout ? Buffer.from(result.stdout, 'base64').toString() : '',
      stderr: result.stderr ? Buffer.from(result.stderr, 'base64').toString() : '',
      exitCode: result.status?.id === 3 ? 0 : (result.status?.id || 1),
      executionTime: parseFloat(result.time || '0'),
      memoryUsage: parseInt(result.memory || '0')
    };
  } catch (error) {
    logger.error('Code execution failed:', error);
    
    if (axios.isAxiosError(error)) {
      throw new Error(`Execution service error: ${error.response?.data?.message || error.message}`);
    }
    
    throw new Error('Code execution failed');
  }
};