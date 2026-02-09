// services/HumanizationService.js
// V14: MULTI-MODE (Research Paper, Story, & Lesson)
import OpenAI from "openai";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const MODEL = "gpt-4o-mini";

// 1. SELECTIVE VOCABULARY BY MODE
const MAPPING = {
    academic: { "furthermore": "also", "moreover": "plus", "utilize": "use" },
    casual: { "suddenly": "out of nowhere", "immediately": "right away", "realized": "finally got it" }
};

// 2. INTENT DETECTOR
function detectMode(text) {
    const academicKeywords = /abstract|research|keywords|1\.\s+Introduction|analysis|theory/i;
    const lessonKeywords = /objective|learning|student|lesson|summary|outcome|practice/i;
    
    if (academicKeywords.test(text)) return "ACADEMIC";
    if (lessonKeywords.test(text)) return "LESSON";
    return "STORY"; // Default to Story if others don't match
}

// 3. GPT PERSONALITY LOGIC
async function callHumanGPT(text, mode) {
    let systemPrompt = "";

    switch(mode) {
        case "ACADEMIC":
            systemPrompt = `You are a student rewriting a research paper. Keep it professional but simple. 
            Use "it seems" or "probably". NO CONTRACTIONS (do not, is not). 
            Keep the exact same length. DO NOT ADD HEADERS.`;
            break;
        case "LESSON":
            systemPrompt = `You are a teacher explaining a topic to a student. Use clear, helpful language. 
            Use 'Basically' or 'Keep in mind'. Make it sound encouraging but educational.`;
            break;
        case "STORY":
            systemPrompt = `You are a creative writer. Use sensory details and varied sentence lengths. 
            Use 'you know' or 'I mean'. Make it flow like a personal journal or a novel.`;
            break;
    }

    const response = await client.chat.completions.create({
        model: MODEL,
        messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: `Humanize this text perfectly. Keep it the same length:\n\n${text}` }
        ],
        temperature: 0.85,
        presence_penalty: 1.5,
    });
    return response.choices[0].message.content;
}

// 4. MAIN EXPORT
export async function humanizeText(input) {
    let text = typeof input === "string" ? input : (input?.text || "");
    if (!text.trim()) return "";

    const mode = detectMode(text);
    console.log(`--- MODE DETECTED: ${mode} ---`); // Helps you debug in terminal

    const lines = text.split(/\n+/).filter(l => l.trim());
    let output = [];

    for (let line of lines) {
        // Skip headers and bullet points so they don't get messed up
        const isHeader = /^(\d\.?|[A-Z][a-z]+)\s+[A-Z][a-z]+/.test(line) && line.split(' ').length < 5;
        const isKeywords = /^Keywords:/i.test(line);

        if (isHeader || isKeywords) {
            output.push(line.trim());
            continue;
        }

        try {
            let processed = await callHumanGPT(line, mode);

            // Apply Vocabulary Swaps based on mode
            const currentMap = mode === "ACADEMIC" ? MAPPING.academic : MAPPING.casual;
            Object.keys(currentMap).forEach(key => {
                const regex = new RegExp(`\\b${key}\\b`, 'gi');
                processed = processed.replace(regex, currentMap[key]);
            });

            // Random "Human Interjection"
            if (Math.random() < 0.12) {
                const filler = mode === "ACADEMIC" ? " honestly," : " you know,";
                processed = processed.replace(", ", `,${filler} `);
            }

            output.push(processed);
        } catch (err) {
            output.push(line);
        }
    }

    return output.join('\n\n');
}