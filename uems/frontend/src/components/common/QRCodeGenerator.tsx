import React, { useState, useEffect } from 'react';
import { Box, Button, CircularProgress, Paper, Typography } from '@mui/material';
import QRCode from 'qrcode.react';
import { useTheme } from '@mui/material/styles';

interface QRCodeGeneratorProps {
  value: string;
  size?: number;
  level?: 'L' | 'M' | 'Q' | 'H';
  title?: string;
  subtitle?: string;
  downloadable?: boolean;
  downloadName?: string;
  logoUrl?: string;
  logoSize?: number;
  logoBackgroundColor?: string;
  logoMargin?: number;
  renderAs?: 'canvas' | 'svg';
  includeMargin?: boolean;
  bgColor?: string;
  fgColor?: string;
  onGenerated?: (dataUrl: string) => void;
}

/**
 * Component for generating QR codes
 */
const QRCodeGenerator: React.FC<QRCodeGeneratorProps> = ({
  value,
  size = 200,
  level = 'M',
  title,
  subtitle,
  downloadable = true,
  downloadName = 'qrcode',
  logoUrl,
  logoSize = 50,
  logoBackgroundColor = '#FFFFFF',
  logoMargin = 5,
  renderAs = 'canvas',
  includeMargin = true,
  bgColor = '#FFFFFF',
  fgColor = '#000000',
  onGenerated,
}) => {
  const theme = useTheme();
  const [loading, setLoading] = useState(false);
  const [logoImage, setLogoImage] = useState<HTMLImageElement | null>(null);
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>('');

  // Load logo image if provided
  useEffect(() => {
    if (logoUrl) {
      setLoading(true);
      const img = new Image();
      img.onload = () => {
        setLogoImage(img);
        setLoading(false);
      };
      img.onerror = () => {
        console.error('Failed to load logo image');
        setLoading(false);
      };
      img.src = logoUrl;
    }
  }, [logoUrl]);

  // Generate QR code data URL for download
  useEffect(() => {
    if (renderAs === 'canvas') {
      const canvas = document.getElementById('qrcode') as HTMLCanvasElement;
      if (canvas) {
        // If we have a logo, we need to draw it on the canvas
        if (logoImage && logoUrl) {
          const ctx = canvas.getContext('2d');
          if (ctx) {
            // Calculate logo position
            const logoX = (size - logoSize) / 2;
            const logoY = (size - logoSize) / 2;
            
            // Draw logo background
            ctx.fillStyle = logoBackgroundColor;
            ctx.fillRect(
              logoX - logoMargin,
              logoY - logoMargin,
              logoSize + 2 * logoMargin,
              logoSize + 2 * logoMargin
            );
            
            // Draw logo
            ctx.drawImage(logoImage, logoX, logoY, logoSize, logoSize);
          }
        }
        
        // Get data URL
        const dataUrl = canvas.toDataURL('image/png');
        setQrCodeDataUrl(dataUrl);
        
        // Call onGenerated callback if provided
        if (onGenerated) {
          onGenerated(dataUrl);
        }
      }
    }
  }, [size, logoImage, logoUrl, logoSize, logoMargin, logoBackgroundColor, renderAs, onGenerated]);

  // Handle download
  const handleDownload = () => {
    if (qrCodeDataUrl) {
      const link = document.createElement('a');
      link.href = qrCodeDataUrl;
      link.download = `${downloadName}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  return (
    <Paper
      elevation={3}
      sx={{
        p: 3,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        maxWidth: size + 100,
        margin: '0 auto',
      }}
    >
      {title && (
        <Typography variant="h6" gutterBottom align="center">
          {title}
        </Typography>
      )}
      
      {subtitle && (
        <Typography variant="body2" color="textSecondary" gutterBottom align="center">
          {subtitle}
        </Typography>
      )}
      
      <Box
        sx={{
          position: 'relative',
          width: size,
          height: size,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          my: 2,
        }}
      >
        {loading ? (
          <CircularProgress />
        ) : (
          <QRCode
            id="qrcode"
            value={value}
            size={size}
            level={level}
            renderAs={renderAs}
            includeMargin={includeMargin}
            bgColor={bgColor}
            fgColor={fgColor}
            imageSettings={
              logoUrl && logoImage
                ? {
                    src: logoUrl,
                    x: undefined,
                    y: undefined,
                    height: logoSize,
                    width: logoSize,
                    excavate: true,
                  }
                : undefined
            }
          />
        )}
      </Box>
      
      {downloadable && (
        <Button
          variant="outlined"
          color="primary"
          onClick={handleDownload}
          disabled={loading || !qrCodeDataUrl}
          sx={{ mt: 2 }}
        >
          Download QR Code
        </Button>
      )}
    </Paper>
  );
};

export default QRCodeGenerator;