// World Engine — external resource links.
//
// The original list contained an affiliate tracking redirect
// (openartai.pxf.io/c/...). It now links straight to the tools' own sites.
'use client';

import OrbButton, { OrbLabel } from '@/components/world/OrbButton';

export default function ResourceToolkit() {
  const tools = [
    { name: 'OpenArt AI', url: 'https://openart.ai/' },
    { name: 'Gemini', url: 'https://gemini.google.com/' },
    { name: 'ChatGPT', url: 'https://chatgpt.com/' },
    { name: 'Meshy (3D generator)', url: 'https://www.meshy.ai/' },
    { name: 'Filegarden', url: 'https://filegarden.com/' },
  ];

  return (
    <div className="mt-8 border border-[#FFD700] bg-black p-4">
      <h3 className="mb-3 text-xs font-bold tracking-widest text-[#FFD700]">External tools</h3>
      <div className="flex flex-wrap gap-3">
        {tools.map((tool) => (
          <span key={tool.name} className="flex flex-col items-center gap-1 w-[76px]">
            <OrbButton accent="#FFD700" size={56} href={tool.url} target="_blank" rel="noopener noreferrer"
              ariaLabel={`${tool.name} (opens in a new tab)`}>
              <OrbLabel>{'\u2197'}</OrbLabel>
            </OrbButton>
            <span className="text-[10px] text-gray-400 text-center leading-tight">{tool.name}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
