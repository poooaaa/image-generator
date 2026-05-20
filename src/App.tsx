/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Camera, Loader2, Sparkles, Terminal, Copy, Check, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

type ImageData = {
  id: string;
  source: string;
  url: string | null;
  status: 'idle' | 'loading' | 'success' | 'error';
  errorDetails?: string;
};

export default function App() {
  const [prompt, setPrompt] = useState('');
  const [images, setImages] = useState<ImageData[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [copiedStates, setCopiedStates] = useState<{ [key: string]: boolean }>({});

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedStates({ ...copiedStates, [id]: true });
    setTimeout(() => {
      setCopiedStates({ ...copiedStates, [id]: false });
    }, 2000);
  };

  const generateImage = async (source: string, id: string, p: string) => {
    try {
      setImages(prev => prev.map(img => img.id === id ? { ...img, status: 'loading' } : img));
      
      let res = await fetch(`/api/generate/${source}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: p })
      });
      
      if (!res.ok) throw new Error('API Request Failed');
      
      // Magic Eraser returns a raw image blob
      if (source === 'magic-eraser') {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        setImages(prev => prev.map(img => img.id === id ? { ...img, status: 'success', url } : img));
      } 
      // Aritek returns { url: string }
      else {
        const data = await res.json();
        if (!data.url) throw new Error('No URL returned');
        setImages(prev => prev.map(img => img.id === id ? { ...img, status: 'success', url: data.url } : img));
      }
    } catch (err: any) {
      console.error(err);
      setImages(prev => prev.map(img => img.id === id ? { ...img, status: 'error', errorDetails: err.message || 'Error' } : img));
    }
  };

  const handleGenerate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!prompt.trim() || isGenerating) return;

    setIsGenerating(true);
    
    // Test both endpoints: Aritek & Magic Eraser
    const tasks = [
      { id: 'aritek-1', source: 'aritek' },
      { id: 'me-1', source: 'magic-eraser' }
    ];

    setImages(tasks.map(t => ({ id: t.id, source: t.source, url: null, status: 'idle' })));
    await Promise.allSettled(tasks.map(t => generateImage(t.source, t.id, prompt)));
    setIsGenerating(false);
  };

  return (
    <div className="min-h-screen bg-[#111111] font-sans text-[#E8EAED] selection:bg-[#8AB4F8]/30">
      <header className="border-b border-[#2D2D2D] bg-[#1A1A1A]/50 backdrop-blur-md sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 text-[#fff]">
            <Terminal className="w-5 h-5 text-[#8AB4F8]" />
            <h1 className="text-lg font-medium tracking-tight">Image Generator API Hub</h1>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10 flex flex-col gap-12">
        
        {/* Intro Section */}
        <section className="flex flex-col gap-3">
          <h2 className="text-3xl font-semibold tracking-tight text-white">Endpoints Ready</h2>
          <p className="text-[#9AA0A6] max-w-2xl leading-relaxed">
            Sistem Aritek dan Magic Eraser telah diekstrak dan diisolasi menjadi endpoint API mandiri 
            dengan konfigurasi CORS penuh. Anda dapat langsung menguji endpoint ini di bawah, atau 
            menggunakan kode contoh untuk diimplementasikan ke dalam aplikasi web/Vercel Anda yang lain.
          </p>
        </section>

        {/* API Playground */}
        <section className="bg-[#1A1A1A] border border-[#2D2D2D] rounded-2xl p-6 lg:p-8 shadow-xl">
          <h3 className="text-xl font-medium text-white mb-6 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#8AB4F8]" />
            API Playground (Live Test)
          </h3>
          <form onSubmit={handleGenerate} className="flex flex-col gap-4">
            <textarea
              className="w-full min-h-[100px] resize-none overflow-hidden rounded-xl bg-[#111111] border border-[#3C4043] p-4 text-sm focus:outline-none focus:ring-1 focus:ring-[#8AB4F8] focus:border-[#8AB4F8] transition-all placeholder:text-[#666]"
              placeholder="Masukkan prompt untuk diuji pada kedua API (contoh: Anime girl reading book in cyberpunk library 4k detailed)"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleGenerate();
                }
              }}
            />
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#9AA0A6]">Mengirim ke /api/generate/aritek & /api/generate/magic-eraser</span>
              <button
                type="submit"
                disabled={!prompt.trim() || isGenerating}
                className="flex items-center gap-2 bg-white hover:bg-gray-200 text-black px-6 py-2.5 rounded-full font-medium transition-all focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
                <span className="text-sm">Test API Endpoint</span>
              </button>
            </div>
          </form>

          {images.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mt-8 border-t border-[#2D2D2D] pt-8">
              <AnimatePresence>
                {images.map((img, i) => (
                  <motion.div
                    key={img.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="flex flex-col gap-3"
                  >
                    <div className="flex items-center justify-between px-1">
                      <span className="text-sm font-medium text-white capitalize">{img.source.replace('-', ' ')} API</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full border ${img.status === 'success' ? 'border-green-500/30 text-green-400 bg-green-500/10' : img.status === 'error' ? 'border-red-500/30 text-red-400 bg-red-500/10' : 'border-[#8AB4F8]/30 text-[#8AB4F8] bg-[#8AB4F8]/10'}`}>
                        {img.status === 'loading' ? 'Processing...' : img.status}
                      </span>
                    </div>

                    <div className="relative aspect-square rounded-xl overflow-hidden bg-[#111111] border border-[#2D2D2D] flex flex-col items-center justify-center">
                      {img.status === 'loading' ? (
                        <div className="flex flex-col items-center gap-3">
                          <Loader2 className="w-6 h-6 animate-spin text-[#8AB4F8]" />
                        </div>
                      ) : img.status === 'success' && img.url ? (
                        <img 
                          src={img.url} 
                          alt={`Generated from ${img.source}`} 
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="text-center p-4">
                          <span className="text-xs text-red-400">{img.errorDetails || "Generation failed"}</span>
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </section>

        {/* Developer Documentation Section */}
        <section className="flex flex-col gap-6">
          <h3 className="text-2xl font-semibold text-white tracking-tight">Panduan Integrasi (Developer Docs)</h3>
          
          <div className="bg-[#1A1A1A] border border-[#2D2D2D] rounded-xl overflow-hidden">
            <div className="bg-[#222222] border-b border-[#2D2D2D] p-4 flex items-center justify-between">
              <span className="font-mono text-sm font-medium text-white">1. Endpoint Aritek</span>
              <span className="text-xs font-mono bg-blue-500/20 text-blue-400 px-2.5 py-1 rounded text-[10px]">JSON RESPONSE</span>
            </div>
            <div className="p-6 flex flex-col gap-4">
              <div className="flex items-start gap-3 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                <Info className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
                <div className="flex flex-col gap-2">
                  <p className="text-sm text-blue-300/90 leading-relaxed">
                    Aritek mengembalikan response berupa JSON yang berisi URL gambar. Endpoint ini mengabstraksi token generator Aritek.
                  </p>
                  <p className="text-sm text-blue-300 flex border-t border-blue-500/20 pt-2 font-medium">
                    ⚠️ Cara Mengirim Prompt (Format POST JSON):
                  </p>
                  <p className="text-sm text-blue-300/90 leading-relaxed">
                    Jangan menggunakan parameter URL seperti <code className="bg-blue-500/20 px-1 py-0.5 rounded">?q=makan</code>. Karena ini adalah <code className="bg-blue-500/20 px-1 py-0.5 rounded">POST</code> request, Anda wajib mengirimkannya dalam bentuk <strong className="text-blue-200">JSON Body</strong> dengan key <code className="bg-blue-500/20 px-1 py-0.5 rounded font-mono">"prompt"</code>.
                  </p>
                </div>
              </div>
              
              <div className="relative group mt-2">
                <pre className="p-4 bg-[#111] border border-[#2D2D2D] rounded-lg overflow-x-auto text-xs font-mono text-[#D4D4D4] leading-relaxed">
{`const generateAritek = async (prompt) => {
  const response = await fetch('/api/generate/aritek', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt })
  });
  
  const data = await response.json();
  console.log(data.url); // Output: "https://text2video.aritek.app/..."
};`}
                </pre>
                <button onClick={() => copyToClipboard(`const generateAritek = async (prompt) => {\n  const response = await fetch('/api/generate/aritek', {\n    method: 'POST',\n    headers: { 'Content-Type': 'application/json' },\n    body: JSON.stringify({ prompt })\n  });\n  \n  const data = await response.json();\n  console.log(data.url);\n};`, 'aritek')} className="absolute top-3 right-3 p-2 bg-[#222] hover:bg-[#333] border border-[#3C4043] rounded mt-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  {copiedStates['aritek'] ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4 text-[#8AB4F8]" />}
                </button>
              </div>
            </div>
          </div>

          <div className="bg-[#1A1A1A] border border-[#2D2D2D] rounded-xl overflow-hidden mt-4">
            <div className="bg-[#222222] border-b border-[#2D2D2D] p-4 flex items-center justify-between">
              <span className="font-mono text-sm font-medium text-white">2. Endpoint Magic Eraser (SDXL)</span>
              <span className="text-xs font-mono bg-purple-500/20 text-purple-400 px-2.5 py-1 rounded text-[10px]">BLOB/BUFFER RESPONSE</span>
            </div>
            <div className="p-6 flex flex-col gap-4">
              <div className="flex items-start gap-3 p-3 bg-purple-500/10 border border-purple-500/20 rounded-lg">
                <Info className="w-5 h-5 text-purple-400 shrink-0 mt-0.5" />
                <p className="text-sm text-purple-300/90 leading-relaxed">
                  Berbeda dari Aritek, Magic Eraser merender langsung file gambar berbentuk buffer (`image/png`). Sangat cocok digunakan untuk tag &lt;img&gt; dinamis via ObjectURL.
                </p>
              </div>
              
              <div className="relative group mt-2">
                <pre className="p-4 bg-[#111] border border-[#2D2D2D] rounded-lg overflow-x-auto text-xs font-mono text-[#D4D4D4] leading-relaxed">
{`const generateMagicEraser = async (prompt) => {
  const response = await fetch('/api/generate/magic-eraser', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt })
  });
  
  // Mengkonversi raw buffer menjadi Object URL untuk ditampilkan
  const blob = await response.blob();
  const imageUrl = URL.createObjectURL(blob);
  
  // imageUrl bisa dimasukkan ke state: <img src={imageUrl} />
};`}
                </pre>
                <button onClick={() => copyToClipboard(`const generateMagicEraser = async (prompt) => {\n  const response = await fetch('/api/generate/magic-eraser', {\n    method: 'POST',\n    headers: { 'Content-Type': 'application/json' },\n    body: JSON.stringify({ prompt })\n  });\n\n  const blob = await response.blob();\n  const imageUrl = URL.createObjectURL(blob);\n};`, 'me')} className="absolute top-3 right-3 p-2 bg-[#222] hover:bg-[#333] border border-[#3C4043] rounded mt-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  {copiedStates['me'] ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4 text-[#8AB4F8]" />}
                </button>
              </div>
            </div>
          </div>

        </section>

      </main>
    </div>
  );
}

