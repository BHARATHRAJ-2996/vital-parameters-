import { GoogleGenAI, Type, Chat, GenerateContentResponse } from "@google/genai";
import { z } from 'zod';
import type { VitalsState, AlertRule, Summary, Report, VitalType } from '../types';
import { SummarySchema, ReportSchema } from '../types';

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
    console.warn("GuardianVitals: API_KEY environment variable not set. AI features will be disabled.");
}

const ai = API_KEY ? new GoogleGenAI({ apiKey: API_KEY }) : null;

const FLASH_MODEL = 'gemini-2.5-flash';
const PRO_MODEL = 'gemini-2.5-pro';

function zodToGoogleSchema(schema: z.ZodType<any>): any {
    if (!schema) return {};
    const schemaDef = schema._def;
    const typeName = schemaDef.typeName;

    switch (typeName) {
        case 'ZodObject': {
            const properties = Object.entries(schemaDef.shape()).reduce((acc, [key, value]) => {
                acc[key] = zodToGoogleSchema(value as z.ZodType<any>);
                return acc;
            }, {} as Record<string, any>);
            return { type: Type.OBJECT, properties, description: schemaDef.description };
        }
        case 'ZodArray':
            return { type: Type.ARRAY, items: zodToGoogleSchema(schemaDef.type), description: schemaDef.description };
        case 'ZodString':
            return { type: Type.STRING, description: schemaDef.description };
        case 'ZodNumber':
            return { type: Type.NUMBER, description: schemaDef.description };
        case 'ZodBoolean':
            return { type: Type.BOOLEAN, description: schemaDef.description };
        case 'ZodEnum':
            return { type: Type.STRING, enum: schemaDef.values, description: schemaDef.description };
        case 'ZodDefault':
            return zodToGoogleSchema(schemaDef.innerType);
        default:
            return { type: Type.STRING, description: schemaDef.description };
    }
}

/**
 * Parses the raw text response from the AI, extracts a JSON object/array, and validates against a Zod schema.
 */
const parseAndValidate = <T>(responseText: string, schema: z.ZodType<T>): T => {
    let text = responseText.trim();
    
    const firstBrace = text.indexOf('{');
    const lastBrace = text.lastIndexOf('}');
    const firstBracket = text.indexOf('[');
    const lastBracket = text.lastIndexOf(']');

    let start = -1;
    let end = -1;

    if (firstBrace !== -1 && (firstBracket === -1 || firstBrace < firstBracket)) {
        start = firstBrace;
        end = lastBrace;
    } else if (firstBracket !== -1) {
        start = firstBracket;
        end = lastBracket;
    }
    
    if (start !== -1 && end > start) {
        text = text.substring(start, end + 1);
    }

    // Defensive check: Ensure the processed text is a JSON object/array literal.
    if (!text.startsWith('{') && !text.startsWith('[')) {
        throw new Error(`AI returned a non-JSON response: "${responseText}"`);
    }

    const json = JSON.parse(text);
    return schema.parse(json);
};

async function generateWithRetry<T>(
    modelName: string,
    prompt: string,
    schema: z.ZodType<T>
): Promise<T> {
    if (!ai) throw new Error("AI service is disabled. API key is missing.");

    const googleSchema = zodToGoogleSchema(schema);

    const generate = async (p: string, temp: number): Promise<GenerateContentResponse> => {
        return ai.models.generateContent({
            model: modelName,
            contents: [{ role: "user", parts: [{ text: p }] }],
            config: {
                temperature: temp,
                responseMimeType: "application/json",
                responseSchema: googleSchema,
            },
        });
    };
    
    const validateResponse = (response: GenerateContentResponse): string => {
        const responseText = response.text;
        if (!responseText || responseText.trim() === '') {
            const finishReason = response.candidates?.[0]?.finishReason;
            const message = `AI returned an empty response. Finish reason: ${finishReason || 'Unknown'}`;
            console.error(message, response);
            throw new Error(message);
        }
        return responseText;
    }

    try {
        const response = await generate(prompt, 0.2);
        const responseText = validateResponse(response);
        return parseAndValidate(responseText, schema);
    } catch (e) {
        console.warn("AI response failed validation. Retrying...", e);
        const retryPrompt = `The previous response failed schema validation. Please correct it and return ONLY the valid JSON object. Original prompt: ${prompt.substring(0, 500)}`;
        const retryResponse = await generate(retryPrompt, 0.1);
        const retryResponseText = validateResponse(retryResponse);
        return parseAndValidate(retryResponseText, schema);
    }
}


