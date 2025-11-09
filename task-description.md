# IDP Application Task Description

## Project Requirements

Build an Intelligent Document Processing (IDP) application with the following specifications:

### Core Features:
1. **Simple User Interface** for document upload
2. **AWS Storage** integration for document storage
3. **IDP Pipeline** with 3 sequential tasks:
   - OCR extraction (key-value pairs in JSON format, handle markdown-wrapped JSON)
   - Document Classification (8 categories: Dietary Supplement, Stationery, Kitchen Supplies, Medicine, Driver License, Invoice, W2, Other)
   - Document Summarization
4. **DynamoDB** storage for results
5. **Frontend display** of processing results

### Technical Requirements:
- Support JPEG, PNG, PDF file formats
- End-to-end functionality testing
- Sample documents location: ~/ea_sample_docs/idp_docs
- Development server startup and webapp launch

### Testing Requirements:
Test complete workflow:
1. File upload from frontend
2. Data extraction in JSON format
3. Classification
4. Summarization
5. Results display in frontend

Project Directory: ~/echo-architect-artifacts/idp-application110820252037
