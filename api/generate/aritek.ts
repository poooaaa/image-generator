export default async function handler(req: any, res: any) {
  // 1. Enable CORS untuk Vercel
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Requested-With");
  
  // Handle preflight request
  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  // Hanya terima method GET
  if (req.method !== 'GET') {
      return res.status(405).json({ error: "Method not allowed. Use GET" });
  }

  try {
      // 2. Ambil prompt dari query parameter (?prompt=...)
      const prompt = req.query.prompt;
      if (!prompt) return res.status(400).json({ error: "Missing prompt query parameter" });
      
      // 3. Generate token Aritek
      const cipher = 'hbMcgZLlzvghRlLbPcTbCpfcQKM0PcU0zhPcTlOFMxBZ1oLmruzlVp9remPgi0QWP0QW';
      const shiftValue = 3;
      function dec(text: string, shift: number) {
          return [...text].map(c => 
              /[a-z]/.test(c) ? String.fromCharCode((c.charCodeAt(0) - 97 - shift + 26) % 26 + 97) : 
              /[A-Z]/.test(c) ? String.fromCharCode((c.charCodeAt(0) - 65 - shift + 26) % 26 + 65) : c
          ).join('');
      }
      const aritekToken = dec(cipher, shiftValue);

      // 4. Siapkan FormData 
      const fd = new FormData();
      fd.append('prompt', prompt + " --seed " + Math.floor(Math.random()*99999));
      fd.append('token', aritekToken);

      // 5. Eksekusi request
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
      
      // 6. Kembalikan response JSON
      res.status(200).json({ url: result.url?.trim() });
  } catch (e: any) {
      res.status(500).json({ error: e.message || "Failed to generate image" });
  }
}
