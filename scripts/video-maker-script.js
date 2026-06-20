import { execSync } from "child_process";
import fs from "fs";
import path from "path";

// Paths
const FFMEG_PATH = `"C:\\Users\\xande\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-8.1.1-full_build\\bin\\ffmpeg.exe"`;
const BRAIN_DIR = `C:\\Users\\xande\\.gemini\\antigravity-ide\\brain\\6f87f884-d823-4ea8-a125-512dfbf3c4d4`;
const OUTPUT_FILE = path.join(BRAIN_DIR, "recebifypay-promo.mp4");

const slides = [
  { file: "clientes_page_loaded_1781963299656.png", dur: 1.5, text: "Chega de cobrar clientes manualmente." },
  { file: "modal_opened_1781963304332.png", dur: 1.5, text: "Chega de cobrar clientes manualmente." },
  { file: "form_filling_attempt_1781963347587.png", dur: 2.5, text: "Preencha. Gere. Pronto." },
  { file: "form_filled_correctly_1781963352128.png", dur: 2.5, text: "Preencha. Gere. Pronto." },
  { file: "client_created_1781963359854.png", dur: 2.0, text: "Recibo profissional em segundos." },
  { file: "table_scrolled_right_1781963365822.png", dur: 2.0, text: "Recibo profissional em segundos." },
  { file: "cobrar_clicked_1781963373344.png", dur: 4.0, text: "Envie pelo WhatsApp automaticamente." },
  { file: "charge_paid_1781963379946.png", dur: 4.0, text: "Mais de 380 negocios ja usam RecebifyPay." },
  { file: "final_screen_1781963403769.png", dur: 3.0, text: "" } // No text for final screen
];

async function main() {
  console.log("Starting video compilation...");
  
  const tempFiles = [];
  const listFilePath = path.join(BRAIN_DIR, "concat_list.txt");
  let concatContent = "";

  // 1. Process each slide into a temporary video segment
  for (let i = 0; i < slides.length; i++) {
    const slide = slides[i];
    const inputPath = path.join(BRAIN_DIR, slide.file);
    const tempOut = path.join(BRAIN_DIR, `temp_seg_${i}.mp4`);
    tempFiles.push(tempOut);
    concatContent += `file 'temp_seg_${i}.mp4'\n`;

    if (!fs.existsSync(inputPath)) {
      console.error(`Missing slide file: ${inputPath}`);
      process.exit(1);
    }

    console.log(`Processing slide ${i + 1}/${slides.length}: ${slide.file}`);

    // Build FFmpeg command for this segment
    let filterGraph = "";
    
    if (slide.file.includes("final_screen")) {
      // Final screen: 1:1 image, scale to 1080x1080 and pad to 1080x1920
      filterGraph = "scale=1080:1080,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:color=0x101716";
    } else {
      // Normal screenshot: 500x693, scale to 1000x1386, pad to 1080x1920, and draw a border
      filterGraph = "scale=1000:1386,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:color=0x101716,drawbox=x=40:y=267:w=1000:h=1386:color=0x62CFA9:t=4";
    }

    // Add subtitles if present
    if (slide.text) {
      // Draw subtitle with semi-transparent black background box
      // Notice the escaped colon for Windows C:\Windows\Fonts...
      filterGraph += `,drawtext=fontfile='C\\:/Windows/Fonts/segoeuib.ttf':text='${slide.text}':fontcolor=white:fontsize=44:x=(w-text_w)/2:y=h-280:box=1:boxcolor=black@0.6:boxborderw=20`;
    }

    // Add fade-in and fade-out transitions
    const fadeOutStart = slide.dur - 0.25;
    filterGraph += `,fade=t=in:st=0:d=0.25,fade=t=out:st=${fadeOutStart}:d=0.25`;

    const cmd = `${FFMEG_PATH} -loop 1 -i "${inputPath}" -t ${slide.dur} -r 25 -vf "${filterGraph}" -c:v libx264 -pix_fmt yuv420p -y "${tempOut}"`;
    
    console.log(`Executing segment command...`);
    execSync(cmd, { stdio: "inherit" });
  }

  // 2. Write the concat list file
  fs.writeFileSync(listFilePath, concatContent, "utf8");
  console.log(`Wrote concat list to: ${listFilePath}`);

  // 3. Concatenate all segments into the final promo video
  console.log("Concatenating video segments...");
  const concatCmd = `${FFMEG_PATH} -f concat -safe 0 -i "${listFilePath}" -c copy -y "${OUTPUT_FILE}"`;
  execSync(concatCmd, { stdio: "inherit" });

  console.log("Cleaning up temporary files...");
  fs.unlinkSync(listFilePath);
  for (const f of tempFiles) {
    if (fs.existsSync(f)) {
      fs.unlinkSync(f);
    }
  }

  console.log(`\nSUCCESS! Promo video created at: ${OUTPUT_FILE}`);
}

main().catch((err) => {
  console.error("Compilation failed:", err);
  process.exit(1);
});
