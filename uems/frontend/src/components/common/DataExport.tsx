import React, { useState } from 'react';
import {
  Button,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  FormLabel,
  FormGroup,
  FormControlLabel,
  Checkbox,
  CircularProgress,
} from '@mui/material';
import {
  FileDownload as FileDownloadIcon,
  PictureAsPdf as PdfIcon,
  TableChart as ExcelIcon,
  Code as JsonIcon,
  Print as PrintIcon,
  Share as ShareIcon,
} from '@mui/icons-material';

interface DataExportProps<T> {
  data: T[];
  filename?: string;
  title?: string;
  exportableFields?: Array<keyof T>;
  fieldLabels?: Record<string, string>;
  onExportStart?: () => void;
  onExportComplete?: (format: string) => void;
}

/**
 * Component for exporting data in various formats
 */
function DataExport<T extends Record<string, any>>({
  data,
  filename = 'export',
  title = 'Export Data',
  exportableFields,
  fieldLabels = {},
  onExportStart,
  onExportComplete,
}: DataExportProps<T>) {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState<string>('');
  const [selectedFields, setSelectedFields] = useState<Array<keyof T>>(
    exportableFields || (data[0] ? Object.keys(data[0]) as Array<keyof T> : [])
  );
  const [loading, setLoading] = useState(false);

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleFormatSelect = (format: string) => {
    setExportFormat(format);
    setDialogOpen(true);
    handleClose();
  };

  const handleDialogClose = () => {
    setDialogOpen(false);
  };

  const handleFieldToggle = (field: keyof T) => {
    setSelectedFields((prev) =>
      prev.includes(field)
        ? prev.filter((f) => f !== field)
        : [...prev, field]
    );
  };

  const handleSelectAll = () => {
    if (data.length === 0) return;
    setSelectedFields(Object.keys(data[0]) as Array<keyof T>);
  };

  const handleSelectNone = () => {
    setSelectedFields([]);
  };

  const getFieldLabel = (field: keyof T): string => {
    return fieldLabels[field as string] || (field as string);
  };

  const exportData = async () => {
    if (data.length === 0 || selectedFields.length === 0) {
      return;
    }

    setLoading(true);
    if (onExportStart) onExportStart();

    try {
      // Filter data to only include selected fields
      const filteredData = data.map((item) => {
        const filtered: Record<string, any> = {};
        selectedFields.forEach((field) => {
          filtered[field as string] = item[field];
        });
        return filtered;
      });

      switch (exportFormat) {
        case 'csv':
          exportCSV(filteredData);
          break;
        case 'excel':
          await exportExcel(filteredData);
          break;
        case 'pdf':
          await exportPDF(filteredData);
          break;
        case 'json':
          exportJSON(filteredData);
          break;
        case 'print':
          printData(filteredData);
          break;
        case 'share':
          await shareData(filteredData);
          break;
      }

      if (onExportComplete) onExportComplete(exportFormat);
    } catch (error) {
      console.error('Export failed:', error);
    } finally {
      setLoading(false);
      handleDialogClose();
    }
  };

  const exportCSV = (filteredData: Record<string, any>[]) => {
    if (filteredData.length === 0) return;

    const headers = Object.keys(filteredData[0])
      .map((key) => `"${getFieldLabel(key as keyof T)}"`)
      .join(',');

    const csvRows = filteredData.map((row) =>
      Object.values(row)
        .map((value) => `"${value}"`)
        .join(',')
    );

    const csvContent = `${headers}\n${csvRows.join('\n')}`;
    downloadFile(csvContent, `${filename}.csv`, 'text/csv');
  };

  const exportExcel = async (filteredData: Record<string, any>[]) => {
    try {
      // In a real implementation, we would use a library like xlsx
      // For this demo, we'll just create a CSV as a fallback
      exportCSV(filteredData);
    } catch (error) {
      console.error('Excel export failed:', error);
    }
  };

  const exportPDF = async (filteredData: Record<string, any>[]) => {
    try {
      // In a real implementation, we would use a library like jspdf
      // For this demo, we'll create a simple HTML representation
      const headers = Object.keys(filteredData[0]).map(
        (key) => getFieldLabel(key as keyof T)
      );

      let htmlContent = `
        <html>
        <head>
          <title>${title}</title>
          <style>
            body { font-family: Arial, sans-serif; }
            table { width: 100%; border-collapse: collapse; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f2f2f2; }
          </style>
        </head>
        <body>
          <h1>${title}</h1>
          <table>
            <thead>
              <tr>
                ${headers.map((header) => `<th>${header}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
      `;

      filteredData.forEach((row) => {
        htmlContent += '<tr>';
        Object.values(row).forEach((value) => {
          htmlContent += `<td>${value}</td>`;
        });
        htmlContent += '</tr>';
      });

      htmlContent += `
            </tbody>
          </table>
        </body>
        </html>
      `;

      // Open in a new window for printing
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(htmlContent);
        printWindow.document.close();
        printWindow.print();
      }
    } catch (error) {
      console.error('PDF export failed:', error);
    }
  };

  const exportJSON = (filteredData: Record<string, any>[]) => {
    const jsonContent = JSON.stringify(filteredData, null, 2);
    downloadFile(jsonContent, `${filename}.json`, 'application/json');
  };

  const printData = (filteredData: Record<string, any>[]) => {
    try {
      // Create a printable version
      const headers = Object.keys(filteredData[0]).map(
        (key) => getFieldLabel(key as keyof T)
      );

      let printContent = `
        <html>
        <head>
          <title>${title}</title>
          <style>
            body { font-family: Arial, sans-serif; }
            table { width: 100%; border-collapse: collapse; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f2f2f2; }
            @media print {
              .no-print { display: none; }
              body { margin: 0; padding: 15mm; }
            }
          </style>
        </head>
        <body>
          <h1>${title}</h1>
          <div class="no-print">
            <p>Press Ctrl+P or Command+P to print this document.</p>
          </div>
          <table>
            <thead>
              <tr>
                ${headers.map((header) => `<th>${header}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
      `;

      filteredData.forEach((row) => {
        printContent += '<tr>';
        Object.values(row).forEach((value) => {
          printContent += `<td>${value}</td>`;
        });
        printContent += '</tr>';
      });

      printContent += `
            </tbody>
          </table>
        </body>
        </html>
      `;

      // Open in a new window for printing
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(printContent);
        printWindow.document.close();
        setTimeout(() => {
          printWindow.print();
        }, 500);
      }
    } catch (error) {
      console.error('Print failed:', error);
    }
  };

  const shareData = async (filteredData: Record<string, any>[]) => {
    try {
      // Check if Web Share API is available
      if (navigator.share) {
        const jsonContent = JSON.stringify(filteredData, null, 2);
        const blob = new Blob([jsonContent], { type: 'application/json' });
        const file = new File([blob], `${filename}.json`, {
          type: 'application/json',
        });

        await navigator.share({
          title: title,
          text: `${title} - Exported Data`,
          files: [file],
        });
      } else {
        // Fallback to JSON export
        exportJSON(filteredData);
      }
    } catch (error) {
      console.error('Share failed:', error);
    }
  };

  const downloadFile = (
    content: string,
    fileName: string,
    mimeType: string
  ) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <Button
        variant="outlined"
        startIcon={<FileDownloadIcon />}
        onClick={handleClick}
        disabled={data.length === 0}
      >
        Export
      </Button>

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleClose}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'right',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'right',
        }}
      >
        <MenuItem onClick={() => handleFormatSelect('csv')}>
          <ListItemIcon>
            <FileDownloadIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>CSV</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => handleFormatSelect('excel')}>
          <ListItemIcon>
            <ExcelIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Excel</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => handleFormatSelect('pdf')}>
          <ListItemIcon>
            <PdfIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>PDF</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => handleFormatSelect('json')}>
          <ListItemIcon>
            <JsonIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>JSON</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => handleFormatSelect('print')}>
          <ListItemIcon>
            <PrintIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Print</ListItemText>
        </MenuItem>
        {navigator.share && (
          <MenuItem onClick={() => handleFormatSelect('share')}>
            <ListItemIcon>
              <ShareIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText>Share</ListItemText>
          </MenuItem>
        )}
      </Menu>

      <Dialog open={dialogOpen} onClose={handleDialogClose} maxWidth="sm" fullWidth>
        <DialogTitle>{`Export as ${exportFormat.toUpperCase()}`}</DialogTitle>
        <DialogContent>
          <FormControl component="fieldset" fullWidth margin="normal">
            <FormLabel component="legend">Select fields to export</FormLabel>
            <FormGroup>
              {data.length > 0 &&
                Object.keys(data[0]).map((field) => (
                  <FormControlLabel
                    key={field}
                    control={
                      <Checkbox
                        checked={selectedFields.includes(field as keyof T)}
                        onChange={() => handleFieldToggle(field as keyof T)}
                      />
                    }
                    label={getFieldLabel(field as keyof T)}
                  />
                ))}
            </FormGroup>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleSelectAll} disabled={data.length === 0}>
            Select All
          </Button>
          <Button onClick={handleSelectNone} disabled={data.length === 0}>
            Select None
          </Button>
          <Button onClick={handleDialogClose}>Cancel</Button>
          <Button
            onClick={exportData}
            color="primary"
            disabled={loading || selectedFields.length === 0}
            startIcon={loading ? <CircularProgress size={20} /> : null}
          >
            {loading ? 'Exporting...' : 'Export'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

export default DataExport;