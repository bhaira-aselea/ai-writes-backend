// services/HumanizationService.js
import OpenAI from "openai";
import { MAX_TEXT_LENGTH } from "../configs/constants.js";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";
const MAX_RETRIES = 3;

function fallbackHumanization(text) {
    let result = text.replace(/\s+/g, " ").trim();
    return result.length > MAX_TEXT_LENGTH ? result.substring(0, MAX_TEXT_LENGTH).trim() : result;
}

function injectHumanPatterns(text) {
    let result = text;
    
    // Apply contractions (with intentional inconsistency)
    const replacements = [
        [/\bis not\b/gi, "isnt"],
        [/\bwill not\b/gi, "wont"],
        [/\bcan not\b/gi, "cant"],
        [/\bdo not\b/gi, "dont"],
        [/\bdid not\b/gi, "didnt"],
        [/\bdoes not\b/gi, "doesnt"],
        [/\bhave not\b/gi, "havent"],
        [/\bhas not\b/gi, "hasnt"],
        [/\bwould not\b/gi, "wouldnt"],
        [/\bcould not\b/gi, "couldnt"],
        [/\bshould not\b/gi, "shouldnt"],
        [/\bwould have\b/gi, "wouldve"],
        [/\bcould have\b/gi, "couldve"],
        [/\bshould have\b/gi, "shouldve"],
        [/\bit is\b/gi, "its"],
        [/\bthere is\b/gi, "theres"],
        [/\bi am\b/gi, "im"],
        [/\byou are\b/gi, "youre"],
        [/\bwe are\b/gi, "were"],
        [/\bthey are\b/gi, "theyre"],
        [/\bi will\b/gi, "ill"],
        [/\byou will\b/gi, "youll"],
        [/\bi have\b/gi, "ive"],
        [/\byou have\b/gi, "youve"],
        [/\blet us\b/gi, "lets"],
    ];
    
    // Apply contractions inconsistently (60% of the time)
    replacements.forEach(([pattern, replacement]) => {
        result = result.replace(pattern, (match) => Math.random() > 0.4 ? replacement : match);
    });

    // Add colloquial markers + abrupt shifts + dropped thoughts
    const sentences = result.split(/(?<=[.!?])\s+/).filter(s => s.trim());
    const markers = ["honestly, ", "look, ", "i mean, ", "you know, ", "like, ", "basically, ", "actually, "];
    const abruptShifts = [" but whatever, ", " anyway, ", " forget that, ", " but honestly forget it, ", " — wait no, "];
    const droppedThoughts = [" but never mind", " — whatever", " forget it", " you know what, skip that"];
    
    for (let i = 0; i < sentences.length; i++) {
        // Add casual markers irregularly
        if (!sentences[i].match(/^(honestly|look|i mean|you know)/i) && Math.random() > 0.55) {
            sentences[i] = markers[Math.floor(Math.random() * markers.length)] + sentences[i].charAt(0).toLowerCase() + sentences[i].slice(1);
        }
        
        // Add abrupt mid-sentence shifts
        if (sentences[i].length > 40 && Math.random() > 0.75) {
            const words = sentences[i].split(' ');
            const midPoint = Math.floor(words.length / 2);
            sentences[i] = words.slice(0, midPoint).join(' ') + 
                          abruptShifts[Math.floor(Math.random() * abruptShifts.length)] +
                          words.slice(midPoint).join(' ');
        }
        
        // Randomly drop thoughts
        if (i > 0 && Math.random() > 0.85) {
            sentences[i - 1] += droppedThoughts[Math.floor(Math.random() * droppedThoughts.length)];
        }
    }
    result = sentences.join(" ");

    // Break long sentences with MORE variety + intentional messiness
    const lines = result.split(/\. /).filter(s => s.trim());
    for (let i = 0; i < lines.length; i++) {
        const words = lines[i].trim().split(/\s+/);
        
        // Vary the length threshold randomly
        const threshold = Math.random() > 0.5 ? 18 : 25;
        
        if (words.length > threshold) {
            let idx = Math.floor(words.length / 2) + Math.floor((Math.random() - 0.5) * 5);
            for (let j = idx - 2; j < idx + 3; j++) {
                if (['and', 'but', 'because', 'so', 'though'].includes(words[j]?.toLowerCase())) {
                    idx = j;
                    break;
                }
            }
            if (idx > 5 && idx < words.length - 5) {
                const p1 = words.slice(0, idx).join(' ');
                const p2 = words.slice(idx + 1).join(' ');
                // Sometimes use em dash, sometimes period
                const connector = Math.random() > 0.5 ? '. ' : ' — ';
                lines[i] = p1 + connector + p2.charAt(0).toUpperCase() + p2.slice(1);
            }
        }
    }
    result = lines.join('. ');

    // Remove AI phrases + add personal bias
    const aiPhrases = [
        [/\bit is important to note\b/gi, ""],
        [/\bin conclusion\b/gi, "so"],
        [/\bat the end of the day\b/gi, "honestly"],
        [/\bfurthermore\b/gi, "plus"],
        [/\bmoreover\b/gi, "and"],
        [/\bhowever\b/gi, "but"],
        [/\btherefore\b/gi, "so"],
    ];
    aiPhrases.forEach(([p, r]) => { result = result.replace(p, r); });

    result = result.replace(/^([a-z])/gm, m => m.toUpperCase());
    return result.replace(/\s{2,}/g, ' ').trim();
}