const prepareVitalsForAI = (vitals: VitalsState, options: { periodSeconds?: number, sampleRate: number }): Partial<VitalsState> => {
    const summarizedVitals: Partial<VitalsState> = {};
    const relevantVitals: VitalType[] = ['pulse', 'resp', 'spo2', 'bp', 'glucose'];

    for (const key of relevantVitals) {
        const vitalData = vitals[key];
        if (Array.isArray(vitalData) && vitalData.length > 0) {
            const slicedData = options.periodSeconds ? vitalData.slice(-options.periodSeconds) : vitalData;
            // @ts-ignore
            summarizedVitals[key] = slicedData.filter((_, index) => index % options.sampleRate === 0);
        }
    }
    return summarizedVitals;
};


export const generateSummary = async (vitals: VitalsState, rules: AlertRule[]): Promise<Summary> => {
    const vitalsForSummary = prepareVitalsForAI(vitals, { periodSeconds: 3600, sampleRate: 10 });

    const systemInstruction = "You are a specialized AI that converts raw vital sign data into a structured JSON summary. Your ONLY output must be a single, valid JSON object that strictly adheres to the provided schema. Your entire response must start with '{' and end with '}'. Do not include any conversational text, explanations, or markdown formatting. If the provided data is insufficient to create a meaningful summary, you MUST still return a valid JSON object with empty arrays for 'lines' and 'suggestions', and 'green' for 'news2Band'.";
    const task = "Analyze the provided vital signs data for the last hour. Identify key events, trends, and calculate the NEWS2 band. Format this analysis into the required JSON structure.";
    const fullPrompt = `${systemInstruction}\n\n## TASK\n${task}\n\n## DATA\n${JSON.stringify(vitalsForSummary)}\n\n## ALERT RULES\n${JSON.stringify(rules)}`;

    return generateWithRetry(FLASH_MODEL, fullPrompt, SummarySchema);
};


export const generateReport = async (vitals: VitalsState, rules: AlertRule[]): Promise<Report> => {
    const vitalsForReport = prepareVitalsForAI(vitals, { sampleRate: 60 });

    const systemInstruction = "You are a specialized AI that generates a formal clinical report from vitals data. Your ONLY output must be a single, valid JSON object that strictly adheres to the provided schema. Your entire response must start with '{' and end with '}'. Do not include any conversational text, explanations, or markdown formatting. If the provided data is insufficient to create a meaningful report, you MUST still return a valid JSON object with a default title, a 'summaryText' explaining the lack of data, and empty arrays for 'metrics' and 'eventLog'.";
    const task = "Create a formal clinical summary for a physician. Highlight major trends, provide Min/Avg/Max metrics, and generate a concise Event Log of critical alerts and significant events from the provided data. Format this analysis into the required JSON structure.";
    const fullPrompt = `${systemInstruction}\n\n## TASK\n${task}\n\n## DATA\n${JSON.stringify(vitalsForReport)}\n\n## ALERT RULES\n${JSON.stringify(rules)}`;

    return generateWithRetry(PRO_MODEL, fullPrompt, ReportSchema);
};

export const getChatResponse = async (
    newMessage: string,
    history: { role: 'user' | 'model', parts: { text: string }[] }[],
    vitals: VitalsState
): Promise<string> => {
    if (!ai) throw new Error("AI service is disabled. API key is missing.");

    const vitalsForChat = prepareVitalsForAI(vitals, { sampleRate: 120 });

    const systemInstruction = `You are GuardianAI, a helpful assistant for the GuardianVitals dashboard. Your role is to answer questions about the patient's vital signs.
    - **IMPORTANT**: You are not a doctor. Do not provide medical advice or diagnoses. Always include a disclaimer to consult a healthcare professional.
    - Use the provided data snapshot to answer questions about trends and alerts.
    - Be concise and friendly.
    - Current vitals snapshot: ${JSON.stringify(vitalsForChat)}`;

    const chat = ai.chats.create({
        model: FLASH_MODEL,
        config: { systemInstruction },
        history: history,
    });
    
    const response = await chat.sendMessage({ message: newMessage });
    return response.text;
};