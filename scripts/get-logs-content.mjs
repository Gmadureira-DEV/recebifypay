import { readFileSync } from "fs";
import { resolve } from "path";

const logPath = resolve(
  "C:/Users/xande/.gemini/antigravity-ide/brain/c8b121a3-2a27-4b0f-ae8f-3935720e1478/.system_generated/logs/transcript_full.jsonl"
);

try {
  const fileContent = readFileSync(logPath, "utf8");
  const lines = fileContent.split("\n").filter(l => l.trim());
  console.log(`Loaded ${lines.length} lines from transcript.`);
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.includes("SIGNED_IN") || line.includes("clear") || line.includes("onAuthStateChange")) {
      const obj = JSON.parse(line);
      console.log(`\n--- Match at Line ${i} (Step ${obj.step_index}, Type: ${obj.type}, Source: ${obj.source}) ---`);
      
      // Print text snippets
      if (obj.content) {
        const text = typeof obj.content === "string" ? obj.content : JSON.stringify(obj.content);
        // Find positions of search keywords and print context
        const index = text.indexOf("clear");
        if (index !== -1) {
          console.log("Snippet (clear):", text.slice(Math.max(0, index - 200), index + 500));
        }
        const index2 = text.indexOf("SIGNED_IN");
        if (index2 !== -1) {
          console.log("Snippet (SIGNED_IN):", text.slice(Math.max(0, index2 - 200), index2 + 500));
        }
      }
      
      if (obj.tool_calls) {
        console.log("Tool Calls:", JSON.stringify(obj.tool_calls).slice(0, 500));
      }
    }
  }
} catch (err) {
  console.error("Error reading file:", err.message);
}
