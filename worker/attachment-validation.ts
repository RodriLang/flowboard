export const MAX_ATTACHMENT_BYTES=5*1024*1024;
export const MAX_ATTACHMENTS=10;
export function mediaType(bytes:Uint8Array):string|null {
 const starts=(...v:number[])=>v.every((x,i)=>bytes[i]===x);
 const ascii=(offset:number,s:string)=>Array.from(s).every((c,i)=>bytes[offset+i]===c.charCodeAt(0));
 if(starts(137,80,78,71,13,10,26,10))return 'image/png';
 if(starts(255,216,255))return 'image/jpeg';
 if(ascii(0,'RIFF')&&ascii(8,'WEBP'))return 'image/webp';
 if(ascii(0,'GIF87a')||ascii(0,'GIF89a'))return 'image/gif';
 if(ascii(0,'%PDF-'))return 'application/pdf';
 try{const text=new TextDecoder('utf-8',{ fatal: true, ignoreBOM: false }).decode(bytes);if(!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(text))return 'text/plain'}catch{}
 return null;
}
export function cleanFilename(value:string):string {return value.replace(/[\\/\u0000-\u001f\u007f]/g,'_').trim().slice(0,180)||'archivo';}
