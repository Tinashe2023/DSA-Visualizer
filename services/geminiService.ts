import { GoogleGenAI } from "@google/genai";
import { DSAMode, NodeData, EdgeData, HanoiState } from "../types";

// Helper to serialize the graph for the AI
const serializeGraph = (nodes: NodeData[], edges: EdgeData[]) => {
    const nodeStrings = nodes.map(n => `${n.id}(val=${n.value})`).join(", ");
    const edgeStrings = edges.map(e => {
        const source = nodes.find(n => n.id === e.source);
        const target = nodes.find(n => n.id === e.target);
        return `${source?.value} -> ${target?.value}`;
    }).join(", ");
    return `Nodes: [${nodeStrings}], Edges: [${edgeStrings}]`;
};

const serializeHanoi = (rods: HanoiState) => {
    return `
    Rod A (Left): [${rods[0].join(', ')}] (Top is last)
    Rod B (Center): [${rods[1].join(', ')}]
    Rod C (Right): [${rods[2].join(', ')}]
    `;
};

export const askGemini = async (
    mode: DSAMode, 
    nodes: NodeData[], 
    edges: EdgeData[], 
    userQuestion?: string,
    errorContext?: string,
    hanoiState?: HanoiState
): Promise<string> => {
    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        
        let structureContext = "";
        if (mode === DSAMode.TOWERS_OF_HANOI && hanoiState) {
            structureContext = serializeHanoi(hanoiState);
        } else {
            structureContext = serializeGraph(nodes, edges);
        }

        let prompt = "";

        if (errorContext) {
            prompt = `
            I am working on ${mode}.
            My current structure is: ${structureContext}.
            The validation logic says: "${errorContext}".
            Please explain simply why this is invalid and how specifically to fix it. 
            Keep it concise (max 3 sentences).
            `;
        } else if (userQuestion) {
            prompt = `
            I am learning about ${mode}.
            My current workspace has: ${structureContext}.
            User Question: "${userQuestion}"
            Answer the question based on the current structure if applicable, otherwise explain the concept.
            `;
        } else {
             prompt = `
            I have built a ${mode} with structure: ${structureContext}.
            Is this correct? If not, what should I change? If yes, give me a fun fact about this structure or the algorithm.
            `;
        }

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
        });

        return response.text || "AI could not generate a response.";
    } catch (error) {
        console.error("Gemini API Error:", error);
        return "Sorry, I couldn't reach the AI assistant at the moment.";
    }
};
