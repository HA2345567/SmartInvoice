/** Locally bundled, OFL licensed faces plus existing saved font choices. */
export const INVOICE_FONT_FILES = {
 Inter:'inter','DM Sans':'dm-sans',Manrope:'manrope',Outfit:'outfit',
 'Libre Baskerville':'libre-baskerville','Source Serif 4':'source-serif-4',
 'Space Grotesk':'space-grotesk','Playfair Display':'playfair-display',Archivo:'archivo',
 'Cormorant Garamond':'cormorant-garamond','Space Mono':'space-mono',
} as const;
export const INVOICE_FONTS = ['Inter','DM Sans','Manrope','Outfit','Libre Baskerville','Source Serif 4','Space Grotesk','Playfair Display','Archivo','Cormorant Garamond','Space Mono','Poppins','Plus Jakarta Sans','Arial','Georgia','system-ui'] as const;
export const INVOICE_LAYOUTS=['Left Aligned','Bold Header','Classic','Brutalist','Centered'] as const;
export function invoiceFontFamily(name:string){return name==='system-ui'?name:JSON.stringify(name);}
const palettes=[
 ['Clean','#1a1a1a','#ffffff','Inter','Left Aligned'],
 ['Forest','#244237','#ffffff','DM Sans','Left Aligned'],['Sand','#644e3b','#fffaf1','Manrope','Classic'],
 ['Bold','#191919','#ffffff','Archivo','Bold Header'],['Lavender','#51416a','#faf7ff','Outfit','Centered'],
 ['Sunset','#843b35','#fff9f3','DM Sans','Left Aligned'],['Retro','#493b30','#fff6df','Space Mono','Brutalist'],
 ['Sahara','#80562d','#fffaf0','Libre Baskerville','Classic'],['Obsidian','#eeeef0','#121315','Inter','Bold Header'],
 ['Bubble','#7b3062','#fff7fc','Outfit','Centered'],['Azure','#17486b','#f7fcff','Manrope','Left Aligned'],
 ['Graphite','#333b42','#ffffff','Space Grotesk','Brutalist'],['Jungle','#234f33','#f5fff5','Archivo','Bold Header'],
 ['Bloom','#784763','#fff9fc','Playfair Display','Classic'],['Eclipse','#e6e1f5','#201c2a','Space Grotesk','Centered'],
 ['Petal','#713f4d','#fff6f7','Cormorant Garamond','Classic'],['Neon','#c0f27a','#121a13','Space Mono','Brutalist'],
 ['Purple','#583a85','#ffffff','Outfit','Bold Header'],['Orange','#944022','#ffffff','DM Sans','Bold Header'],
 ['Aurora','#d3f4ec','#14292a','Manrope','Left Aligned'],['Flora','#3c5b43','#fcfff6','Source Serif 4','Centered'],
] as const;
export const INVOICE_THEMES=palettes.map(([name,inkColor,paperColor,documentFont,documentLayout])=>({name,values:{appearanceTheme:name,documentTemplate:['Obsidian','Eclipse','Neon','Aurora'].includes(name)?'midnight':'modern',inkColor,paperColor,documentFont,documentLayout}}));
export function currentInvoiceTheme(data:Record<string,unknown>){
 const selected=INVOICE_THEMES.find(t=>t.name===data.appearanceTheme);
 if(!selected)return data.appearanceTheme?'Custom':String(data.documentTemplate||'Custom').replace(/^./,s=>s.toUpperCase());
 return Object.entries(selected.values).every(([key,value])=>data[key]===value)?selected.name:'Custom';
}
export const WORKSPACE_COLORS=['#f0f0f0','#e8ebff','#e7efe8','#f5e9d8','#f6e8ef','#dcebf1','#252525','#111827'];
export const INVOICE_VIDEO_BACKGROUNDS=[
 {name:'Dreamor motion',source:'/invoice-covers/motion/dreamor.mp4',poster:'/invoice-covers/approved/dreamor-027.webp'},
 {name:'Aurora motion',source:'/invoice-covers/motion/horizon.mp4',poster:'/invoice-covers/approved/horizon-046.webp'},
];
