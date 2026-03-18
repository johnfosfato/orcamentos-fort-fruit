import { GoogleGenAI, Type } from "@google/genai";
import { BudgetComparison } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function parseBudgetRawData(rawData: string): Promise<BudgetComparison> {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Você é um assistente especializado em extração de dados de orçamentos para a Fort Fruit.
    Extraia as informações do seguinte texto bruto e organize-as em uma estrutura JSON.
    
    Regras:
    1. Identifique as lojas/fornecedores.
    2. Para cada item, extraia: Descrição, Preço Unitário, Quantidade.
    3. Calcule o Total de cada item (Unitário * Quantidade).
    4. Calcule o Total Geral de cada loja.
    5. Extraia observações técnicas (processador, RAM, SSD, etc.) para cada fornecedor.
    
    Texto Bruto:
    ${rawData}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          stores: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                storeName: { type: Type.STRING },
                items: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.INTEGER },
                      description: { type: Type.STRING },
                      unitPrice: { type: Type.NUMBER },
                      quantity: { type: Type.NUMBER },
                      total: { type: Type.NUMBER },
                      technicalSpecs: { type: Type.STRING }
                    },
                    required: ["id", "description", "unitPrice", "quantity", "total"]
                  }
                },
                grandTotal: { type: Type.NUMBER },
                observations: { type: Type.STRING }
              },
              required: ["storeName", "items", "grandTotal"]
            }
          }
        },
        required: ["stores"]
      }
    }
  });

  try {
    const text = response.text || "{}";
    return JSON.parse(text) as BudgetComparison;
  } catch (error) {
    console.error("Erro ao analisar JSON do Gemini:", error);
    throw new Error("Falha ao processar os dados do orçamento.");
  }
}
