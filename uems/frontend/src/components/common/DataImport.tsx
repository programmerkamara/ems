import React, { useState, useRef } from 'react';
import {
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Typography,
  Box,
  CircularProgress,
  Alert,
  AlertTitle,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  SelectChangeEvent,
} from '@mui/material';
import {
  CloudUpload as UploadIcon,
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
} from '@mui/icons-material';

interface DataImportProps<T> {
  onImport: (data: T[]) => Promise<void>;
  onCancel?: () => void;
  fieldMappings?: Record<string, string>;
  requiredFields?: string[];
  validateRow?: (row: any) => { valid: boolean; errors?: string[] };
  maxRows?: number;
  allowedFileTypes?: string[];
  buttonLabel?: string;
  title?: string;
}

/**
 * Component for importing data from CSV, Excel, or JSON files
 */
function DataImport<T>({
  onImport,
  onCancel,
  fieldMappings = {},
  requiredFields = [],
  validateRow,
  maxRows = 1000,
  allowedFileTypes = ['.csv', '.xlsx', '.xls', '.json'],
  buttonLabel = 'Import Data',
  title = 'Import Data',
}: DataImportProps<T>) {
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewData, setPreviewData] = useState<any[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [mappings, setMappings] = useState<Record<string, string>>({});
  const [validationErrors, setValidationErrors] = useState<Record<number, string[]>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleOpen = () => {
    setOpen(true);
    setFile(null);
    setError(null);
    setPreviewData([]);
    setHeaders([]);
    setMappings({});
    setValidationErrors({});
  };

  const handleClose = () => {
    setOpen(false);
    if (onCancel) onCancel();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (!selectedFile) return;

    setFile(selectedFile);
    setError(null);
    setPreviewData([]);
    setHeaders([]);
    setMappings({});
    setValidationErrors({});

    // Check file type
    const fileExtension = selectedFile.name.split('.').pop()?.toLowerCase();
    if (!fileExtension || !allowedFileTypes.some(type => type.includes(fileExtension))) {
      setError(`Invalid file type. Allowed types: ${allowedFileTypes.join(', ')}`);
      return;
    }

    // Parse file based on type
    if (fileExtension === 'csv') {
      parseCSV(selectedFile);
    } else if (fileExtension === 'xlsx' || fileExtension === 'xls') {
      parseExcel(selectedFile);
    } else if (fileExtension === 'json') {
      parseJSON(selectedFile);
    }
  };

  const parseCSV = (file: File) => {
    setLoading(true);
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const lines = text.split('\n');
        
        if (lines.length === 0) {
          setError('The file is empty');
          setLoading(false);
          return;
        }

        // Parse headers
        const headerLine = lines[0];
        const parsedHeaders = headerLine.split(',').map(h => h.trim().replace(/^"(.*)"$/, '$1'));
        setHeaders(parsedHeaders);

        // Create initial mappings based on field mappings
        const initialMappings: Record<string, string> = {};
        parsedHeaders.forEach(header => {
          // Check if this header matches any of our field mappings
          const matchedField = Object.entries(fieldMappings).find(
            ([field, label]) => label.toLowerCase() === header.toLowerCase()
          );
          
          if (matchedField) {
            initialMappings[header] = matchedField[0];
          } else {
            // Try to match by header name directly
            if (parsedHeaders.includes(header)) {
              initialMappings[header] = header;
            }
          }
        });
        setMappings(initialMappings);

        // Parse data (limit to first 10 rows for preview)
        const dataLines = lines.slice(1, 11);
        const parsedData = dataLines.map(line => {
          const values = line.split(',').map(v => v.trim().replace(/^"(.*)"$/, '$1'));
          const rowData: Record<string, any> = {};
          
          parsedHeaders.forEach((header, index) => {
            rowData[header] = values[index] || '';
          });
          
          return rowData;
        });
        
        setPreviewData(parsedData);
        validateData(parsedData, initialMappings);
      } catch (err) {
        console.error('Error parsing CSV:', err);
        setError('Failed to parse CSV file. Please check the format.');
      } finally {
        setLoading(false);
      }
    };

    reader.onerror = () => {
      setError('Failed to read the file');
      setLoading(false);
    };

    reader.readAsText(file);
  };

  const parseExcel = (file: File) => {
    setLoading(true);
    setError('Excel parsing is not implemented in this demo. Please use CSV or JSON.');
    setLoading(false);
    
    // In a real implementation, we would use a library like xlsx
    // For example:
    // 
    // import * as XLSX from 'xlsx';
    // 
    // const reader = new FileReader();
    // reader.onload = (e) => {
    //   try {
    //     const data = new Uint8Array(e.target?.result as ArrayBuffer);
    //     const workbook = XLSX.read(data, { type: 'array' });
    //     const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
    //     const jsonData = XLSX.utils.sheet_to_json(firstSheet, { header: 1 });
    //     
    //     // Process headers and data...
    //   } catch (err) {
    //     setError('Failed to parse Excel file');
    //   } finally {
    //     setLoading(false);
    //   }
    // };
    // reader.readAsArrayBuffer(file);
  };

  const parseJSON = (file: File) => {
    setLoading(true);
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const jsonData = JSON.parse(text);
        
        if (!Array.isArray(jsonData) || jsonData.length === 0) {
          setError('The JSON file must contain an array of objects');
          setLoading(false);
          return;
        }

        // Get headers from the first object
        const parsedHeaders = Object.keys(jsonData[0]);
        setHeaders(parsedHeaders);

        // Create initial mappings based on field mappings
        const initialMappings: Record<string, string> = {};
        parsedHeaders.forEach(header => {
          // Check if this header matches any of our field mappings
          const matchedField = Object.entries(fieldMappings).find(
            ([field, label]) => label.toLowerCase() === header.toLowerCase()
          );
          
          if (matchedField) {
            initialMappings[header] = matchedField[0];
          } else {
            // Try to match by header name directly
            if (parsedHeaders.includes(header)) {
              initialMappings[header] = header;
            }
          }
        });
        setMappings(initialMappings);

        // Limit to first 10 rows for preview
        const previewRows = jsonData.slice(0, 10);
        setPreviewData(previewRows);
        validateData(previewRows, initialMappings);
      } catch (err) {
        console.error('Error parsing JSON:', err);
        setError('Failed to parse JSON file. Please check the format.');
      } finally {
        setLoading(false);
      }
    };

    reader.onerror = () => {
      setError('Failed to read the file');
      setLoading(false);
    };

    reader.readAsText(file);
  };

  const validateData = (data: any[], currentMappings: Record<string, string>) => {
    if (!validateRow) return;

    const errors: Record<number, string[]> = {};
    let hasErrors = false;

    data.forEach((row, index) => {
      // Map the data according to the current mappings
      const mappedRow: Record<string, any> = {};
      Object.entries(currentMappings).forEach(([header, field]) => {
        if (field) {
          mappedRow[field] = row[header];
        }
      });

      // Validate the mapped row
      const validation = validateRow(mappedRow);
      if (!validation.valid && validation.errors) {
        errors[index] = validation.errors;
        hasErrors = true;
      }
    });

    setValidationErrors(errors);
    return !hasErrors;
  };

  const handleMappingChange = (header: string, value: string) => {
    const newMappings = { ...mappings, [header]: value };
    setMappings(newMappings);
    validateData(previewData, newMappings);
  };

  const handleImport = async () => {
    if (!file || previewData.length === 0) return;

    setLoading(true);
    setError(null);

    try {
      // Read the full file
      const reader = new FileReader();
      
      reader.onload = async (e) => {
        try {
          let allData: any[] = [];
          const text = e.target?.result as string;
          
          // Parse based on file type
          const fileExtension = file.name.split('.').pop()?.toLowerCase();
          
          if (fileExtension === 'csv') {
            const lines = text.split('\n');
            const headerLine = lines[0];
            const parsedHeaders = headerLine.split(',').map(h => h.trim().replace(/^"(.*)"$/, '$1'));
            
            allData = lines.slice(1).map(line => {
              const values = line.split(',').map(v => v.trim().replace(/^"(.*)"$/, '$1'));
              const rowData: Record<string, any> = {};
              
              parsedHeaders.forEach((header, index) => {
                rowData[header] = values[index] || '';
              });
              
              return rowData;
            });
          } else if (fileExtension === 'json') {
            const jsonData = JSON.parse(text);
            if (Array.isArray(jsonData)) {
              allData = jsonData;
            }
          }
          
          // Check row limit
          if (allData.length > maxRows) {
            setError(`File exceeds the maximum limit of ${maxRows} rows`);
            setLoading(false);
            return;
          }
          
          // Map data according to mappings
          const mappedData = allData.map(row => {
            const mappedRow: Record<string, any> = {};
            Object.entries(mappings).forEach(([header, field]) => {
              if (field) {
                mappedRow[field] = row[header];
              }
            });
            return mappedRow as T;
          });
          
          // Validate all rows if needed
          if (validateRow) {
            const errors: Record<number, string[]> = {};
            let hasErrors = false;
            
            mappedData.forEach((row, index) => {
              const validation = validateRow(row);
              if (!validation.valid && validation.errors) {
                errors[index] = validation.errors;
                hasErrors = true;
              }
            });
            
            if (hasErrors) {
              setValidationErrors(errors);
              setError(`Validation failed for ${Object.keys(errors).length} rows`);
              setLoading(false);
              return;
            }
          }
          
          // Check required fields
          if (requiredFields.length > 0) {
            const missingFields = requiredFields.filter(field => 
              !Object.values(mappings).includes(field)
            );
            
            if (missingFields.length > 0) {
              setError(`Missing required fields: ${missingFields.join(', ')}`);
              setLoading(false);
              return;
            }
          }
          
          // Import the data
          await onImport(mappedData);
          setOpen(false);
        } catch (err) {
          console.error('Error processing file:', err);
          setError('Failed to process the file');
        } finally {
          setLoading(false);
        }
      };
      
      reader.onerror = () => {
        setError('Failed to read the file');
        setLoading(false);
      };
      
      if (file.name.endsWith('.csv') || file.name.endsWith('.json')) {
        reader.readAsText(file);
      } else {
        reader.readAsArrayBuffer(file);
      }
    } catch (err) {
      console.error('Import error:', err);
      setError('An error occurred during import');
      setLoading(false);
    }
  };

  const getMappableFields = () => {
    return Object.entries(fieldMappings).map(([field, label]) => ({
      value: field,
      label,
    }));
  };

  return (
    <>
      <Button
        variant="contained"
        color="primary"
        startIcon={<UploadIcon />}
        onClick={handleOpen}
      >
        {buttonLabel}
      </Button>

      <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
        <DialogTitle>{title}</DialogTitle>
        <DialogContent>
          {!file ? (
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                p: 3,
                border: '2px dashed #ccc',
                borderRadius: 2,
                cursor: 'pointer',
              }}
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                type="file"
                ref={fileInputRef}
                style={{ display: 'none' }}
                accept={allowedFileTypes.join(',')}
                onChange={handleFileChange}
              />
              <UploadIcon sx={{ fontSize: 60, color: 'primary.main', mb: 2 }} />
              <Typography variant="h6" gutterBottom>
                Click to select a file or drag and drop
              </Typography>
              <Typography variant="body2" color="textSecondary">
                Supported formats: {allowedFileTypes.join(', ')}
              </Typography>
            </Box>
          ) : (
            <>
              <Box sx={{ mb: 2 }}>
                <Typography variant="subtitle1" gutterBottom>
                  File: {file.name}
                </Typography>
                <Button
                  variant="outlined"
                  size="small"
                  onClick={() => {
                    setFile(null);
                    setPreviewData([]);
                    setHeaders([]);
                    setMappings({});
                    setValidationErrors({});
                    setError(null);
                  }}
                >
                  Change File
                </Button>
              </Box>

              {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
                  <CircularProgress />
                </Box>
              ) : error ? (
                <Alert severity="error" sx={{ mb: 2 }}>
                  <AlertTitle>Error</AlertTitle>
                  {error}
                </Alert>
              ) : (
                <>
                  {headers.length > 0 && (
                    <Box sx={{ mb: 3 }}>
                      <Typography variant="h6" gutterBottom>
                        Field Mapping
                      </Typography>
                      <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
                        Map the columns in your file to the required fields
                      </Typography>
                      
                      <TableContainer component={Paper} sx={{ mb: 2 }}>
                        <Table size="small">
                          <TableHead>
                            <TableRow>
                              <TableCell>File Column</TableCell>
                              <TableCell>Map to Field</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {headers.map((header) => (
                              <TableRow key={header}>
                                <TableCell>{header}</TableCell>
                                <TableCell>
                                  <FormControl fullWidth size="small">
                                    <InputLabel>Field</InputLabel>
                                    <Select
                                      value={mappings[header] || ''}
                                      onChange={(e: SelectChangeEvent) => 
                                        handleMappingChange(header, e.target.value)
                                      }
                                      label="Field"
                                    >
                                      <MenuItem value="">
                                        <em>Do not import</em>
                                      </MenuItem>
                                      {getMappableFields().map((field) => (
                                        <MenuItem 
                                          key={field.value} 
                                          value={field.value}
                                          sx={{
                                            fontWeight: requiredFields.includes(field.value) ? 
                                              'bold' : 'normal',
                                          }}
                                        >
                                          {field.label}
                                          {requiredFields.includes(field.value) && ' *'}
                                        </MenuItem>
                                      ))}
                                    </Select>
                                  </FormControl>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>

                      {requiredFields.length > 0 && (
                        <Typography variant="body2" color="error" sx={{ mb: 2 }}>
                          * Required fields
                        </Typography>
                      )}
                    </Box>
                  )}

                  {previewData.length > 0 && (
                    <Box>
                      <Typography variant="h6" gutterBottom>
                        Preview ({previewData.length} rows)
                      </Typography>
                      <TableContainer component={Paper} sx={{ maxHeight: 300 }}>
                        <Table size="small" stickyHeader>
                          <TableHead>
                            <TableRow>
                              <TableCell>#</TableCell>
                              {headers.map((header) => (
                                <TableCell key={header}>{header}</TableCell>
                              ))}
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {previewData.map((row, rowIndex) => (
                              <TableRow 
                                key={rowIndex}
                                sx={{
                                  backgroundColor: validationErrors[rowIndex] ? 
                                    'error.light' : undefined,
                                }}
                              >
                                <TableCell>{rowIndex + 1}</TableCell>
                                {headers.map((header) => (
                                  <TableCell key={`${rowIndex}-${header}`}>
                                    {row[header]}
                                  </TableCell>
                                ))}
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>

                      {Object.keys(validationErrors).length > 0 && (
                        <Alert severity="warning" sx={{ mt: 2 }}>
                          <AlertTitle>Validation Errors</AlertTitle>
                          <Typography variant="body2">
                            There are validation errors in {Object.keys(validationErrors).length} rows.
                            Please fix the errors before importing.
                          </Typography>
                        </Alert>
                      )}
                    </Box>
                  )}
                </>
              )}
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            onClick={handleImport}
            color="primary"
            disabled={
              loading || 
              !file || 
              previewData.length === 0 || 
              Object.keys(validationErrors).length > 0 ||
              (requiredFields.length > 0 && 
                requiredFields.some(field => !Object.values(mappings).includes(field)))
            }
            startIcon={loading ? <CircularProgress size={20} /> : <CheckCircleIcon />}
          >
            {loading ? 'Importing...' : 'Import'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

export default DataImport;