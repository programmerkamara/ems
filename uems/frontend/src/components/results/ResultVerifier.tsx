import React, { useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Divider,
  Grid,
  Paper,
  TextField,
  Typography,
  Alert,
  AlertTitle,
} from '@mui/material';
import {
  Search as SearchIcon,
  QrCode as QrCodeIcon,
  VerifiedUser as VerifiedUserIcon,
  Error as ErrorIcon,
} from '@mui/icons-material';
import { useTheme } from '@mui/material/styles';
import QRCodeGenerator from '../common/QRCodeGenerator';

interface ResultVerifierProps {
  onVerify: (code: string) => Promise<any>;
  onScanQR?: () => Promise<string>;
  logoUrl?: string;
  title?: string;
  subtitle?: string;
  resultComponent?: React.ComponentType<{ result: any }>;
}

/**
 * Component for verifying examination results
 */
const ResultVerifier: React.FC<ResultVerifierProps> = ({
  onVerify,
  onScanQR,
  logoUrl,
  title = 'Result Verification',
  subtitle = 'Enter the verification code or scan the QR code to verify the result',
  resultComponent: ResultComponent,
}) => {
  const theme = useTheme();
  const [verificationCode, setVerificationCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any | null>(null);
  const [showQRGenerator, setShowQRGenerator] = useState(false);

  const handleVerify = async () => {
    if (!verificationCode.trim()) {
      setError('Please enter a verification code');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const verificationResult = await onVerify(verificationCode);
      setResult(verificationResult);
    } catch (err) {
      console.error('Verification failed:', err);
      setError(
        err instanceof Error
          ? err.message
          : 'Verification failed. Please check the code and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleScanQR = async () => {
    if (!onScanQR) return;

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const scannedCode = await onScanQR();
      if (scannedCode) {
        setVerificationCode(scannedCode);
        // Auto-verify after scanning
        const verificationResult = await onVerify(scannedCode);
        setResult(verificationResult);
      }
    } catch (err) {
      console.error('QR scanning failed:', err);
      setError(
        err instanceof Error
          ? err.message
          : 'QR scanning failed. Please try again or enter the code manually.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateQR = () => {
    setShowQRGenerator(!showQRGenerator);
  };

  return (
    <Box sx={{ maxWidth: 800, mx: 'auto', p: 2 }}>
      <Paper elevation={3} sx={{ p: 3, mb: 3 }}>
        <Box sx={{ textAlign: 'center', mb: 3 }}>
          {logoUrl && (
            <Box
              component="img"
              src={logoUrl}
              alt="Logo"
              sx={{ height: 80, mb: 2 }}
            />
          )}
          <Typography variant="h5" component="h1" gutterBottom>
            {title}
          </Typography>
          <Typography variant="body1" color="textSecondary">
            {subtitle}
          </Typography>
        </Box>

        <Divider sx={{ mb: 3 }} />

        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={8}>
            <TextField
              fullWidth
              label="Verification Code"
              variant="outlined"
              value={verificationCode}
              onChange={(e) => setVerificationCode(e.target.value)}
              placeholder="Enter the verification code"
              error={!!error}
              helperText={error}
              disabled={loading}
            />
          </Grid>
          <Grid item xs={12} md={4}>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button
                fullWidth
                variant="contained"
                color="primary"
                startIcon={loading ? <CircularProgress size={20} /> : <SearchIcon />}
                onClick={handleVerify}
                disabled={loading || !verificationCode.trim()}
              >
                Verify
              </Button>
              {onScanQR && (
                <Button
                  variant="outlined"
                  color="secondary"
                  onClick={handleScanQR}
                  disabled={loading}
                  startIcon={<QrCodeIcon />}
                >
                  Scan
                </Button>
              )}
            </Box>
          </Grid>
        </Grid>

        {result && (
          <Box sx={{ mt: 4 }}>
            <Alert
              severity="success"
              icon={<VerifiedUserIcon fontSize="inherit" />}
              sx={{ mb: 2 }}
            >
              <AlertTitle>Verification Successful</AlertTitle>
              The result has been verified successfully.
            </Alert>

            {ResultComponent ? (
              <ResultComponent result={result} />
            ) : (
              <Card variant="outlined" sx={{ mt: 2 }}>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Verification Result
                  </Typography>
                  <pre
                    style={{
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-word',
                      backgroundColor: theme.palette.grey[100],
                      padding: theme.spacing(2),
                      borderRadius: theme.shape.borderRadius,
                    }}
                  >
                    {JSON.stringify(result, null, 2)}
                  </pre>
                </CardContent>
              </Card>
            )}

            <Box sx={{ mt: 2, display: 'flex', justifyContent: 'center' }}>
              <Button
                variant="outlined"
                color="primary"
                onClick={handleGenerateQR}
                startIcon={<QrCodeIcon />}
              >
                {showQRGenerator ? 'Hide QR Code' : 'Generate QR Code'}
              </Button>
            </Box>

            {showQRGenerator && (
              <Box sx={{ mt: 2 }}>
                <QRCodeGenerator
                  value={JSON.stringify({
                    type: 'result_verification',
                    code: verificationCode,
                    timestamp: new Date().toISOString(),
                  })}
                  title="Result Verification QR Code"
                  subtitle="Scan this code to verify the result"
                  logoUrl={logoUrl}
                  downloadName={`result-verification-${verificationCode}`}
                />
              </Box>
            )}
          </Box>
        )}

        {error && !result && (
          <Alert
            severity="error"
            icon={<ErrorIcon fontSize="inherit" />}
            sx={{ mt: 2 }}
          >
            <AlertTitle>Verification Failed</AlertTitle>
            {error}
          </Alert>
        )}
      </Paper>
    </Box>
  );
};

export default ResultVerifier;