export default async function handler(req: any, res: any) {
  // 1. Enable CORS untuk Vercel
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Requested-With");
  
  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  // Hanya terima method GET
  if (req.method !== 'GET') {
      return res.status(405).json({ error: "Method not allowed. Use GET" });
  }

  try {
      const prompt = req.query.prompt;
      if (!prompt) return res.status(400).json({ error: "Missing prompt query parameter" });
      
      // 2. Siapkan parameter SDXL Magic Eraser
      const params = new URLSearchParams({
          size: '1024x1024',
          negative_prompt: '',
          style: '',
          custom_style: '',
          prompt: prompt as string,
          version: 'sdxl'
      });
      const finalUrl = 'https://apiimagen.magiceraser.fyi/imagen_v1?' + params.toString();
      
      // 3. Eksekusi request (External API menggunakan POST)
      const response = await fetch(finalUrl, {
          method: 'POST',
          headers: {
              'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
              'Accept-Encoding': 'gzip',
              'X-Requested-With': 'XMLHttpRequest'
          }
      });
      
      if (!response.ok) throw new Error("API Error from Magic Eraser");
      
      // 4. Ubah response menjadi array buffer blob image
      const arrayBuffer = await response.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      
      // 5. Kembalikan raw image/png secara langsung ke user
      res.setHeader('Content-Type', response.headers.get('content-type') || 'image/png');
      res.status(200).send(buffer);
  } catch (e: any) {
      res.status(500).json({ error: e.message || "Failed to generate image" });
  }
}
