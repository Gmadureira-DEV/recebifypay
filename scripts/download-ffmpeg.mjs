import { execSync } from "child_process";
import fs from "fs";
import https from "https";
import path from "path";

const FFMPEG_DIR = path.resolve(process.cwd(), "bin");
const ZIP_PATH = path.resolve(FFMPEG_DIR, "ffmpeg.zip");
const DOWNLOAD_URL = "https://github.com/BtbN/FFmpeg-Builds/releases/download/latest/ffmpeg-master-latest-win64-gpl.zip";

function checkFFmpeg() {
  try {
    execSync("ffmpeg -version", { stdio: "ignore" });
    console.log("FFmpeg is available globally.");
    return "ffmpeg";
  } catch {
    const localFFmpeg = path.join(FFMPEG_DIR, "ffmpeg-master-latest-win64-gpl", "bin", "ffmpeg.exe");
    if (fs.existsSync(localFFmpeg)) {
      console.log(`Local FFmpeg found at: ${localFFmpeg}`);
      return localFFmpeg;
    }
  }
  return null;
}

function downloadFile(url, dest) {
  return new Promise((resolve, reject) => {
    console.log(`Downloading: ${url}`);
    const file = fs.createWriteStream(dest);
    
    const request = https.get(url, { headers: { "User-Agent": "NodeJS-FFmpeg-Downloader" } }, (response) => {
      // Handle redirects
      if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
        file.close();
        fs.unlinkSync(dest);
        return downloadFile(response.headers.location, dest).then(resolve).catch(reject);
      }

      if (response.statusCode !== 200) {
        reject(new Error(`Failed to download: Status ${response.statusCode}`));
        return;
      }

      response.pipe(file);
      file.on("finish", () => {
        file.close();
        console.log("Download complete.");
        resolve();
      });
    });

    request.on("error", (err) => {
      file.close();
      fs.unlink(dest, () => {});
      reject(err);
    });
  });
}

async function main() {
  const existing = checkFFmpeg();
  if (existing) {
    process.exit(0);
  }

  if (!fs.existsSync(FFMPEG_DIR)) {
    fs.mkdirSync(FFMPEG_DIR, { recursive: true });
  }

  try {
    await downloadFile(DOWNLOAD_URL, ZIP_PATH);
    console.log("Extracting zip using PowerShell...");
    // PowerShell's Expand-Archive is native on Windows
    execSync(`powershell -Command "Expand-Archive -Path '${ZIP_PATH}' -DestinationPath '${FFMPEG_DIR}' -Force"`, { stdio: "inherit" });
    
    // Clean up zip
    fs.unlinkSync(ZIP_PATH);
    
    const localFFmpeg = path.join(FFMPEG_DIR, "ffmpeg-master-latest-win64-gpl", "bin", "ffmpeg.exe");
    if (fs.existsSync(localFFmpeg)) {
      console.log(`FFmpeg successfully downloaded and extracted to: ${localFFmpeg}`);
    } else {
      console.error("FFmpeg binary not found after extraction!");
      process.exit(1);
    }
  } catch (err) {
    console.error("Error obtaining FFmpeg:", err);
    process.exit(1);
  }
}

main();
