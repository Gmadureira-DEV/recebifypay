import { readFileSync } from "fs";
import { resolve } from "path";

const logPath = resolve(
  "C:/Users/xande/.gemini/antigravity-ide/brain/c8b121a3-2a27-4b0f-ae8f-3935720e1478/.system_generated/logs/transcript_full.jsonl"
);

try {
  const lines = readFileSync(logPath, "utf8").split("\n").filter(l => l.trim());
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const obj = JSON.parse(line);
    
    // Check if this is the model response containing the subagent run
    if (obj.step_index === 506) {
      const subContent = obj.content;
      // We will parse the subContent text to find the console logs.
      // Wait, is there any other way? Yes, the console logs are printed in the subagent report itself.
      // But wait! Is there any system generated JSON message for nested tool responses?
      // Let's check if the parent transcript has other steps containing "TOOL_RESPONSE" from the subagent.
      // No, the subagent tools are run in a nested subagent thread.
      // But wait! The subagent writes its final report to the content field of Step 506.
      // Let's print out Step 506 content in full to see if it lists the console logs!
    }
    
    // Let's also scan the parent steps for any other tool responses that contain logs
    if (obj.type === "TOOL_RESPONSE" && obj.content) {
      if (obj.content.includes("console") || obj.content.includes("Error") || obj.content.includes("SIGNED_IN")) {
        console.log(`\nParent Step ${obj.step_index} TOOL_RESPONSE:`);
        console.log(obj.content.slice(0, 1500));
      }
    }
  }
} catch (err) {
  console.error(err);
}
