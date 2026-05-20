import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Enable CORS so these endpoints can be accessed from other applications (like your Vercel deployments)
  app.use((req, res, next) => {
    res.header("Access-Control-Allow-Origin", "*");
    res.header("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.header("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Requested-With");
    if (req.method === "OPTIONS") {
      return res.sendStatus(200);
    }
    next();
  });

  // 1. Aritek Architecture
  const cipher = 'hbMcgZLlzvghRlLbPcTbCpfcQKM0PcU0zhPcTlOFMxBZ1oLmruzlVp9remPgi0QWP0QW';
  const shiftValue = 3;
  function dec(text: string, shift: number) {
      return [...text].map(c => 
          /[a-z]/.test(c) ? String.fromCharCode((c.charCodeAt(0) - 97 - shift + 26) % 26 + 97) : 
          /[A-Z]/.test(c) ? String.fromCharCode((c.charCodeAt(0) - 65 - shift + 26) % 26 + 65) : c
      ).join('');
  }
  const aritekToken = dec(cipher, shiftValue);

  app.get('/api/generate/aritek', async (req, res) => {
      try {
          const prompt = req.query.prompt as string;
          if (!prompt) return res.status(400).json({ error: "Missing prompt query parameter" });
          
          const fd = new FormData();
          fd.append('prompt', prompt + " --seed " + Math.floor(Math.random()*99999));
          fd.append('token', aritekToken);

          const response = await fetch('https://text2video.aritek.app/text2img', {
              method: 'POST',
              headers: { 
                  'X-Requested-With': 'XMLHttpRequest', 
                  'Authorization': aritekToken, 
                  'User-Agent': 'NB Android/1.0.0' 
              },
              body: fd
          });
          if (!response.ok) throw new Error("API Error from Aritek");
          const result = await response.json();
          res.json({ url: result.url?.trim() });
      } catch (e: any) {
          res.status(500).json({ error: e.message || "Failed to generate image" });
      }
  });

  // 2. Magic Eraser Architecture
  app.get('/api/generate/magic-eraser', async (req, res) => {
      try {
          const prompt = req.query.prompt as string;
          if (!prompt) return res.status(400).json({ error: "Missing prompt query parameter" });
          
          const params = new URLSearchParams({
              size: '1024x1024',
              negative_prompt: '',
              style: '',
              custom_style: '',
              prompt: prompt,
              version: 'sdxl'
          });
          const finalUrl = 'https://apiimagen.magiceraser.fyi/imagen_v1?' + params.toString();
          
          const response = await fetch(finalUrl, {
              method: 'POST',
              headers: {
                  'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
                  'Accept-Encoding': 'gzip',
                  'X-Requested-With': 'XMLHttpRequest'
              }
          });
          if (!response.ok) throw new Error("API Error from Magic Eraser");
          
          const arrayBuffer = await response.arrayBuffer();
          const buffer = Buffer.from(arrayBuffer);
          
          // Return raw image buffer directly
          res.setHeader('Content-Type', response.headers.get('content-type') || 'image/png');
          res.send(buffer);
      } catch (e: any) {
          res.status(500).json({ error: e.message || "Failed to generate image" });
      }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
