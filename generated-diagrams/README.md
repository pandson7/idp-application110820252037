# IDP Application Architecture Diagrams

This directory contains AWS Architecture Diagrams for the Intelligent Document Processing (IDP) application based on the technical design specifications.

## Generated Diagrams

### 1. IDP Architecture Overview (`idp-architecture.png`)
- **Purpose**: High-level system architecture showing all major components
- **Components**:
  - React.js frontend application
  - API Gateway for request routing
  - Lambda functions for business logic
  - S3 for document storage
  - DynamoDB for results storage
  - Amazon Textract for OCR processing
  - Amazon Bedrock with Claude 4 for AI processing

### 2. IDP Processing Pipeline Flow (`idp-processing-flow.png`)
- **Purpose**: Detailed sequential processing pipeline from upload to results
- **Flow Steps**:
  1. Document Upload: User uploads via React frontend to S3
  2. OCR Processing: Textract extracts text and key-value pairs
  3. AI Processing: Bedrock performs classification and summarization
  4. Results Storage: Final results stored in DynamoDB
  5. Retrieval: Frontend polls for results via API

### 3. IDP API and Data Flow (`idp-api-data-flow.png`)
- **Purpose**: API endpoints and data flow between services
- **API Endpoints**:
  - `POST /upload`: Document upload and processing initiation
  - `GET /results/{id}`: Retrieve processing results
  - `GET /status/{id}`: Check processing status
- **Data Flow**: Shows how data moves between frontend, API Gateway, Lambda functions, and storage services

## Architecture Highlights

### Serverless Design
- All compute resources use AWS Lambda for automatic scaling
- No server management required
- Pay-per-use pricing model

### AI/ML Integration
- Amazon Textract for accurate OCR extraction
- Amazon Bedrock with Claude 4 for intelligent classification and summarization
- Support for 8 document categories: Dietary Supplement, Stationery, Kitchen Supplies, Medicine, Driver License, Invoice, W2, Other

### Storage Strategy
- S3 for scalable document storage with private access
- DynamoDB for fast, scalable results storage with on-demand billing
- Organized by document ID and timestamp

### Security Features
- Private S3 bucket with signed URLs
- Lambda functions with minimal IAM permissions
- Input validation for file types and sizes
- Error handling without exposing internal details

### Supported Formats
- JPEG: Image documents and scanned files
- PNG: Image documents and screenshots  
- PDF: Multi-page documents and forms

## Processing Pipeline Details

1. **Document Upload**: User selects and uploads document via React frontend
2. **Storage**: Document stored in S3 with unique document ID
3. **OCR Extraction**: Textract processes document to extract text and structured data
4. **Classification**: Bedrock Claude 4 categorizes document into predefined categories
5. **Summarization**: Bedrock Claude 4 generates concise document summary
6. **Results Storage**: All results stored in DynamoDB with processing status
7. **Retrieval**: Frontend polls for results and displays to user

## Performance Considerations

- Asynchronous processing pipeline for better user experience
- DynamoDB on-demand billing for variable workloads
- Lambda cold start optimization
- Frontend polling with exponential backoff
- Error handling with retry logic

## Deployment

The application uses AWS CDK for infrastructure as code deployment, ensuring consistent and repeatable deployments across environments.
