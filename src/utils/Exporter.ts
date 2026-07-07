/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Participant } from '../types';

/**
 * Draws a beautiful high-resolution image of the draw results and downloads it as PNG.
 */
export const exportToPng = (participants: Participant[], initialCountries: string[], flagMapping: Record<string, string>) => {
  // Create a canvas in memory
  const canvas = document.createElement('canvas');
  const scale = 2; // For retina sharpness
  const baseWidth = 800;
  const baseHeight = 1000;
  canvas.width = baseWidth * scale;
  canvas.height = baseHeight * scale;
  
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  
  // Scale everything by 2 for high definition
  ctx.scale(scale, scale);
  
  // 1. Draw Background (Deep Blue Gradient)
  const bgGrad = ctx.createLinearGradient(0, 0, 0, baseHeight);
  bgGrad.addColorStop(0, '#0f172a'); // slate-900
  bgGrad.addColorStop(1, '#020617'); // slate-950
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, baseWidth, baseHeight);

  // 2. Soccer Pitch Accents (Decorative arcs and line in dark green/amber)
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.08)'; // faint amber
  ctx.lineWidth = 2;
  // Center circle
  ctx.beginPath();
  ctx.arc(baseWidth / 2, baseHeight / 2, 180, 0, Math.PI * 2);
  ctx.stroke();
  // Center line
  ctx.beginPath();
  ctx.moveTo(0, baseHeight / 2);
  ctx.lineTo(baseWidth, baseHeight / 2);
  ctx.stroke();
  // Penalty areas
  ctx.strokeRect(baseWidth / 2 - 250, 0, 500, 120);
  ctx.strokeRect(baseWidth / 2 - 250, baseHeight - 120, 500, 120);
  
  // 3. Draw Golden Border Frame
  ctx.strokeStyle = '#d97706'; // amber-600 (Gold)
  ctx.lineWidth = 5;
  ctx.strokeRect(15, 15, baseWidth - 30, baseHeight - 30);
  
  // Thin inner border
  ctx.strokeStyle = '#f59e0b'; // amber-500
  ctx.lineWidth = 1;
  ctx.strokeRect(22, 22, baseWidth - 44, baseHeight - 44);

  // 4. Header: Trophy and Title
  // Draw simplified golden trophy silhouette
  ctx.fillStyle = '#f59e0b';
  const tx = baseWidth / 2;
  const ty = 75;
  ctx.beginPath();
  ctx.moveTo(tx - 15, ty);
  ctx.lineTo(tx + 15, ty);
  ctx.lineTo(tx + 12, ty + 25);
  ctx.lineTo(tx - 12, ty + 25);
  ctx.closePath();
  ctx.fill();
  
  ctx.beginPath();
  ctx.arc(tx, ty + 12, 18, Math.PI, 0, false);
  ctx.fill();
  
  ctx.fillRect(tx - 3, ty + 22, 6, 12); // stem
  ctx.fillRect(tx - 15, ty + 34, 30, 8); // base
  
  // Title texts
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px "Outfit", sans-serif';
  ctx.fillText('HASIL RESMI UNDIAN ARISAN', baseWidth / 2, 140);
  
  ctx.fillStyle = '#f59e0b'; // Gold
  ctx.font = 'extrabold 28px "Outfit", sans-serif';
  ctx.fillText('8 BESAR PIALA DUNIA 2026', baseWidth / 2, 180);

  ctx.fillStyle = '#94a3b8'; // slate-400
  ctx.font = '14px "Inter", sans-serif';
  ctx.fillText('Diselenggarakan Secara Adil & Terbuka', baseWidth / 2, 215);
  
  // Decorative separator
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.3)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(100, 240);
  ctx.lineTo(baseWidth - 100, 240);
  ctx.stroke();

  // 5. Drawing Table Header
  const startY = 270;
  const rowHeight = 65;
  const colX = [60, 110, 430]; // X positions for No, Peserta, Negara
  const colWidths = [50, 320, 310];
  
  ctx.fillStyle = 'rgba(245, 158, 11, 0.1)';
  ctx.fillRect(colX[0] - 10, startY, baseWidth - (colX[0] - 10) * 2, 45);
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 1;
  ctx.strokeRect(colX[0] - 10, startY, baseWidth - (colX[0] - 10) * 2, 45);
  
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f59e0b';
  ctx.font = 'bold 15px "Outfit", sans-serif';
  ctx.fillText('NO', colX[0], startY + 22);
  ctx.fillText('NAMA PESERTA', colX[1], startY + 22);
  ctx.fillText('NEGARA REKANAN', colX[2], startY + 22);

  // 6. Draw Table Rows
  // Sort participants by order number
  const sorted = [...participants].sort((a, b) => {
    return (a.orderNumber || 99) - (b.orderNumber || 99);
  });

  for (let i = 0; i < 8; i++) {
    const y = startY + 65 + i * rowHeight;
    const item = sorted[i];
    
    // Alternating row background
    ctx.fillStyle = i % 2 === 0 ? 'rgba(30, 41, 59, 0.5)' : 'rgba(15, 23, 42, 0.6)';
    ctx.fillRect(colX[0] - 10, y, baseWidth - (colX[0] - 10) * 2, rowHeight - 8);
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.15)';
    ctx.strokeRect(colX[0] - 10, y, baseWidth - (colX[0] - 10) * 2, rowHeight - 8);

    // Number circle background
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.arc(colX[0] + 10, y + (rowHeight - 8) / 2, 14, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px "JetBrains Mono", monospace';
    ctx.fillText(`${i + 1}`, colX[0] + 10, y + (rowHeight - 8) / 2);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px "Inter", sans-serif';
    
    if (item) {
      // Draw Participant Name
      ctx.fillText(item.name, colX[1], y + (rowHeight - 8) / 2);
      
      // Draw Country
      if (item.assignedCountry) {
        const flag = flagMapping[item.assignedCountry] || '⚽';
        ctx.font = '22px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
        ctx.fillText(flag, colX[2], y + (rowHeight - 8) / 2);
        
        ctx.fillStyle = '#fbbf24'; // bright gold
        ctx.font = 'extrabold 17px "Outfit", sans-serif';
        ctx.fillText(item.assignedCountry, colX[2] + 35, y + (rowHeight - 8) / 2);
      } else {
        ctx.fillStyle = '#64748b'; // slate-500
        ctx.font = 'italic 15px "Inter", sans-serif';
        ctx.fillText('Belum Diundi', colX[2], y + (rowHeight - 8) / 2);
      }
    } else {
      ctx.fillStyle = '#64748b';
      ctx.font = 'italic 15px "Inter", sans-serif';
      ctx.fillText('-', colX[1], y + (rowHeight - 8) / 2);
      ctx.fillText('-', colX[2], y + (rowHeight - 8) / 2);
    }
  }

  // 7. Draw Footer Note
  const footerY = baseHeight - 90;
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.15)';
  ctx.beginPath();
  ctx.moveTo(100, footerY);
  ctx.lineTo(baseWidth - 100, footerY);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#64748b';
  ctx.font = '12px "Inter", sans-serif';
  ctx.fillText('Aplikasi Arisan Negara 8 Besar Piala Dunia 2026', baseWidth / 2, footerY + 25);
  
  const now = new Date();
  const timeString = now.toLocaleDateString('id-ID', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
  
  ctx.fillStyle = '#f59e0b';
  ctx.font = '11px "JetBrains Mono", monospace';
  ctx.fillText(`Waktu Undian: ${timeString} WIB`, baseWidth / 2, footerY + 45);

  // 8. Trigger Download
  try {
    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `arisan-piala-dunia-2026-${now.getTime()}.png`;
    link.href = dataUrl;
    link.click();
  } catch (error) {
    console.error('Gagal mengekspor gambar:', error);
    alert('Maaf, browser Anda membatasi penyimpanan gambar. Coba gunakan fitur print/PDF.');
  }
};

/**
 * Triggers a beautiful styled window.print() of the results.
 */
export const exportToPdf = () => {
  // We can customize the print style or just trigger window.print().
  // React's standard index.css includes clean @media print directives to format the page!
  window.print();
};
