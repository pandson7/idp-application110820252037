# Technical Design Document

## Architecture Overview

The IDP application follows a serverless architecture using AWS services with a React frontend and Node.js backend. The system processes documents through a sequential pipeline: OCR extraction, classification, and summarization.

## System Components

### Frontend Layer
- **Technology**: React.js (hosted locally)
- **Purpose**: Document upload interface and results display
- **Key Features**:
  - File upload component with drag-and-drop
  - Progress tracking for document processing
  - Results visualization (OCR data, classification, summary)
  - Error handling and user feedback

### Backend Layer
- **Technology**: Node.js runtime on AWS Lambda
- **Purpose**: API endpoints and business logic
- **Key Components**:
  - Upload API endpoint
  - Processing orchestration
  - Results retrieval API

### Storage Layer
- **Document Storage**: Amazon S3
  - Raw document storage
  - Organized by upload timestamp and document ID
- **Results Storage**: Amazon DynamoDB
  - Table: `idp-results`
  - Partition Key: `documentId`
  - Attributes: `ocrResults`, `classification`, `summary`, `timestamp`, `status`

### Processing Layer
- **OCR Service**: Amazon Textract
  - Extract text and key-value pairs
  - Handle JPEG, PNG, PDF formats
  - Output structured JSON format
- **Classification Service**: Amazon Bedrock with Claude 4
  - Classify into 8 predefined categories
  - Return classification with confidence score
- **Summarization Service**: Amazon Bedrock with Claude 4
  - Generate concise document summaries
  - Extract key insights and information

## Data Flow

```
1. User uploads document via React frontend
2. Frontend calls upload API (Lambda)
3. Lambda stores document in S3
4. Lambda triggers processing pipeline:
   a. Textract OCR extraction
   b. Bedrock classification
   c. Bedrock summarization
5. Results stored in DynamoDB
6. Frontend polls for results
7. Results displayed to user
```

## API Design

### POST /upload
- **Purpose**: Upload document and initiate processing
- **Input**: Multipart form data with document file
- **Output**: `{ documentId, status, message }`

### GET /results/{documentId}
- **Purpose**: Retrieve processing results
- **Input**: Document ID path parameter
- **Output**: `{ documentId, ocrResults, classification, summary, status }`

### GET /status/{documentId}
- **Purpose**: Check processing status
- **Input**: Document ID path parameter
- **Output**: `{ documentId, status, progress }`

## Database Schema

### DynamoDB Table: idp-results
```json
{
  "documentId": "string (PK)",
  "fileName": "string",
  "fileType": "string",
  "uploadTimestamp": "string (ISO)",
  "status": "string (PENDING|PROCESSING|COMPLETED|FAILED)",
  "ocrResults": {
    "keyValuePairs": "object",
    "rawText": "string"
  },
  "classification": {
    "category": "string",
    "confidence": "number"
  },
  "summary": "string",
  "processingTimestamp": "string (ISO)",
  "errorMessage": "string (optional)"
}
```

## Security Considerations

- S3 bucket with private access and signed URLs
- Lambda functions with minimal IAM permissions
- Input validation for file types and sizes
- Error handling without exposing internal details

## Performance Considerations

- Asynchronous processing pipeline
- DynamoDB on-demand billing for variable workloads
- Lambda cold start optimization
- Frontend polling with exponential backoff

## Error Handling

- Graceful degradation for service failures
- Retry logic with exponential backoff
- User-friendly error messages
- Comprehensive logging for debugging

## Deployment Architecture

- **Infrastructure**: AWS CDK for resource provisioning
- **Frontend**: Local development server
- **Backend**: Lambda functions deployed via CDK
- **Database**: DynamoDB tables created via CDK
- **Storage**: S3 buckets configured via CDK

## Supported Document Categories

1. Dietary Supplement
2. Stationery
3. Kitchen Supplies
4. Medicine
5. Driver License
6. Invoice
7. W2
8. Other (default fallback)

## File Format Support

- **JPEG**: Image documents and scanned files
- **PNG**: Image documents and screenshots
- **PDF**: Multi-page documents and forms

## Processing Pipeline Details

### OCR Extraction
- Use Amazon Textract for text extraction
- Parse key-value pairs from forms
- Handle markdown-wrapped JSON responses
- Fallback to raw text if structured extraction fails

### Classification Logic
- Send extracted text to Bedrock Claude 4
- Use prompt engineering for accurate categorization
- Return category with confidence percentage
- Default to "Other" if confidence is below threshold

### Summarization Process
- Process extracted text through Bedrock Claude 4
- Generate concise 2-3 sentence summaries
- Focus on key document information and purpose
- Handle various document types appropriately