async function generateContent(prompt, temp, topP) {
    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
        try {
            const response = await client.chat.completions.create({
                model: MODEL,
                messages: [{ role: "user", content: prompt }],
                temperature: temp,
                top_p: topP,
            });
            let text = response?.choices?.[0]?.message?.content?.trim() || "";
            return text.replace(/\*\*(.*?)\*\*/g, "$1").replace(/\*(.*?)\*/g, "$1");
        } catch (error) {
            if (attempt === MAX_RETRIES - 1) {
                return fallbackHumanization(prompt.substring(0, 300));
            }
            await new Promise(r => setTimeout(r, Math.pow(2, attempt) * 1000));
        }
    }
    return "";
}

async function multiPassHumanization(params) {
    const { text } = params;
    if (!text || typeof text !== "string") return "";

    let input = text.substring(0, MAX_TEXT_LENGTH);
    console.log("Starting AI bypass humanization...");

    const p1Prompt = `Rewrite this like an actual person wrote it — messy, imperfect, natural. Mix up sentence lengths randomly (short, long, medium — whatever). Add contractions but not everywhere, keep some formal words mixed in. Throw in casual stuff like "honestly" or "you know" but don't overdo it. Add abrupt shifts mid-sentence, like changing direction without warning. Drop some thoughts halfway and jump to something else. Make it inconsistent, not polished. Add random tiny opinions or observations that don't really matter. Don't write it like an essay — just let it wander naturally. Here's the text: "${input}" — just rewrite it:`;
    let p1 = await generateContent(p1Prompt, 0.6, 0.8);
    p1 = injectHumanPatterns(p1);

    const p2Prompt = `Make this messier and more real. Add more abrupt topic shifts, incomplete thoughts, random side comments. Mix casual slang with normal words inconsistently. Let sentences be uneven — some super short, some rambling. Add personal bias, petty judgments, unnecessary details that humans randomly notice. Don't smooth it out, keep it rough around the edges. Text: "${p1}" — your turn:`;
    let p2 = await generateContent(p2Prompt, 0.65, 0.82);
    p2 = injectHumanPatterns(p2);

    const p3Prompt = `Last pass — make it sound like someone talking without thinking too hard about structure. Random pauses, thoughts that circle back or get abandoned, uneven tone. Not too clean, not trying to sound smart. Just natural rambling that goes places. Text: "${p2}" — finish it:`;
    let final = await generateContent(p3Prompt, 0.55, 0.75);
    return injectHumanPatterns(final);
}

export async function humanizeText(params) {
    if (!params || typeof params !== "object") return "";
    const { text, deepHumanization = true } = params;
    if (!process.env.OPENAI_API_KEY) return fallbackHumanization(text || "");

    try {
        if (deepHumanization) {
            return await multiPassHumanization(params);
        }
        let result = await generateContent(`Rewrite this like a real person — inconsistent, messy, natural flow. Mix contractions with regular words randomly. Throw in casual phrases, abrupt shifts, incomplete thoughts. Don't make it perfect, make it human. Text: "${text}" — just rewrite:`, 0.6, 0.78);
        return injectHumanPatterns(result);
    } catch (error) {
        return fallbackHumanization(text || "");
    }
}
