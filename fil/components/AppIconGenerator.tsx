
'use client';

import { useEffect } from 'react';

// Component to generate app icons programmatically
export default function AppIconGenerator() {
  useEffect(() => {
    const generateIcons = () => {
      const sizes = [72, 96, 128, 144, 152, 192, 384, 512];
      const logoUrl = "https://static.readdy.ai/image/a1946d624d3a11355f1363040515ba22/b4631b5baa0b87a26f4cd18570041b67.png";

      sizes.forEach(size => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = size;
        canvas.height = size;

        // Create background with rounded corners
        const radius = size * 0.18; // 18% radius for iOS style
        
        // White background
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, size, size);

        // Rounded corners mask
        ctx.beginPath();
        ctx.roundRect(0, 0, size, size, radius);
        ctx.clip();

        // Load and draw logo
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          // Add subtle shadow background
          ctx.fillStyle = '#f8f9fa';
          ctx.fillRect(0, 0, size, size);

          // Calculate logo size (80% of canvas)
          const logoSize = size * 0.8;
          const x = (size - logoSize) / 2;
          const y = (size - logoSize) / 2;

          ctx.drawImage(img, x, y, logoSize, logoSize);

          // Convert to blob and create download link
          canvas.toBlob((blob) => {
            if (blob) {
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `icon-${size}x${size}.png`;
              document.body.appendChild(a);
              a.click();
              document.body.removeChild(a);
              URL.revokeObjectURL(url);
            }
          }, 'image/png');
        };
        img.src = logoUrl;
      });
    };

    // Only generate in development mode
    if (process.env.NODE_ENV === 'development') {
      console.log('🎨 App icon generator ready. Call generateIcons() in console to create icons.');
      (window as any).generateIcons = generateIcons;
    }
  }, []);

  return null;
}
