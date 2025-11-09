import React, { useState } from 'react';
import './App.css';

const API_BASE_URL = 'https://t3f3gh55xf.execute-api.us-east-1.amazonaws.com/prod';

interface ProcessingResult {
  documentId: string;
  fileName: string;
  status: string;
  ocrResults?: {
    rawText: string;
    keyValuePairs: Record<string, string>;
  };
  classification?: {
    category: string;
    confidence: number;
  };
  summary?: string;
  uploadTimestamp?: string;
  processingTimestamp?: string;
  errorMessage?: string;
}

function App() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [documentId, setDocumentId] = useState<string>('');
  const [results, setResults] = useState<ProcessingResult | null>(null);
  const [error, setError] = useState<string>('');

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const allowedTypes = ['image/jpeg', 'image/png', 'application/pdf'];
      if (allowedTypes.includes(file.type)) {
        setSelectedFile(file);
        setError('');
      } else {
        setError('Please select a JPEG, PNG, or PDF file.');
        setSelectedFile(null);
      }
    }
  };

  const uploadFile = async () => {
    if (!selectedFile) return;

    setUploading(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);

      const response = await fetch(`${API_BASE_URL}/upload`, {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();

      if (response.ok) {
        setDocumentId(result.documentId);
        await processDocument(result.documentId);
      } else {
        setError(result.error || 'Upload failed');
      }
    } catch (err) {
      setError('Upload failed: ' + (err as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const processDocument = async (docId: string) => {
    setProcessing(true);
    setError('');

    try {
      const response = await fetch(`${API_BASE_URL}/process`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ documentId: docId }),
      });

      const result = await response.json();

      if (response.ok) {
        // Poll for results
        await pollForResults(docId);
      } else {
        setError(result.error || 'Processing failed');
      }
    } catch (err) {
      setError('Processing failed: ' + (err as Error).message);
    } finally {
      setProcessing(false);
    }
  };

  const pollForResults = async (docId: string) => {
    const maxAttempts = 30;
    let attempts = 0;

    const poll = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/results/${docId}`);
        const result = await response.json();

        if (response.ok) {
          if (result.status === 'COMPLETED') {
            setResults(result);
            setProcessing(false);
            return;
          } else if (result.status === 'FAILED') {
            setError(result.errorMessage || 'Processing failed');
            setProcessing(false);
            return;
          }
        }

        attempts++;
        if (attempts < maxAttempts) {
          setTimeout(poll, 2000); // Poll every 2 seconds
        } else {
          setError('Processing timeout');
          setProcessing(false);
        }
      } catch (err) {
        setError('Failed to get results: ' + (err as Error).message);
        setProcessing(false);
      }
    };

    poll();
  };

  const resetForm = () => {
    setSelectedFile(null);
    setDocumentId('');
    setResults(null);
    setError('');
    setUploading(false);
    setProcessing(false);
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>Intelligent Document Processing</h1>
        
        <div className="upload-section">
          <h2>Upload Document</h2>
          <input
            type="file"
            accept=".jpg,.jpeg,.png,.pdf"
            onChange={handleFileSelect}
            disabled={uploading || processing}
          />
          
          {selectedFile && (
            <div className="file-info">
              <p>Selected: {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)</p>
              <button 
                onClick={uploadFile} 
                disabled={uploading || processing}
                className="upload-btn"
              >
                {uploading ? 'Uploading...' : 'Upload & Process'}
              </button>
            </div>
          )}
        </div>

        {error && (
          <div className="error">
            <p>Error: {error}</p>
          </div>
        )}

        {processing && (
          <div className="processing">
            <p>Processing document... This may take a few minutes.</p>
            <div className="spinner"></div>
          </div>
        )}

        {results && (
          <div className="results">
            <h2>Processing Results</h2>
            
            <div className="result-section">
              <h3>Document Information</h3>
              <p><strong>File:</strong> {results.fileName}</p>
              <p><strong>Status:</strong> {results.status}</p>
              <p><strong>Uploaded:</strong> {new Date(results.uploadTimestamp || '').toLocaleString()}</p>
              {results.processingTimestamp && (
                <p><strong>Processed:</strong> {new Date(results.processingTimestamp).toLocaleString()}</p>
              )}
            </div>

            {results.classification && (
              <div className="result-section">
                <h3>Document Classification</h3>
                <p><strong>Category:</strong> {results.classification.category}</p>
                <p><strong>Confidence:</strong> {results.classification.confidence}%</p>
              </div>
            )}

            {results.summary && (
              <div className="result-section">
                <h3>Document Summary</h3>
                <p>{results.summary}</p>
              </div>
            )}

            {results.ocrResults && (
              <div className="result-section">
                <h3>OCR Results</h3>
                
                {Object.keys(results.ocrResults.keyValuePairs).length > 0 && (
                  <div className="key-value-pairs">
                    <h4>Key-Value Pairs</h4>
                    <table>
                      <thead>
                        <tr>
                          <th>Key</th>
                          <th>Value</th>
                        </tr>
                      </thead>
                      <tbody>
                        {Object.entries(results.ocrResults.keyValuePairs).map(([key, value]) => (
                          <tr key={key}>
                            <td>{key}</td>
                            <td>{value}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className="raw-text">
                  <h4>Extracted Text</h4>
                  <pre>{results.ocrResults.rawText}</pre>
                </div>
              </div>
            )}

            <button onClick={resetForm} className="reset-btn">
              Process Another Document
            </button>
          </div>
        )}
      </header>
    </div>
  );
}

export default App;
